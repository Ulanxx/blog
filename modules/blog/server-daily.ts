import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { Post } from "./frontmatter";

const text = (max: number) => z.string().trim().min(1).max(max).regex(/^[^<>\r\n]+$/u);
const source = z.object({
  href: z.url({ protocol: /^https$/ }).refine((value) => {
    const url = new URL(value);
    return !url.username && !url.password && !url.port;
  }),
  title: text(200),
  date: z.iso.date(),
  category: text(32),
  heading: text(150),
  body: text(600),
  advice: text(450),
}).strict();

export type DailyItem = z.infer<typeof source>;

const edition = z.object({
  date: z.iso.date(),
  title: text(150),
  summary: text(400),
  items: z.array(source).min(3).max(5),
}).strict().refine(({ date, items }) =>
  items.every((item) => item.date <= date) &&
  new Set(items.map((item) => item.href)).size === items.length
);

// 生产目录独立于只读发布包。仅解析数据，不加载生成的代码或 MDX。
export async function serverDailies(
  reserved: Set<string>,
  directory = process.env.BLOG_DAILY_DIR ?? "/var/lib/blog-daily",
  today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(new Date()),
): Promise<Post[]> {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.error("[daily] 无法读取精选目录");
    return [];
  }
  const posts: Post[] = [];
  await Promise.all(entries.map(async (entry) => {
    const match = /^ai-daily-(\d{4}-\d\d-\d\d)\.json$/.exec(entry.name);
    if (!entry.isFile() || !match || match[1] > today) return;
    const slug = entry.name.slice(0, -5);
    if (reserved.has(slug)) return;
    try {
      const raw = await readFile(path.join(directory, entry.name), "utf8");
      const { items, ...meta } = edition.parse(JSON.parse(raw));
      if (meta.date !== match[1]) throw Error("date mismatch");
      posts.push({ ...meta, slug, tags: ["AI 每日精选"], draft: false, dailyItems: items });
    } catch {
      console.error("[daily] 无效的精选文件", entry.name);
    }
  }));
  return posts;
}
