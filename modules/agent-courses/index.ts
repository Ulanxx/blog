import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const safeRelative = z.string().min(1).refine((value) => !value.startsWith("/") && !value.includes("\\") && !value.split("/").some((part) => part === ".." || part === "." || !part));
const https = z.string().url().refine((value) => new URL(value).protocol === "https:");
const manifestSchema = z.object({
  id, title: z.string().min(1), description: z.string().min(1), sourceUrl: https,
  revision: z.string().regex(/^[a-f0-9]{40}$/), license: z.string().min(1), licenseUrl: https, courseUrl: https.optional(), translationNotice: z.string().min(1).optional(),
  chapters: z.array(z.object({ id, title: z.string().min(1), file: safeRelative.refine((f) => /\.mdx?$/i.test(f)), onlineUrl: https.optional() })).min(1),
}).superRefine((course, ctx) => {
  if (new Set(course.chapters.map((c) => c.id)).size !== course.chapters.length || new Set(course.chapters.map((c) => c.file)).size !== course.chapters.length) {
    ctx.addIssue({ code: "custom", message: "课程章节 id 和文件路径必须唯一" });
  }
});
export type CourseManifest = z.infer<typeof manifestSchema>;
const ROOT = path.join(process.cwd(), "content", "agent-courses");

// 解析真实路径后再次校验，避免符号链接穿出课程目录。
async function readCourseFile(courseId: string, relative: string): Promise<Buffer | null> {
  if (!id.safeParse(courseId).success || !safeRelative.safeParse(relative).success) return null;
  try {
    const root = await fs.realpath(ROOT);
    const courseDir = await fs.realpath(path.join(root, courseId));
    if (!courseDir.startsWith(root + path.sep)) return null;
    const target = await fs.realpath(path.join(courseDir, relative));
    if (!target.startsWith(courseDir + path.sep)) return null;
    const stat = await fs.stat(target);
    if (!stat.isFile() || stat.size > 12 * 1024 * 1024) return null;
    return await fs.readFile(target);
  } catch { return null; }
}

export async function getCourse(courseId: string): Promise<CourseManifest | null> {
  const raw = await readCourseFile(courseId, "manifest.json");
  if (!raw) return null;
  try {
    const parsed = manifestSchema.safeParse(JSON.parse(raw.toString("utf8")));
    return parsed.success && parsed.data.id === courseId ? parsed.data : null;
  } catch { return null; }
}
export async function listCourses(): Promise<CourseManifest[]> {
  try {
    const names = await fs.readdir(ROOT);
    const courses = await Promise.all(names.filter((name) => id.safeParse(name).success).map(getCourse));
    return courses.filter((course): course is CourseManifest => course !== null);
  } catch { return []; }
}
export async function chapterText(course: CourseManifest, chapterId: string): Promise<string | null> {
  const chapter = course.chapters.find((item) => item.id === chapterId);
  if (!chapter) return null;
  const content = await readCourseFile(course.id, chapter.file);
  return content?.toString("utf8") ?? null;
}
export async function courseAsset(course: CourseManifest, assetPath: string): Promise<Buffer | null> {
  return readCourseFile(course.id, assetPath);
}

// 上游相对链接指向已导入章节时留在站内；其他文件保留为固定版本的上游链接。
export function resolveCourseUrl(course: CourseManifest, chapterFile: string, value: string, image = false): string {
  if (!value || value.startsWith("#") || /^(https?:|mailto:)/i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith("//")) return "";
  const split = value.search(/[?#]/);
  const pathname = split < 0 ? value : value.slice(0, split);
  const tail = split < 0 ? "" : value.slice(split);
  let decoded: string;
  try { decoded = decodeURIComponent(pathname); } catch { return ""; }
  const target = path.posix.normalize(path.posix.join(pathname.startsWith("/") ? "" : path.posix.dirname(chapterFile), decoded.replace(/^\/+/, "")));
  if (!safeRelative.safeParse(target).success) return "";
  const chapter = course.chapters.find((item) => item.file === target);
  if (chapter && !image) return `/docs/agent-courses/${course.id}/${chapter.id}${tail}`;
  const encoded = target.split("/").map(encodeURIComponent).join("/");
  if (image && /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(target)) return `/docs/agent-courses/${course.id}/asset/${encoded}${tail}`;
  return `${course.sourceUrl.replace(/\/$/, "")}/blob/${course.revision}/${encoded}${tail}`;
}
