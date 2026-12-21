from datetime import datetime
from io import BytesIO
import json
from pathlib import Path
import tempfile
from unittest import TestCase, main
from unittest.mock import patch

import job
from audit import check_link
from cadence import replay
from experiments import FIELD_GUIDE, experiment


class TaskTests(TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        for folder in ("live", "private"):
            (self.root / folder).mkdir()
        state = patch.multiple(job, LIVE=self.root / "live", PRIVATE=self.root / "private")
        state.start()
        self.addCleanup(state.stop)
        env = patch.dict("os.environ", {"BLOG_EDITORIAL_FROM": "2026-12-15"})
        env.start()
        self.addCleanup(env.stop)
        self.now = datetime(2026, 12, 15, 10, tzinfo=job.ZONE)

    def test_schedule_and_reboot(self):
        self.assertEqual(str(job.due("original", self.now.replace(hour=9))), "2026-12-11")
        self.assertEqual(str(job.due("original", self.now.replace(day=19))), "2026-12-18")
        self.assertEqual(str(job.due("docs", self.now.replace(day=17))), "2026-12-16")
        self.assertEqual(str(job.due("review", self.now)), "2026-12-01")
        self.assertEqual(str(job.due("review", self.now.replace(year=2027, month=1, day=1, hour=11))), "2027-01-01")
        job.run("docs", self.now)
        self.assertFalse(list(job.LIVE.iterdir()))

    def test_publication_and_retry(self):
        data = experiment("2026-12-15", set())
        with patch("job.datetime") as clock, patch("job.sys.stdin") as stdin:
            early = self.now.replace(hour=9)
            clock.now.return_value = early
            stdin.buffer = BytesIO(json.dumps(data).encode())
            self.assertTrue(job.intake("submit", "original", early).startswith("queued"))
        self.assertFalse(list(job.LIVE.iterdir()))
        with patch("job.library", return_value=[]), patch("job.experiment") as fallback, \
                patch("job.verify", side_effect=[RuntimeError("offline"), None]) as verify:
            with self.assertRaises(RuntimeError):
                job.run("original", self.now)
            job.run("original", self.now)
            job.run("original", self.now)
            self.assertEqual(verify.call_count, 2)
            fallback.assert_not_called()
        self.assertEqual(json.loads(next(job.LIVE.iterdir()).read_text()), data)
        self.assertEqual(len(list(job.LIVE.iterdir())), 1)

    def test_invalid_draft_and_fallback_examples(self):
        data = experiment("2026-12-15", set())
        job.validate(data, "original", "2026-12-15")
        for body in ("## 短稿\n" + "字" * 900, "~~~js\n" + "字" * 5000 + "\n~~~",
                     data["body"].replace("https://", ""), data["body"].replace("|", "")):
            with self.assertRaises(ValueError):
                job.validate(dict(data, body=body), "original", "2026-12-15")
        (job.PRIVATE / "2026-12-15-original.draft").write_text("{}")
        with patch("job.library", return_value=[]), patch("job.verify"):
            job.run("original", self.now)
        self.assertEqual(json.loads(next(job.LIVE.iterdir()).read_text())["title"], FIELD_GUIDE)

    def test_later_fallbacks_and_missing_batch(self):
        day = "2026-12-18"
        releases = {"1.0." + str(i): [dict(yanked=False, upload_time_iso_8601=f"2026-11-{i:02}T10:00:00Z")]
                    for i in range(1, 10)}
        with patch("audit.read", return_value=json.dumps(dict(releases=releases))):
            package = experiment(day, {FIELD_GUIDE})
            job.validate(package, "original", day)
            self.assertIn("openai", package["title"])
        feed = "<rss>" + "".join(f"<item><link>/blog/ai-daily-2026-12-{d}</link></item>"
                                for d in (11, 12, 12)) + "</rss>"
        with patch("audit.read", side_effect=OSError), patch("experiments.public", return_value=feed):
            article = experiment(day, {FIELD_GUIDE})
            self.assertIn("RSS", article["title"])
            job.validate(article, "original", day)
        rows = [("2026-12-11", "a"), ("2026-12-12", "b")]
        normal, waits = replay(rows, 4)
        after, late = replay(rows, 4, min(normal))
        self.assertEqual(waits, [0, 6])
        self.assertEqual(late, [7, 6])
        self.assertEqual(list(after.values()), [2])

    def test_stale_and_ambiguous(self):
        target = "chapter:" + "a"*24
        change = {"target": target, "before": "旧", "after": "新"}
        draft = dict(kind="docs", date="2026-12-16", changes=[change], report="复核")
        for old, expected in [("旧版", [change]), ("旧旧", []), ("已改", [])]:
            with patch("job.audit", return_value=({target:old}, [], {})), patch("job.library", return_value=[]):
                data, info = job.prepare("docs", draft["date"], draft)
                self.assertEqual(data["changes"], expected)
                self.assertNotIn("report", data)
                self.assertEqual(info["source"], "codex")
        change["target"] = "post:abc"
        with self.assertRaises(ValueError):
            job.validate(draft, "docs", draft["date"])

    def test_docs_addition_validation(self):
        item = dict(json.loads(Path("content/editorial-docs/001-replay-isolation.json").read_text()), title="回放")
        draft = dict(kind="docs", date="2026-12-16", changes=[], report="复核", additions=[item])
        job.validate(draft, "docs", draft["date"])
        for bad in ([dict(item, body="<script>")], [dict(item, body="短稿")], [item, item]):
            with self.assertRaises(ValueError):
                job.validate(dict(draft, additions=bad), "docs", draft["date"])
        change = {"target": "post:guide-2026-12-09", "before": "旧", "after": "新"}
        job.validate(dict(draft, additions=[], changes=[change]), "docs", draft["date"])
        with self.assertRaises(ValueError):
            job.validate(dict(draft, additions=[], changes=[dict(change, target="post:other")]), "docs", draft["date"])

    def test_docs_fallback_and_deduplication(self):
        item = dict(json.loads(Path("content/editorial-docs/001-replay-isolation.json").read_text()), title="测试文档")
        with patch("job.audit", return_value=({}, [], {})), patch("job.library", return_value=[]), patch("job.document_fallback", return_value=item):
            data, info = job.prepare("docs", "2026-12-16", None)
            self.assertEqual(data["additions"], [item])
            self.assertEqual(info["source"], "server")
        with patch("job.audit", return_value=({}, [], {})), \
             patch("job.library", return_value=[{"title": "不同标题", "href": "/blog/guide-2026-12-16"}]), \
             patch("job.document_fallback", return_value=item):
            with self.assertRaises(ValueError):
                job.prepare("docs", "2026-12-16", None)

    def test_model_fallback_is_validated_and_local_draft_remains_first(self):
        original = experiment("2026-12-15", set())
        with patch("job.library", return_value=[]), patch("job.model_candidate") as candidate:
            data, info = job.prepare("original", "2026-12-15", original)
            self.assertEqual(data, original)
            self.assertEqual(info["source"], "codex")
            candidate.assert_not_called()
        with patch("job.library", return_value=[]), patch("job.model_candidate", return_value=original):
            data, info = job.prepare("original", "2026-12-15", None)
            self.assertEqual(data, original)
            self.assertEqual(info["source"], "model")

    def test_model_failure_uses_reviewed_docs_candidate(self):
        item = dict(json.loads(Path("content/editorial-docs/002-eval-dataset.json").read_text()))
        with patch("job.audit", return_value=({}, [], {})), patch("job.library", return_value=[]), \
             patch("job.model_candidate", return_value=None), patch("job.document_fallback", return_value=item):
            result, info = job.prepare("docs", "2026-12-16", None)
            self.assertEqual(result["additions"], [item])
            self.assertEqual(info["document_source"], "server")

    def test_model_candidate_rejects_short_generated_document(self):
        short = {"title": "回放", "summary": "说明", "body": "字" * 20}
        with patch.dict("os.environ", {"BLOG_RELAY_KEY": "test"}), \
             patch("job.model_writer.sources", return_value=[]), patch("job.model_writer.write", return_value=short):
            self.assertIsNone(job.model_candidate("docs", "2026-12-16", set()))

    def test_model_document_publishes_once_with_audit_metadata(self):
        item = json.loads(Path("content/editorial-docs/002-eval-dataset.json").read_text())
        item["title"] = "Agent 外循环：" + job.model_writer.TOPICS[0]
        source_a = "https://www.anthropic.com/research/demystifying-evals-for-ai-agents"
        source_b = "https://www.langchain.com/resources/agent-observability"
        material = [{"url": source_a, "text": "这是可以核对的原始证据文本"},
                    {"url": source_b, "text": "这是另一条可以核对的原始证据文本"}]
        draft = dict(item, evidence=[{"url": source_a, "quote": "这是可以核对的原始证据文本"}])
        with patch.dict("os.environ", {"BLOG_RELAY_KEY": "test", "BLOG_RELAY_MODEL": "test"}), \
             patch("job.audit", return_value=({}, [], {})), patch("job.library", return_value=[]), \
             patch("job.model_writer.sources", return_value=material), \
             patch("job.model_writer.complete", side_effect=[json.dumps(draft), '{"approved":true,"reason":"ok"}']) as complete, \
             patch("job.verify"):
            now = self.now.replace(day=16)
            job.run("docs", now)
            job.run("docs", now)
            self.assertEqual(complete.call_count, 2)
            saved = json.loads(next(job.LIVE.iterdir()).read_text())
            self.assertTrue(saved["additions"][0]["body"].startswith("> 本文由服务器模型"))
            self.assertEqual(saved["additions"][0]["title"], item["title"])
            report = json.loads((job.PRIVATE / "2026-12-16-docs.report").read_text())
            self.assertEqual(report["document_source"], "model")
            self.assertEqual(report["model_audit"]["status"], "passed")
            self.assertEqual(len(report["model_audit"]["sources"]), 2)

    def test_docs_retry_keeps_same_public_record(self):
        item = dict(json.loads(Path("content/editorial-docs/001-replay-isolation.json").read_text()), title="测试文档")
        with patch("job.audit", return_value=({}, [], {})), patch("job.library", return_value=[]), \
             patch("job.document_fallback", return_value=item) as fallback, \
             patch("job.verify", side_effect=[RuntimeError("offline"), None]):
            now = self.now.replace(day=16)
            with self.assertRaises(RuntimeError):
                job.run("docs", now)
            job.run("docs", now)
            job.run("docs", now)
            self.assertEqual(fallback.call_count, 1)
            self.assertEqual(json.loads(next(job.LIVE.iterdir()).read_text())["additions"], [item])

    def test_fallback_skips_published_titles(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "a.json").write_text(json.dumps({"title": "甲", "summary": "说明", "body": "内容"}))
            (root / "b.json").write_text(json.dumps({"title": "乙", "summary": "说明", "body": "内容"}))
            with patch("job.Path") as path:
                path.return_value.glob.return_value = sorted(root.glob("*.json"))
                self.assertEqual(job.document_fallback({"甲"})["title"], "乙")
                self.assertIsNone(job.document_fallback({"甲", "乙"}))

    def test_docs_addition_and_revision_are_both_verified(self):
        from audit import verify
        doc = {"date": "2026-12-16", "kind": "docs", "additions": [{"title": "回放"}],
               "changes": [{"target": "chapter:" + "a" * 24, "after": "新版"}]}
        def page(route):
            if route.startswith("/api/chapters/"):
                return json.dumps({"body": "新版"})
            return "回放" if route.startswith("/blog/guide-") else "/blog/guide-2026-12-16"
        with patch("audit.public", side_effect=page):
            verify("docs", self.root / "live", doc)

    def test_no_change_review_and_safe_redirect(self):
        with patch("job.audit", return_value=({}, [], {})), patch("job.verify"):
            job.run("review", self.now.replace(year=2027, month=1, day=1, hour=11))
        self.assertEqual(json.loads(next(job.LIVE.iterdir()).read_text())["changes"], [])
        with patch("audit.read") as read:
            self.assertEqual(check_link("https://example.net/unlisted"), ("manual", None))
            read.assert_not_called()


if __name__ == "__main__":
    main()
