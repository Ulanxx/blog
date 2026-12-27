import { describe, expect, it } from "vitest";
import { resolveCourseUrl, type CourseManifest } from "@/modules/agent-courses";

const course: CourseManifest = {
  id: "test-course", title: "Course", description: "Example", sourceUrl: "https://github.com/example/course",
  revision: "1234567890123456789012345678901234567890", license: "MIT", licenseUrl: "https://github.com/example/course/blob/main/LICENSE",
  chapters: [{ id: "first", title: "First", file: "unit/first.md" }, { id: "second", title: "Second", file: "unit/second.mdx" }],
};

describe("course links", () => {
  it("routes imported chapters to the reader and preserves anchors", () => {
    expect(resolveCourseUrl(course, "unit/first.md", "./second.mdx#practice")).toBe("/docs/agent-courses/test-course/second#practice");
  });
  it("routes local images to the restricted asset route", () => {
    expect(resolveCourseUrl(course, "unit/first.md", "../images/a%20b.png", true)).toBe("/docs/agent-courses/test-course/asset/images/a%20b.png");
    expect(resolveCourseUrl(course, "unit/first.md", "/images/a.png", true)).toBe("/docs/agent-courses/test-course/asset/images/a.png");
  });
  it("keeps other resources on the pinned upstream revision", () => {
    expect(resolveCourseUrl(course, "unit/first.md", "../examples/a.py?raw=1#L3")).toBe("https://github.com/example/course/blob/1234567890123456789012345678901234567890/examples/a.py?raw=1#L3");
  });
  it("rejects traversal and unsafe protocols", () => {
    expect(resolveCourseUrl(course, "unit/first.md", "../../../secret.png", true)).toBe("");
    expect(resolveCourseUrl(course, "unit/first.md", "%2e%2e/%2e%2e/secret.png", true)).toBe("");
    expect(resolveCourseUrl(course, "unit/first.md", "javascript:alert(1)")).toBe("");
    expect(resolveCourseUrl(course, "unit/first.md", "//evil.example/x")).toBe("");
  });
});
