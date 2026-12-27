import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";
import { listPosts } from "@/modules/blog";
import { alternatePath, audit, gate, localized, pairedPaths, related, searchTopics, topicItems } from "@/modules/blog/topics";

it("专题、案例及首页的语言切换来回保持同一路径", () => {
  for (const path of pairedPaths) {
    expect(alternatePath(path)).toBe(localized(path, "en"));
    expect(alternatePath(alternatePath(path))).toBe(path);
  }
  expect(alternatePath("/blog/agent-resume")).toBe("/en");
  expect(alternatePath("/login")).toBe("/en");
});

it("两种语言都有完整案例、独立搜索条目和不重复的小节，中文延伸阅读指向已公开文章", async () => {
  const posts = (await listPosts()).map(p => p.slug);
  for (const lang of ["zh", "en"] as const) {
    const index = searchTopics(lang);
    expect(new Set(index.map(t => t.href)).size).toBe(index.length);
    for (const item of topicItems(lang)) {
      const body = await readFile("content/cases/" + item.id + "." + lang + ".md", "utf8");
      const headings = body.match(/^## .+$/gm)!;
      expect(headings.length).toBeGreaterThanOrEqual(3);
      expect(new Set(headings).size).toBe(headings.length);
      expect(index.map(t => t.href)).toEqual(expect.arrayContaining([item.article, item.href]));
      if (lang === "en") expect(body).not.toMatch(/[\u4e00-\u9fff]/);
      expect(posts).toEqual(expect.arrayContaining(related[item.id]));
    }
  }
});

it("抽样保留实查数，重复出库优先拦截，缺少回执时不得试跑", () => {
  expect(audit(0)).toEqual({ projected: 0, total: 12, observed: 12 });
  expect(audit(3)).toEqual({ projected: 60, total: 72, observed: 15 });
  expect(audit(49)).toEqual({ projected: 980, total: 992, observed: 61 });
  expect(gate(true, true).decision).toBe("stop");
  expect(gate(true, false).decision).toBe("stop");
  expect(gate(false, true).decision).toBe("hold");
  expect(gate(false, false)).toMatchObject({ before: 82, after: 86, decision: "pilot" });
});
