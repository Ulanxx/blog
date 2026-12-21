"""Inspect only public content. Never execute code found in retrieved Markdown."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from html import unescape
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
import json
import os
import re
import subprocess

BASE = os.environ.get("BLOG_SITE_URL", "https://example.invalid").rstrip("/")
PRODUCTS = os.environ.get("BLOG_PRODUCT_URLS", "").split()
TRUSTED = {urlsplit(u).netloc for u in [BASE, *PRODUCTS]} | {
    "docs.ollama.com", "github.com", "nodejs.org", "ollama.com", "zod.dev",
    "docs.python.org", "docs.github.com", "developer.mozilla.org", "www.typescriptlang.org",
}
LINK = re.compile(r"\]\((https://[^)\s]+|/(?!/)[^)\s]*)\)")
CHAPTER = re.compile(r'"chapterId"\s*:\s*"([0-9a-f]{24})"')


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def read(url):
    req = Request(url, headers={"User-Agent": "Blog-Editorial/1.0", "Accept-Encoding": "identity"})
    with build_opener(NoRedirect()).open(req, timeout=15) as res:
        raw = res.read(16_000_001)
        if len(raw) > 16_000_000:
            raise ValueError("oversized response")
        return raw.decode("utf8", "replace")


def public(route):
    if not route.startswith("/") or route.startswith("//"):
        raise ValueError("expected site route")
    return read(BASE + route)


def check_link(href):
    url = urljoin(BASE, href)
    try:
        for step in range(3):
            p = urlsplit(url)
            if p.scheme != "https" or p.netloc not in TRUSTED or re.search(r'[\s\\<>"]', url):
                return "manual", None
            try:
                body = read(url)
            except Exception as exc:
                status = getattr(exc, "code", None)
                if status not in (301, 308):
                    return str(status or type(exc).__name__), None
                dest = urljoin(url, exc.headers["Location"])
                dst = urlsplit(dest)
                if (p.netloc != dst.netloc or p.scheme != dst.scheme or dst.query or
                        dst.fragment or p.query or p.fragment or not dst.path.strip("/") or
                        re.search(r"login|sign-?in|auth/|[()]", dst.path, re.I)):
                    return "manual redirect", None
                url = dest
                continue
            if not body.strip():
                return "empty", None
            if step:
                return "permanent", p.path if href.startswith("/") else url
            return "ok", None
    except Exception as exc:
        return type(exc).__name__, None
    return "manual redirect", None


def apply(body, changes, target):
    for c in changes:
        if c["target"] == target and body.find(c["before"]) >= 0 and body.find(c["before"]) == body.rfind(c["before"]):
            body = body.replace(c["before"], c["after"], 1)
    return body


def library():
    index = json.loads(public("/api/library"))
    if index.get("partial") or not index.get("items"):
        raise RuntimeError("incomplete library")
    return index["items"]


def chapters(index):
    ids = {}
    for item in index:
        if item["kind"] != "文档":
            continue
        course = item["href"]
        if not re.fullmatch(r"/learn/[a-f0-9]{24}", course):
            raise ValueError("unexpected guide")
        page = public(course).replace('\\"', '"')
        found = set(CHAPTER.findall(page))
        if not found:
            raise ValueError("no chapters in " + course)
        ids.update({i: course.split("/")[-1] for i in found})

    def chapter(cid):
        row = json.loads(public("/api/chapters/" + cid))
        if row["courseId"] != ids[cid] or row["chapterId"] != cid or not row["body"].strip():
            raise ValueError("chapter mismatch")
        return "chapter:" + cid, row["body"]

    if not ids:
        raise ValueError("no published documents")
    with ThreadPoolExecutor(3) as pool:
        return dict(pool.map(chapter, sorted(ids)))


def posts(index, live):
    bodies = {}
    updates = []
    for path in sorted(live.glob("*.json")):
        data = json.loads(path.read_text())
        if data["kind"] == "original":
            bodies["post:engineering-" + data["date"]] = data["body"]
        else:
            for item in data.get("additions", []):
                bodies["post:guide-" + data["date"]] = item["body"]
            updates.extend(data["changes"])
    result = {}
    for item in index:
        if item["kind"] != "博客":
            continue
        slug = item["href"].removeprefix("/blog/")
        if not re.fullmatch(r"[a-z0-9-]+", slug):
            raise ValueError("unexpected post")
        target = "post:" + slug
        mdx = Path("content/blog") / (slug + ".mdx")
        body = mdx.read_text().split("\n---\n", 1)[1] if mdx.exists() else bodies[target]
        result[target] = apply(body, updates, target)
        if "<article" not in public(item["href"]):
            raise ValueError("missing public post " + slug)
    return result


def audit(kind, live):
    index = library()
    bodies = chapters(index)
    articles = posts(index, live)
    bodies.update(articles if kind == "review" else {key: value for key, value in articles.items() if key.startswith("post:guide-")})
    tests = subprocess.run(["node", "scripts/test-handbook.mjs"], capture_output=True,
                           timeout=45, text=True)
    if tests.returncode:
        raise RuntimeError("handbook regression test failed")
    urls = set(PRODUCTS)
    for body in bodies.values():
        urls.update(LINK.findall(body))
    with ThreadPoolExecutor(4) as pool:
        checks = dict(zip(sorted(urls), pool.map(check_link, sorted(urls))))
    fixes = []
    for href, (_, dest) in checks.items():
        if dest:
            for target, body in bodies.items():
                before = "](" + href + ")"
                if body.count(before) == 1:
                    fixes.append(dict(target=target, before=before, after="](" + dest + ")"))
    versions = {}
    for target, body in bodies.items():
        plain = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", body)
        tags = re.findall(r"(?:Node\.js|TypeScript|Python|Ollama) ?v?\d+(?:\.\d+)*", plain)
        if tags:
            versions[target] = sorted(set(tags))
    products = {}
    for url in PRODUCTS:
        if checks[url][0] == "ok":
            page = read(url)
            public_head = re.findall(r"<title[^>]*>.*?</title>|<meta [^>]*description[^>]*>", page, re.I | re.S)
            products[url] = sha256("".join(public_head).encode()).hexdigest()
    report = dict(checks=checks, products=products, handbook=tests.stdout.strip(),
                  test_runtime=subprocess.check_output(["node", "--version"], text=True).strip(),
                  fingerprints={t: sha256(b.encode()).hexdigest() for t, b in bodies.items()},
                  versions=versions)
    return bodies, fixes, report


def verify(kind, live, data):
    if kind == "original":
        href = "/blog/engineering-" + data["date"]
        for route in ["/", "/blog", "/api/library", "/feed.xml", "/sitemap.xml", href]:
            page = unescape(public(route + "?edition=" + data["date"]))
            if (data["title"] if route == href else href) not in page:
                raise RuntimeError("missing article on " + route)
    elif kind == "docs" and data.get("additions"):
        href = "/blog/guide-" + data["date"]
        for route in ["/docs", "/api/library", "/feed.xml", "/sitemap.xml", href]:
            page = unescape(public(route + "?edition=" + data["date"]))
            if (data["additions"][0]["title"] if route == href else href) not in page:
                raise RuntimeError("missing document on " + route)
    if kind != "original" and data["changes"]:
        checked = {}
        expected = posts(library(), live) if any(c["target"].startswith("post:") for c in data["changes"]) else {}
        for change in data["changes"]:
            target = change["target"]
            if target not in checked:
                if target.startswith("chapter:"):
                    checked[target] = json.loads(public("/api/chapters/" + target[8:]))["body"]
                else:
                    checked[target] = unescape(public("/blog/" + target[5:]))
            if target.startswith("chapter:") and change["after"] not in checked[target]:
                raise RuntimeError("revision not visible: " + target)
            if target.startswith("post:"):
                fingerprint = sha256(expected[target].encode()).hexdigest()
                if fingerprint not in checked[target]:
                    raise RuntimeError("article revision not visible: " + target)
