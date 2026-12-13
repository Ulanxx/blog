import { expect, test } from "vitest";
import { guides, handbook, readChapter } from "../../content/guides";
import { canAccessCourse } from "../../modules/entitlement";

const row = { title: "目录", body: "原文", position: 0 };

test("更新手册的三个章节，保留未收录文档的原文", () => {
  expect(readChapter(handbook, row).body).toContain("小林");
  expect(readChapter(handbook, { ...row, position: 1 }).body).toContain("input.txt");
  expect(readChapter(handbook, { ...row, position: 2 }).body).toContain("node run.mjs");
  expect(readChapter("other", row)).toEqual({ title: "目录", body: "原文" });
});

test("26 章保留原文并补充各自的验收练习", () => {
  const checks = new Set<string>();
  for (const [id, guide] of Object.entries(guides)) {
    guide.checks?.forEach((check, position) => {
      const { body } = readChapter(id, { ...row, position });
      expect(body).toContain(check);
      expect(body).toContain("原文");
      checks.add(check);
    });
  }
  expect(checks.size).toBe(26);
});

test("演示视频退出公开目录，手册保持开放", () => {
  expect(canAccessCourse({ status: "published", _id: "6a72e049a728ecc479721484" })).toBe(false);
  expect(canAccessCourse({ status: "published", _id: handbook })).toBe(true);
});
