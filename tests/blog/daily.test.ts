import { readdir } from "node:fs/promises";
import { expect, test } from "vitest";
import { BLOG_CONTENT_DIR, dailySources, isDailyPost, listPosts } from "../../modules/blog";

test("每期精选都可被公开列表和书签识别，日期与文件名一致", async () => {
  const files = (await readdir(BLOG_CONTENT_DIR)).filter((file) => file.startsWith("ai-daily-") && file.endsWith(".mdx"));
  const issues = (await listPosts()).filter(isDailyPost);
  expect(issues.map((p) => p.slug + ".mdx").sort()).toEqual(files.sort());
  const seen = new Set<string>();
  for (const issue of issues) {
    expect(issue.slug).toBe("ai-daily-" + issue.date);
    const sources = await dailySources(issue);
    expect(sources.length, issue.slug).toBeGreaterThanOrEqual(3);
    for (const source of sources) {
      expect(source.category.trim()).not.toBe("");
      expect(source.date && source.date <= issue.date).toBe(true);
      expect(seen.has(source.href), source.href).toBe(false);
      seen.add(source.href);
    }
  }
});
