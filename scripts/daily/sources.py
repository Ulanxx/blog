"""从固定的出版方获取候选。搜索结果只用于排序，永远不作为抓取地址。"""
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from datetime import datetime, timedelta
from email.utils import parsedate_to_datetime
from html import unescape
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
from urllib.request import build_opener, HTTPRedirectHandler, Request
import json
import re
import xml.etree.ElementTree as ET

FEEDS = {
    "Google AI": "blog.google/technology/ai/rss/",
    "Google Research": "research.google/blog/rss/",
    "OpenAI": "openai.com/news/rss.xml",
    "Hugging Face": "huggingface.co/blog/feed.xml",
    "Microsoft Research": "www.microsoft.com/en-us/research/feed/",
    "InfoQ": "www.infoq.cn/feed",
    "量子位": "www.qbitai.com/feed",
    "美团技术团队": "tech.meituan.com/feed",
    "极客公园": "www.geekpark.net/rss",
}
PROJECTS = ["openai/codex", "anthropics/claude-code", "langchain-ai/langchain",
            "huggingface/transformers", "vllm-project/vllm", "ollama/ollama",
            "microsoft/vscode", "openai/openai-agents-python", "google-gemini/gemini-cli",
            "langgenius/dify", "sgl-project/sglang", "langchain-ai/langgraph"]
DISCOVERY = {"Google": "www.google.com/search?q=AI+agent+research+release&tbs=qdr:d",
             "X": "x.com/search?q=AI%20agent&f=live"}


def allowed(url, host):
    parsed = urlsplit(url)
    return parsed.scheme == "https" and parsed.netloc == host and not re.search(r'[\s<>"\\]', url)


class SameHost(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if allowed(newurl, req.host):
            return super().redirect_request(req, fp, code, msg, headers, newurl)
        return None


def fetch(url, limit=2_000_000):
    req = Request(url, headers={"User-Agent": "ZMZAI-Blog/1.0", "Accept-Encoding": "identity"})
    with build_opener(SameHost()).open(req, timeout=10) as res:
        data = res.read(limit + 1)
        if len(data) > limit:
            raise ValueError("too large")
        return data.decode("utf-8", "replace")


def clean(text):
    return " ".join(re.sub(r"<[^>]+>", " ", unescape(text)).split())


def key(text):
    return re.sub(r"[\W_]+", "", unquote(unescape(text))).casefold()


@dataclass(frozen=True)
class Article:
    publisher: str
    title: str
    url: str
    published: datetime
    description: str


def articles(name):
    if name == "arXiv":
        for row in json.loads(fetch("https://huggingface.co/api/daily_papers")):
            paper = row["paper"]
            if re.fullmatch(r"\d{4}\.\d{4,5}", paper["id"]):
                yield Article("arXiv", clean(paper["title"]), "https://arxiv.org/abs/" + paper["id"],
                              datetime.fromisoformat(paper["publishedAt"].replace("Z", "+00:00")),
                              clean(paper["summary"]))
        return
    if name in PROJECTS:
        for row in json.loads(fetch("https://api.github.com/repos/" + name + "/releases?per_page=3")):
            if row["draft"] or row["prerelease"] or not row["html_url"].startswith(
                    "https://github.com/" + name + "/releases/tag/"):
                continue
            lines = [re.split(r"https?://| by @| \(#\d+", line.strip("*- "))[0].strip()
                     for line in row["body"].splitlines() if line.startswith(("- ", "* "))]
            note = next((line for line in lines if 30 <= len(line) < 190 and
                         not re.search(r"(?i)dependabot|^chore|^bump |^ci[:(]|^docs[:(]|@|[<>]", line)), "")
            if note:
                yield Article(name.split("/")[0], name.split("/")[1] + " " + row["tag_name"],
                              row["html_url"], datetime.fromisoformat(row["published_at"].replace("Z", "+00:00")), clean(note))
        return
    feed = FEEDS[name]
    xml = fetch("https://" + feed)
    if "<!ENTITY" in xml:
        raise ValueError("entity")
    for item in ET.fromstring(xml).findall(".//item")[:40]:
        url = (item.findtext("link") or "").strip().split("?")[0].split("#")[0]
        if not allowed(url, feed.split("/")[0]) or not urlsplit(url).path.strip("/"):
            continue
        stamp = item.findtext("pubDate")
        try:
            published = parsedate_to_datetime(stamp) if stamp else datetime.strptime(
                urlsplit(url).path[:11] + "+0800", "/%Y/%m/%d%z")
            if not published.tzinfo:
                continue
        except (ValueError, TypeError):
            continue
        yield Article(name, clean(item.findtext("title") or ""), url, published,
                      clean(item.findtext("description") or ""))


def collect(now):
    def read(name):
        try:
            if name in DISCOVERY:
                return unquote(unescape(fetch("https://" + DISCOVERY[name])))
            return [a for a in articles(name) if timedelta() <= now - a.published <= timedelta(hours=72)]
        except Exception as exc:
            print("unavailable", name, type(exc).__name__, flush=True)
            return [] if name not in DISCOVERY else ""

    with ThreadPoolExecutor(5) as pool:
        results = list(pool.map(read, [*FEEDS, *PROJECTS, "arXiv", *DISCOVERY]))
    candidates = [a for batch in results[:-2] for a in batch]
    matches = set()
    for name, page in zip(DISCOVERY, results[-2:]):
        found = {a.url for a in candidates if a.url in page}
        print(name, "verified feed matches:", len(found))
        matches.update(found)
    candidates.sort(key=lambda a: (now - a.published > timedelta(hours=24),
                                   a.url not in matches, -a.published.timestamp()))
    return candidates


class Description(HTMLParser):
    value = ""

    def handle_starttag(self, tag, attrs):
        meta = dict(attrs)
        if tag == "meta" and (meta.get("name") == "description" or meta.get("property") == "og:description"):
            self.value = self.value or clean(meta.get("content") or "")


def verify(article):
    try:
        page = fetch(article.url)
        # 只接受原网站上能核对到标题的页面，排除跳到首页或验证页的链接。
        if article.url.startswith("https://github.com/"):
            return article.description if key(article.url.split("/")[-1]) in key(page) else None
        titles = re.findall(r"<title[^>]*>(.*?)</title>", page, re.I | re.S)
        if any(key(article.title)[:24] in key(title) for title in titles):
            parser = Description()
            parser.feed("".join(re.findall(r"<meta\s[^>]+>", page, re.I)))
            return parser.value or article.description
        return None
    except Exception as exc:
        print("source check failed", article.publisher, type(exc).__name__)
        return None
