"""Daily server job. No model, shell, database or repository credentials."""
import argparse
from datetime import datetime
from html import unescape
import json
import os
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
from urllib.parse import unquote
from zoneinfo import ZoneInfo

from editor import compose, select
from sources import collect, fetch, key

ZONE = ZoneInfo("Asia/Shanghai")
CONTENT = Path("content/blog")
STORE = Path(os.environ.get("BLOG_DAILY_DIR", "/var/lib/blog-daily"))
SOURCE = re.compile(r"^\[([^\]\n]+)\]\((https://\S+)\) · ", re.M)


def links(path):
    if path.suffix == ".mdx":
        return SOURCE.findall(path.read_text())
    return [(item["title"], item["href"]) for item in json.loads(path.read_text())["items"]]


def history(content, store):
    urls, titles = set(), set()
    for path in [*content.glob("ai-daily-*.mdx"), *store.glob("ai-daily-*.json")]:
        for title, url in links(path):
            urls.add(unquote(url).rstrip("/"))
            titles.add(key(title.split(" · ", 1)[-1]))
    return urls, titles


def publish(edition, dest):
    # 同目录硬链接原子发布。目标已存在时内核拒绝覆盖。
    with NamedTemporaryFile(dir=dest.parent, mode="w", encoding="utf-8") as tmp:
        json.dump(edition, tmp, ensure_ascii=False)
        tmp.flush()
        os.fchmod(tmp.fileno(), 0o644)
        os.fsync(tmp.fileno())
        os.link(tmp.name, dest)
    fd = os.open(dest.parent, os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def verify_live(base, path):
    slug = path.stem
    for route in ["/", "/daily", "/api/library", "/feed.xml", "/blog/" + slug, "/bookmarks"]:
        page = unescape(fetch(base + route + "?edition=" + slug, limit=16_000_000))
        if route not in ["/bookmarks", "/blog/" + slug] and "/blog/" + slug not in page:
            raise RuntimeError("missing edition on " + route)
        if route in ["/bookmarks", "/blog/" + slug]:
            sources = links(path)
            if len(sources) < 3 or not all(url in page for _, url in sources):
                raise RuntimeError("missing source on " + route)
        print("verified", route)


def run(preview):
    now = datetime.now(ZONE)
    day = now.date().isoformat()
    slug = "ai-daily-" + day
    if not preview and now.hour < 9:
        print("before 09:00, waiting for today's timer")
        return
    if not CONTENT.is_dir():
        raise RuntimeError("missing blog content")
    existing = CONTENT / (slug + ".mdx")
    dest = STORE / (slug + ".json")
    if preview or not (existing.exists() or dest.exists()):
        sources = collect(now)
        selected = select(sources, *history(CONTENT, STORE))
        edition = compose(day, selected)
        print("verified candidates", len(selected), "of", len(sources))
        if preview:
            print(json.dumps(edition, ensure_ascii=False))
            return
        if datetime.now(ZONE).date() != now.date():
            raise RuntimeError("day changed")
        publish(edition, dest)
        print("published", slug)
    else:
        print("already published", slug)
    verify_live(os.environ["BLOG_SITE_URL"].rstrip("/"), existing if existing.exists() else dest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", action="store_true", help="only print a new selection")
    run(parser.parse_args().preview)
