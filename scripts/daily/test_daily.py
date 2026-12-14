from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main
from unittest.mock import patch
from urllib.parse import unquote

from editor import compose, select, duplicate
from publish import history, publish, run
from sources import Article, allowed, key, verify


class DailyTests(TestCase):
    def setUp(self):
        self.day = "2026-01-02"
        self.articles = [
            Article("机构" + str(i), title, "https://example.com/" + str(i),
                    datetime(2026, 1, 1, tzinfo=timezone.utc), "")
            for i, title in enumerate(["AI 知识库检索", "AI 编程工具", "AI 语音交互",
                                       "多 Agent 工作流", "AI 工具调用", "AI 模型评测"])
        ]

    def test_original_only(self):
        self.assertFalse(allowed("https://example.com.evil.invalid/post", "example.com"))
        self.assertFalse(allowed("http://example.com/post", "example.com"))
        with patch("sources.fetch", return_value="<title>登录</title>"):
            self.assertIsNone(verify(self.articles[0]))
        with patch("sources.fetch", return_value='<title>AI 知识库检索</title><meta name="description" content="导语">'):
            self.assertEqual(verify(self.articles[0]), "导语")

    def test_repeated_unverified_or_insufficient(self):
        good = select(self.articles, {self.articles[0].url}, {key(self.articles[1].title)},
                      lambda a: None if a == self.articles[2] else "更新")
        self.assertEqual([a.url for a, _ in good], [a.url for a in self.articles[3:]])
        self.assertTrue(all(a.description == "更新" for a, _ in good))
        with self.assertRaises(RuntimeError):
            select(self.articles[:2] * 3, set(), set(), lambda _: "更新")

    def test_version_aliases(self):
        self.assertTrue(duplicate("Introducing Model‑2.4 Pro", {key("Model-2.4 Pro 的发布说明")}))
        self.assertFalse(duplicate("Introducing Model‑2.5 Pro", {key("Model-2.4 Pro 的发布说明")}))

    def test_atomic_and_history(self):
        with TemporaryDirectory() as name:
            root = Path(name)
            dest = root / ("ai-daily-" + self.day + ".json")
            (root / "ai-daily-old.mdx").write_text("[来源 · 内容](https://example.com/%3D) · 2025-01-01 · 测试")
            edition = compose(self.day, select(self.articles, set(), set(), lambda _: "更新"))
            publish(edition, dest)
            with self.assertRaises(FileExistsError):
                publish({}, dest)
            urls, titles = history(root, root)
            self.assertEqual(len(urls), 6)
            self.assertIn(unquote("https://example.com/%3D"), urls)
            self.assertIn("内容", titles)

    def test_duplicate_day_only_verifies(self):
        with TemporaryDirectory() as name, patch("publish.CONTENT", Path(name)), \
                patch("publish.STORE", Path(name)), patch("publish.datetime") as clock, \
                patch.dict("os.environ", {"BLOG_SITE_URL": "https://example.com"}), \
                patch("publish.collect") as collect, patch("publish.verify_live") as verify_live:
            clock.now.return_value = datetime(2026, 1, 2, 9)
            path = Path(name) / ("ai-daily-" + self.day + ".mdx")
            path.touch()
            run(False)
            collect.assert_not_called()
            verify_live.assert_called_once_with("https://example.com", path)


if __name__ == "__main__":
    main()
