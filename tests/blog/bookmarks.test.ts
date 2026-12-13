import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { parseSaved, sourcesFromMarkdown, uniqueBookmarks } from "../../modules/blog/bookmarks";

test("创刊号每则原文都有日期、独立链接与分类", () => {
  const body = readFileSync("content/blog/ai-daily-2026-12-13.mdx", "utf8");
  const sources = sourcesFromMarkdown(body);
  expect(uniqueBookmarks(sources)).toHaveLength(12);
  expect(new Set(sources.map((s) => s.category)).size).toBe(5);
  expect(sources.every((s) => s.date && s.date <= "2026-12-13")).toBe(true);
});

test("普通链接、非 HTTPS 和同地址旧标题不进入精选书签", () => {
  const line = "[新标题](https://example.com/article?a=1) · 2026-12-11 · Agent 实践";
  const sources = sourcesFromMarkdown([line, line.replace("新", "旧"), line.replace("https", "http"), "[文档](/docs)"].join("\n"));
  expect(sources).toHaveLength(2);
  expect(uniqueBookmarks(sources).map((s) => s.title)).toEqual(["新标题"]);
});

test("本地收藏仅接受站内文章、文档与 HTTPS 地址", () => {
  const rows = ["/blog/a", "/learn/b", "https://example.com", "javascript:bad", "//example.com", null]
    .map((href) => ({ href, category: "稍后阅读", title: "收藏" }));
  expect(parseSaved(JSON.stringify(rows))).toHaveLength(3);
  expect(parseSaved(null)).toEqual([]);
});
