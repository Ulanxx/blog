from datetime import datetime
from io import BytesIO
import json
from pathlib import Path
import tempfile
from unittest import TestCase, main
from unittest.mock import patch

import job
from audit import check_link
from experiments import CASES, experiment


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
        titles = set()
        for case in CASES:
            data = experiment("2026-12-15", titles)
            job.validate(data, "original", "2026-12-15")
            self.assertEqual(data["title"], case[0])
            titles.add(case[0])
        (job.PRIVATE / "2026-12-15-original.draft").write_text("{}")
        with patch("job.library", return_value=[]), patch("job.verify"):
            job.run("original", self.now)
        self.assertEqual(json.loads(next(job.LIVE.iterdir()).read_text())["title"], CASES[0][0])

    def test_stale_and_ambiguous(self):
        target = "chapter:" + "a"*24
        change = {"target": target, "before": "旧", "after": "新"}
        draft = dict(kind="docs", date="2026-12-16", changes=[change], report="复核")
        for old, expected in [("旧版", [change]), ("旧旧", []), ("已改", [])]:
            with patch("job.audit", return_value=({target:old}, [], {})):
                data, info = job.prepare("docs", draft["date"], draft)
                self.assertEqual(data["changes"], expected)
                self.assertNotIn("report", data)
                self.assertEqual(info["source"], "codex")
        change["target"] = "post:abc"
        with self.assertRaises(ValueError):
            job.validate(draft, "docs", draft["date"])

    def test_no_change_review_and_safe_redirect(self):
        with patch("job.audit", return_value=({}, [], {})), patch("job.verify"):
            job.run("review", self.now.replace(year=2027, month=1, day=1, hour=11))
        self.assertEqual(json.loads(next(job.LIVE.iterdir()).read_text())["changes"], [])
        with patch("audit.read") as read:
            self.assertEqual(check_link("https://example.net/unlisted"), ("manual", None))
            read.assert_not_called()


if __name__ == "__main__":
    main()
