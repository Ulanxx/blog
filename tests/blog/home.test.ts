import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { homeSections } from "@/modules/blog/home";
import type { Post } from "@/modules/blog/frontmatter";

function post(slug: string, tags = ["Agent 外循环"], date = "2026-01-25"): Post {
  return { slug, title: "Agent 任务", summary: "相同主题", tags, date, draft: false };
}

describe("首页选稿", () => {
  it("相同主题和日期间隔均不会导致图片重复，精选只传展示字段", () => {
    const posts = [26, 21, 16, 11, 6, 1].map((day) => ({
      ...post("daily-" + day, ["AI 每日精选"], "2026-01-" + String(day).padStart(2, "0")),
      dailyItems: [], markdown: "正文",
    }));
    const { editions, stories } = homeSections([
      ...posts, ...Array.from({ length: 8 }, (_, i) => post("post-" + i)),
    ]);
    expect(editions).toHaveLength(5);
    expect(editions[0].slug).toBe("daily-26");
    expect(editions[0]).not.toHaveProperty("dailyItems");
    expect(editions[0]).not.toHaveProperty("markdown");
    expect(stories).toHaveLength(4);
    const covers = [...editions, ...stories].map((item) => item.cover);
    expect(new Set(covers).size).toBe(covers.length);
    expect(covers.every((cover) => existsSync("public" + cover))).toBe(true);
  });

  it("连载按章节顺序，练习与原创互不占位，缺稿时不重复补位", () => {
    const { series, stories, exercises, editions } = homeSections([
      post("agent-loop-02-evaluation", ["实践文档"]),
      post("post"), post("guide-2026-01-01", ["实践文档"]),
      post("agent-loop-01-observation"), post("hello", ["关于"]),
    ]);
    expect(series.map((item) => item.slug)).toEqual(["agent-loop-01-observation", "agent-loop-02-evaluation"]);
    expect(stories.map((item) => item.slug)).toEqual(["post"]);
    expect(exercises.map((item) => item.slug)).toEqual(["guide-2026-01-01"]);
    expect(editions).toEqual([]);
  });
});
