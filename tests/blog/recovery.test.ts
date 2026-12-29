import { copyFile, cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { artworkUrl } from "@/modules/blog/artwork";

const origin = "https://blog.example.invalid";
vi.mock("@/config/site.config", () => ({
  getSiteConfig: () => ({ name: "样例站", description: "恢复演练", url: origin }),
}));
vi.mock("@/app/lib/library", () => ({ library: async () => [] }));

test("从独立快照恢复精选、修订、私有验收记录和配图，重新生成双语 RSS", async () => {
  const root = await mkdtemp(join(tmpdir(), "blog-recovery-"));
  const snapshot = join(root, "snapshot");
  const restored = join(root, "restored");
  const live = "blog-editorial/live";
  const privateDir = "blog-editorial/private";
  const covers = "blog-editorial/covers";
  const date = "2025-01-08";
  const slug = "ai-daily-" + date;
  const original = "engineering-2025-01-03";
  const guide = "guide-" + date;
  const chapter = "chapter:" + "a".repeat(24);
  const daily = {
    date, title: "虚构精选", summary: "恢复练习",
    items: [1, 2, 3].map(i => ({
      href: `https://source.example.invalid/${i}`, date, title: "来源 " + i,
      category: "练习", heading: "标题", body: "导读", advice: "建议",
    })),
  };
  const key = artworkUrl("/blog/" + slug, daily.title, daily.summary + " AI 每日精选").split("/").pop()!;
  const records = [
    { date: "2025-01-03", kind: "original", title: "虚构原创", summary: "摘要", body: "旧结论" + "甲".repeat(320) },
    { date, kind: "docs", changes: [{ target: chapter, before: "初版", after: "周修" }],
      additions: [{ title: "虚构指南", summary: "简介", body: "练习".repeat(160) }] },
    { date: "2025-02-01", kind: "review", changes: [
      { target: chapter, before: "周修", after: "月修" },
      { target: "post:" + original, before: "旧结论", after: "新结论" },
    ] },
  ];
  const files = new Map<string, string>();
  function save(path: string, data: object) {
    files.set(path, JSON.stringify(data));
  }
  save(`blog-daily/${slug}.json`, daily);
  for (const row of records) {
    const slot = row.date + "-" + row.kind;
    save(`${live}/${slot}.json`, row);
    save(`${privateDir}/${slot}.report`, { date: row.date, kind: row.kind, source: "server", report: "PRIVATE_REPORT" });
    save(`${privateDir}/${slot}.done`, { verified: row.date + "T11:30:00+08:00" });
  }
  save(`${privateDir}/2025-02-04-original.draft`, { ...records[0], date: "2025-02-04", title: "PRIVATE_DRAFT" });
  save(`${covers}/${key}.json`, {
    sky: ["#ffffff", "#000000"],
    paths: Array.from({ length: 6 }, (_, i) => [`#ff123${i}`, `M0 0L11 ${i}Z`]),
  });
  for (const dir of ["content/blog", "content/blog/en"]) {
    files.set(dir + "/sample.mdx", "---\ntitle: Sample\nsummary: Example\ndate: '2025-01-01'\n---\nSample");
  }

  try {
    for (const dir of ["blog-daily", live, privateDir, covers, "content/blog/en"]) {
      await mkdir(join(snapshot, dir), { recursive: true, mode: dir === privateDir ? 0o700 : 0o755 });
    }
    for (const [path, value] of files) {
      await writeFile(join(snapshot, path), value, { mode: path.startsWith(privateDir + "/") ? 0o600 : 0o644 });
    }
    await cp(snapshot, restored, { recursive: true, force: false, errorOnExist: true });
    expect((await stat(join(restored, privateDir))).mode & 0o777).toBe(0o700);
    for (const [path, value] of files) {
      const file = join(restored, path);
      expect(await readFile(file, "utf8"), path).toBe(value);
      if (path.startsWith(privateDir + "/")) expect((await stat(file)).mode & 0o777).toBe(0o600);
    }

    vi.stubEnv("BLOG_DAILY_DIR", join(restored, "blog-daily"));
    vi.stubEnv("BLOG_EDITORIAL_DIR", join(restored, live));
    vi.stubEnv("BLOG_COVER_DIR", join(restored, covers));
    // Both MDX readers capture cwd at import time. Only expose the fictional release.
    const cwd = vi.spyOn(process, "cwd").mockReturnValue(restored);
    const { BLOG_CONTENT_DIR, dailySources, listPosts } = await import("@/modules/blog");
    const { editorial } = await import("@/modules/blog/editorial");
    const { GET: library } = await import("@/app/api/library/route");
    const { GET: artwork } = await import("@/app/artwork/[key]/route");
    const { GET: chinese } = await import("@/app/feed.xml/route");
    const { GET: english } = await import("@/app/en/feed.xml/route");
    cwd.mockRestore();
    expect(BLOG_CONTENT_DIR).toBe(join(restored, "content/blog"));
    const posts = await listPosts();
    expect(posts.map(p => p.slug).sort()).toEqual([slug, original, guide, "sample"]);
    const sources = await dailySources(posts.find(p => p.slug === slug)!);
    expect(sources.map(s => s.href)).toEqual(daily.items.map(s => s.href));
    expect(posts.find(p => p.slug === original)?.markdown).toMatch(/^新结论/);
    expect((await editorial()).revise(chapter, "初版")).toBe("月修");

    const index = await (await library(new Request(origin + "/api/library"))).json();
    const feed = await (await chinese()).text();
    const en = await (await english()).text();
    expect(feed).toContain("<language>zh-CN</language>");
    expect(en).toContain("<language>en</language>");
    for (const id of [slug, original, guide]) {
      const href = "/blog/" + id;
      expect(index.items).toContainEqual(expect.objectContaining({ href }));
      expect(feed.split(`<link>${origin}${href}</link>`)).toHaveLength(2);
      expect(feed).toContain(`<guid isPermaLink="true">${origin}${href}</guid>`);
      expect(en).not.toContain(href);
    }
    expect(en).toContain(`<link>${origin}/en/blog/sample</link>`);
    expect(JSON.stringify([posts, index, feed, en])).not.toContain("PRIVATE_");

    const item = index.items.find((row: { href: string }) => row.href === "/blog/" + slug);
    const url = artworkUrl(item.href, item.title, item.text);
    expect(url).toBe("/artwork/" + key);
    const readCover = () => artwork(new Request(origin + url), { params: Promise.resolve({ key }) });
    const cover = await readCover();
    expect(cover.headers.get("Content-Type")).toContain("image/svg+xml");
    expect(cover.headers.get("X-Illustration")).toBe("generated");
    const file = join(restored, covers, key + ".json");
    await writeFile(file, "{");
    expect((await readCover()).headers.get("X-Illustration")).toBe("preview");
    expect(await (await chinese()).text()).toBe(feed);
    await copyFile(join(snapshot, covers, key + ".json"), file);
    const recovered = await readCover();
    expect(recovered.headers.get("X-Illustration")).toBe("generated");
    expect(await recovered.text()).toBe(await cover.text());
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  }
});
