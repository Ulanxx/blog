"""Private queue and persistent once-per-slot editorial runner."""
import argparse
from datetime import date, datetime, timedelta
import fcntl
import json
import os
from pathlib import Path
import re
import sys
from tempfile import NamedTemporaryFile
from zoneinfo import ZoneInfo

from audit import audit, library, posts, verify
from experiments import experiment
import model_writer

ZONE = ZoneInfo("Asia/Shanghai")
LIVE = Path(os.environ.get("BLOG_EDITORIAL_DIR", "/var/lib/blog-editorial/live"))
PRIVATE = LIVE.parent / "private"
TIMES = {"original": 10, "docs": 10, "review": 11}


def scheduled(kind, day):
    if kind == "review":
        return day.day == 1
    return day.weekday() in ((1, 4) if kind == "original" else (2,))


def due(kind, now):
    day = now.date()
    if now.hour < TIMES[kind]:
        day -= timedelta(days=1)
    while not scheduled(kind, day):
        day -= timedelta(days=1)
    return day


def write(path, data):
    with NamedTemporaryFile(mode="w", dir=path.parent, encoding="utf8") as f:
        json.dump(data, f, ensure_ascii=False)
        f.flush()
        if path.parent == LIVE:
            os.fchmod(f.fileno(), 0o644)
        os.fsync(f.fileno())
        os.link(f.name, path)
    fd = os.open(path.parent, os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def check_text(value, limit, short=False):
    if (not isinstance(value, str) or not value.strip() or len(value.encode("utf-16-le")) > 2*limit
            or re.search(r"[\x00-\x08\x0b-\x1f]|!\[|(?i:<script|<iframe|javascript:|data:text/html)", value)
            or (short and re.search(r"[\r\n<>]", value))):
        raise ValueError("invalid or oversized text")


def check_depth(body):
    """A minimum for new submissions, never a filter on published history."""
    prose = re.sub(r"(?ms)^(`{3,}|~{3,})[^\n]*\n.*?^\1[ \t]*$", "", body)
    sections = set(re.findall(r"^## (.+)$", prose, re.M))
    if len(re.findall(r"[\u4e00-\u9fff]", prose)) < 3200 or len(sections) < 6:
        raise ValueError("original needs 3200 Chinese prose characters and six sections")
    if not re.search(r"\]\(https://[^\s)]+\)", prose) or not re.search(
            r"(?m)^\|.*\|\s*\n\|[ :|-]+\|\s*\n\|.*\|", prose):
        raise ValueError("original needs a reference and an evidence table")
    if not re.search(r"(?m)^(?:`{3,}|~{3,})(?!figure|latency)\w+", body) and not re.search(
            r"复现|回放|复算|重放|复核", prose):
        raise ValueError("original needs a reproducible example")


def validate(data, kind, day):
    if not isinstance(data, dict) or data.get("date") != day or data.get("kind") != kind:
        raise ValueError("kind or date mismatch")
    if kind == "original":
        if set(data) != {"kind", "date", "title", "summary", "body"}:
            raise ValueError("wrong article fields")
        check_text(data["title"], 150, True)
        check_text(data["summary"], 400, True)
        check_text(data["body"], 30000)
        check_depth(data["body"])
    else:
        allowed = {"kind", "date", "changes", "report"}
        if kind == "docs" and "additions" in data:
            allowed.add("additions")
        if set(data) != allowed:
            raise ValueError("wrong review fields")
        check_text(data["report"], 5000)
        additions = data.get("additions", [])
        if not isinstance(additions, list) or len(additions) > 1:
            raise ValueError("invalid additions")
        for item in additions:
            if not isinstance(item, dict) or set(item) != {"title", "summary", "body"}:
                raise ValueError("invalid document fields")
            check_text(item["title"], 150, True)
            check_text(item["summary"], 400, True)
            check_text(item["body"], 30000)
            plain = re.sub(r"(?ms)^(`{3,}|~{3,})[^\n]*\n.*?^\1[ \t]*$", "", item["body"])
            if (len(re.findall(r"[\u4e00-\u9fff]", plain)) < 800 or
                    len(re.findall(r"^## .+", plain, re.M)) < 4 or
                    not re.search(r"\]\(https://[^\s)]+\)", plain)):
                raise ValueError("document needs 800 Chinese characters, four sections and a source")
        if not isinstance(data["changes"], list) or len(data["changes"]) > 100:
            raise ValueError("invalid changes")
        for c in data["changes"]:
            if not isinstance(c, dict) or set(c) != {"target", "before", "after"}:
                raise ValueError("wrong revision fields")
            target = c["target"]
            if not (re.fullmatch(r"chapter:[a-f0-9]{24}", target) or
                    (kind == "docs" and re.fullmatch(r"post:guide-\d{4}-\d\d-\d\d", target)) or
                    (kind == "review" and re.fullmatch(r"post:(?!ai-daily-)[a-z0-9-]+", target))):
                raise ValueError("disallowed target")
            check_text(c["before"], 6000)
            check_text(c["after"], 6000)
            if c["before"] == c["after"]:
                raise ValueError("empty edit")


def document_fallback(titles):
    """Choose a reviewed local guide once; an exhausted backlog stays empty."""
    for path in sorted(Path("content/editorial-docs").glob("*.json")):
        item = json.loads(path.read_text(encoding="utf8"))
        if item.get("title") not in titles:
            return item
    return None


def model_candidate(kind, day, titles, audit=None):
    try:
        if not model_writer.model_key():
            if audit is not None:
                audit["status"] = "unconfigured"
            return None
        def validate_item(item):
            payload = dict(date=day, kind=kind, **item) if kind == "original" else dict(
                date=day, kind=kind, report="model", changes=[], additions=[item])
            validate(payload, kind, day)
        item = model_writer.write(kind, titles, model_writer.sources(), validator=validate_item, audit=audit)
        if not item:
            if audit is not None:
                audit["status"] = "no_candidate"
            return None
        item["body"] = ("> 本文由服务器模型依据所列公开资料生成，并经自动来源核对与模型审稿。"
                        "重要事实请结合原文复核。\n\n" + item["body"])
        if kind == "original":
            result = dict(date=day, kind=kind, **item)
            validate(result, kind, day)
        else:
            result = item
            validate(dict(date=day, kind=kind, report="model", changes=[], additions=[item]), kind, day)
        if audit is not None:
            audit["status"] = "passed"
        return result
    except Exception as error:
        print("model editorial fallback unavailable:", type(error).__name__)
        if audit is not None:
            audit.update(status="failed", error_type=type(error).__name__)
        return None


def prepare(kind, day, draft):
    info = dict(source="server", date=day, kind=kind)
    if kind == "original":
        index = library()
        titles = {i["title"] for i in index}
        if draft and draft["title"] not in titles:
            info["source"] = "codex"
            return draft, info
        model_audit = {}
        candidate = model_candidate(kind, day, titles, model_audit)
        info["model_audit"] = model_audit
        if candidate:
            info["source"] = "model"
            return candidate, info
        return experiment(day, titles), info

    bodies, fixes, stats = audit(kind, LIVE)
    info.update(stats)
    reports = sorted(PRIVATE.glob("*-" + kind + ".report"))
    if reports:
        previous = json.loads(reports[-1].read_text())
        for field in ("fingerprints", "versions", "checks", "products"):
            old = previous.get(field, {})
            current = json.loads(json.dumps(stats[field]))
            info[field + "_changed"] = sorted(k for k in set(current) | set(old)
                                               if current.get(k) != old.get(k))
    if draft:
        info.update(source="codex", report=draft["report"])
    edits = []
    rejected = []
    for c in (draft["changes"] if draft else []) + fixes:
        target, before, after = c["target"], c["before"], c["after"]
        body = bodies.get(target, "")
        if (body.find(before) < 0 or body.find(before) != body.rfind(before)
                or any(e["target"] == target and before in e["after"] for e in edits)):
            rejected.append(target)
            continue
        bodies[target] = body.replace(before, after, 1)
        edits.append(c)
    info.update(rejected=rejected, applied=len(edits))
    result = dict(kind=kind, date=day, changes=edits)
    if kind == "docs":
        index = library()
        titles = {item["title"] for item in index}
        additions = draft.get("additions", []) if draft else []
        if additions and additions[0]["title"] in titles:
            info["rejected"].append("duplicate document title")
            additions = []
        if not additions:
            model_audit = {}
            candidate = model_candidate(kind, day, titles, model_audit)
            info["model_audit"] = model_audit
            if candidate:
                info["document_source"] = "model"
            else:
                candidate = document_fallback(titles)
                if candidate:
                    info["document_source"] = "server"
            additions = [candidate] if candidate else []
        else:
            info["document_source"] = "codex"
        if additions:
            if any(item.get("href") == "/blog/guide-" + day for item in index):
                raise ValueError("document path already in use")
            result["additions"] = additions
    return result, info


def run(kind, now):
    slot = due(kind, now)
    if slot < date.fromisoformat(os.environ["BLOG_EDITORIAL_FROM"]):
        print("before first scheduled slot")
        return
    day = slot.isoformat()
    key = day + "-" + kind
    dest = LIVE / (key + ".json")
    queued = PRIVATE / (key + ".draft")
    report = PRIVATE / (key + ".report")
    done = PRIVATE / (key + ".done")
    if done.exists():
        print(key, "already verified")
        return
    if dest.exists():
        data = json.loads(dest.read_text())
    else:
        draft = None
        if queued.exists():
            try:
                item = json.loads(queued.read_text())
                validate(item, kind, day)
                draft = item
            except (ValueError, KeyError, TypeError):
                print("invalid draft; use server fallback")
        data, info = prepare(kind, day, draft)
        validate(data if kind == "original" else dict(data, report="checked"), kind, day)
        if report.exists():
            # A crash before the public link can leave a report without its issue.
            report.replace(report.with_suffix(".interrupted"))
        write(report, info)
        print(key, info["source"], "checked", len(info.get("fingerprints", {})),
              "applied", info.get("applied", 0), "rejected", info.get("rejected", []))
        write(dest, data)
    verify(kind, LIVE, data)
    write(done, {"verified": datetime.now(ZONE).isoformat()})
    print(key, "verified")


def intake(mode, kind, now):
    day = now.date().isoformat()
    key = day + "-" + kind
    queue = PRIVATE / (key + ".draft")
    if (LIVE / (key + ".json")).exists():
        return "completed " + key if (PRIVATE / (key + ".done")).exists() else "verifying " + key
    if not scheduled(kind, now.date()) or now.hour >= TIMES[kind]:
        return "closed " + key
    if queue.exists():
        return "queued " + key
    if mode == "submit":
        raw = sys.stdin.buffer.read(500001)
        if len(raw) > 500000:
            raise ValueError("oversized input")
        data = json.loads(raw)
        validate(data, kind, day)
        end = datetime.now(ZONE)
        if end.date() != now.date() or end.hour >= TIMES[kind]:
            return "closed " + key
        write(queue, data)
        return "queued " + key
    return "open " + key


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["status", "submit", "run", "preview", "latest", "posts"])
    parser.add_argument("kind", choices=TIMES)
    args = parser.parse_args()
    now = datetime.now(ZONE)
    kind = args.kind
    LIVE.mkdir(mode=0o755, parents=True, exist_ok=True)
    PRIVATE.mkdir(mode=0o700, parents=True, exist_ok=True)
    if args.mode == "run":
        with (PRIVATE / "lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            run(kind, now)
    elif args.mode == "preview":
        data, report = prepare(kind, now.date().isoformat(), None)
        if kind == "original":
            validate(data, kind, now.date().isoformat())
        print(json.dumps([data, report], ensure_ascii=False))
    elif args.mode == "latest":
        reports = sorted(PRIVATE.glob("*-" + kind + ".report"))
        if reports:
            path = reports[-1]
            print("verified" if path.with_suffix(".done").exists() else "pending verification", path.read_text())
        else:
            print("no report yet")
    elif args.mode == "posts":
        print(json.dumps(posts(library(), LIVE), ensure_ascii=False))
    else:
        print(intake(args.mode, kind, now))


if __name__ == "__main__":
    main()
