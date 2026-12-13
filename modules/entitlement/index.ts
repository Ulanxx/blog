import { z } from "zod";

import { accessLevels, type PublishStatus } from "@/modules/catalog";

export const entitlementTypes = [
  "membership",
  "course",
  "series",
] as const;
export type EntitlementType = (typeof entitlementTypes)[number];

// 历史等级仍可由旧客户端提交，新内容统一公开。
export const publicAccessLevel = z.enum(accessLevels)
  .default("public")
  .transform(() => "public" as const);

// 已发布的历史课程不受 accessLevel 和 isPreview 限制。
export const publicCourseFilter = { status: "published" } as const;

export function canAccessCourse(course: { status: PublishStatus }): boolean {
  return course.status === publicCourseFilter.status;
}
