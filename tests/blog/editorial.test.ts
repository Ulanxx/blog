import { mkdtemp, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { expect, test, vi } from "vitest";
import { editorial } from "../../modules/blog/editorial";
import { isOriginal, listPosts } from "../../modules/blog";

test("原创与文档修订按日期合并，原文发生变化时不误改", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "editorial-"));
  const target = "chapter:" + "a".repeat(24);
  const save = (date: string, kind: string, data: object) =>
    writeFile(path.join(directory, date + "-" + kind + ".json"), JSON.stringify({ date, kind, ...data }));
  try {
    vi.stubEnv("BLOG_EDITORIAL_DIR", directory);
    await save("2025-01-03", "original", { title: "测试", summary: "简介", body: "原始文章" + "甲".repeat(320) });
    await save("2025-01-08", "docs", { changes: [{ target, before: "原句", after: "新版" }] });
    await save("2025-02-01", "review", { changes: [
      { target, before: "新版", after: "最新" },
      { target: "post:engineering-2025-01-03", before: "原始文章", after: "更新文章" },
    ] });
    const article = (await listPosts()).find((p) => p.slug === "engineering-2025-01-03")!;
    expect(isOriginal(article)).toBe(true);
    expect(article.markdown).toMatch(/^更新文章/);
    const { revise } = await editorial();
    expect(revise(target, "A 原句")).toBe("A 最新");
    expect(revise(target, "原句 原句")).toBe("原句 原句");
    expect(revise(target, "已经修改")).toBe("已经修改");
    expect((await editorial(directory, "2025-01-09")).revise(target, "原句")).toBe("新版");
    expect((await editorial(directory, "2025-01-01")).articles).toEqual([]);
  } finally {
    vi.unstubAllEnvs();
    await rm(directory, { recursive: true, force: true });
  }
});

test("文档新增按日期发布，旧格式和未来稿件不受影响", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "editorial-doc-"));
  try {
    const save = (date: string, data: object) => writeFile(path.join(directory, date + "-docs.json"), JSON.stringify({ date, kind: "docs", changes: [], ...data }));
    await save("2025-01-08", { additions: [{ title: "回放验收", summary: "测试说明", body: "练习内容".repeat(80) }] });
    await save("2025-01-09", { changes: [{ target: "post:guide-2025-01-08", before: "练习内容", after: "修订内容" }] });
    await save("2025-01-15", { additions: [{ title: "未来稿", summary: "说明", body: "内容".repeat(200) }] });
    const state = await editorial(directory, "2025-01-10");
    expect(state.articles).toHaveLength(1);
    expect(state.articles[0]).toMatchObject({ slug: "guide-2025-01-08", title: "回放验收", tags: ["实践文档"] });
    expect(state.revise("post:guide-2025-01-08", "练习内容")).toBe("修订内容");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
