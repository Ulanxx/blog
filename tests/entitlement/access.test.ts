import { describe, expect, it } from "vitest";

import { accessLevels } from "@/modules/catalog";
import { canAccessCourse, publicAccessLevel } from "@/modules/entitlement";

describe("牧之课程开放策略", () => {
  it.each(accessLevels)("历史 %s 课程只按发布状态开放", (accessLevel) => {
    const course = { status: "published", accessLevel } as const;
    expect(canAccessCourse(course)).toBe(true);
    expect(canAccessCourse({ ...course, status: "draft" })).toBe(false);
    expect(canAccessCourse({ ...course, status: "archived" })).toBe(false);
  });

  it.each([...accessLevels, undefined])("后台收到 %s 时统一保存为公开", (level) => {
    expect(publicAccessLevel.parse(level)).toBe("public");
  });

  it("拒绝无效访问等级", () => {
    expect(publicAccessLevel.safeParse("invalid").success).toBe(false);
  });
});
