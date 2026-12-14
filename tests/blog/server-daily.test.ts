import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test, vi } from "vitest";
import { dailySources, listPosts } from "../../modules/blog";
import { serverDailies } from "../../modules/blog/server-daily";

test("部署后实时收录当天精选与书签，拒绝同名、未来、空稿、重复链接及非法内容", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "blog-test-"));
  const date = "2025-02-03";
  const slug = "ai-daily-" + date;
  const items = [1, 2, 3].map((i) => ({
    href: "https://example.com/" + i, title: "原文 " + i, date, category: "团队协作",
    heading: "小标题", body: "导读", advice: "练习",
  }));
  const data = { date, title: "一期精选", summary: "摘要", items };
  const put = (value: unknown) => writeFile(path.join(dir, slug + ".json"), JSON.stringify(value));
  try {
    vi.stubEnv("BLOG_DAILY_DIR", dir);
    expect((await listPosts()).find((p) => p.slug === slug)).toBeUndefined();
    await put(data);
    const post = (await listPosts()).find((p) => p.slug === slug)!;
    expect(await dailySources(post)).toEqual(items.map(({ title, href, category, date }) => ({ title, href, category, date })));
    expect(await serverDailies(new Set([slug]), dir, date)).toEqual([]);
    expect(await serverDailies(new Set(), dir, "2025-02-02")).toEqual([]);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const bad of [
      { date: "2025-02-02" }, { title: "<script>" }, { items: [] },
      { items: [items[0], ...items] },
      { items: [...items, { ...items[0], href: "javascript:alert(1)" }] },
    ]) {
      await put({ ...data, ...bad });
      expect(await serverDailies(new Set(), dir, date)).toEqual([]);
    }
    expect(log).toHaveBeenCalledTimes(5);
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  }
});
