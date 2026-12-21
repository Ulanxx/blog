import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main
from unittest.mock import patch

import artwork

ROW = {"href": "/blog/sample", "title": "选择哪个版本", "text": "说明 测试"}
ART = {"sky": ["#112233", "#abcdef"],
       "paths": [[f"#{n}1abcd", f"M0 0L{n}00 50L0 400Z"] for n in range(1, 7)]}


class ArtworkTests(TestCase):
    def test_matches_web_keys_and_rejects_active_or_malformed_data(self):
        self.assertEqual(artwork.fingerprint(ROW), "d9db61281d41f8b3b9b29ac9d73f5bb4bda8ec059a4a9b8c28e61119f8d579b9")
        self.assertTrue(artwork.valid(ART))
        for invalid in [None, {}, dict(ART, paths=[]), dict(ART, url="test"),
                        dict(ART, sky=["url(test)", "#ffeedd"]),
                        dict(ART, paths=ART["paths"] + [["#111111", 'M0 0"/><script>']])]:
            self.assertFalse(artwork.valid(invalid))

    def test_retry_backoff_cache_and_duplicate_check(self):
        index = {"items": [ROW, dict(ROW, href="/blog/other"), dict(ROW, href="/admin")]}
        with TemporaryDirectory() as path, patch.object(artwork, "ROOT", Path(path)), \
                patch.object(artwork, "public", return_value=json.dumps(index)), \
                patch.object(artwork, "complete", side_effect=[TimeoutError(), json.dumps(ART), json.dumps(ART)]) as model:
            self.assertFalse(artwork.run())
            self.assertEqual(len(list(Path(path).glob("*.json"))), 1)
            self.assertTrue(artwork.run())
            self.assertEqual(model.call_count, 2)
            with patch.object(artwork.time, "time", return_value=9999999999):
                self.assertFalse(artwork.run())
            self.assertEqual(model.call_count, 3)
            self.assertEqual(len(list(Path(path).glob("*.json"))), 1)

    def test_changed_title_generates_new_asset_without_replacing_old_one(self):
        items = [ROW, dict(ROW, title="新版")]
        with TemporaryDirectory() as path, patch.object(artwork, "ROOT", Path(path)), \
                patch.object(artwork, "public", side_effect=[json.dumps({"items": [row]}) for row in items]), \
                patch.object(artwork, "complete", return_value=json.dumps(ART)):
            self.assertTrue(artwork.run())
            self.assertTrue(artwork.run())
            self.assertEqual(len(list(Path(path).glob("*.json"))), 2)


if __name__ == "__main__":
    main()
