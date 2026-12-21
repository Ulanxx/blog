import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { Post } from "./frontmatter";

const line = (limit: number) => z.string().min(1).max(limit).regex(/^[^<>\r\n]+$/u);
const article = z.object({
  date: z.iso.date(), kind: z.literal("original"), title: line(150),
  summary: line(400), body: z.string().min(300).max(30000),
}).strict();
const revision = z.object({
  date: z.iso.date(), kind: z.enum(["docs", "review"]),
  additions: z.array(z.object({ title: line(150), summary: line(400), body: z.string().min(300).max(30000) }).strict()).max(1).optional(),
  changes: z.array(z.object({
    target: z.string().regex(/^(?:chapter:[a-f0-9]{24}|post:[a-z0-9-]+)$/),
    before: z.string().min(1).max(6000),
    after: z.string().min(1).max(6000),
  }).strict()).max(100),
}).strict().refine((row) => (row.kind === "docs" || !row.additions?.length) && (row.kind === "review" || row.changes.every((c) => c.target.startsWith("chapter:") || /^post:guide-\d{4}-\d\d-\d\d$/.test(c.target))));
const record = z.union([article, revision]);
type Change = z.infer<typeof revision>["changes"][number];

export async function editorial(
  dir = process.env.BLOG_EDITORIAL_DIR ?? "/var/lib/blog-editorial/live",
  today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(new Date()),
) {
  const articles: Post[] = [];
  const changes = new Map<string, Change[]>();
  const entries = await readdir(dir, { withFileTypes: true }).catch((error) => {
    if (error.code !== "ENOENT") console.error("[editorial] 无法读取内容目录");
    return [];
  });
  const records = await Promise.all(entries.filter((e) => e.isFile()).map((e) => e.name).sort().map(async (name) => {
    if (!/^\d{4}-\d\d-\d\d-(original|docs|review)\.json$/.test(name) || name.slice(0, 10) > today) return;
    try {
      const row = record.parse(JSON.parse(await readFile(path.join(dir, name), "utf8")));
      if (name !== row.date + "-" + row.kind + ".json") throw Error("name mismatch");
      return row;
    } catch {
      console.error("[editorial] 无效记录", name);
    }
  }));
  for (const row of records) {
    if (!row) continue;
    if (row.kind === "original") {
      articles.push({ title: row.title, summary: row.summary, date: row.date, tags: ["工程实践"],
        slug: "engineering-" + row.date, draft: false, markdown: row.body });
    } else {
      if (row.kind === "docs" && row.additions?.[0]) {
        const item = row.additions[0];
        articles.push({ title: item.title, summary: item.summary, date: row.date,
          tags: ["实践文档"], slug: "guide-" + row.date, draft: false, markdown: item.body });
      }
      for (const change of row.changes) {
        const group = changes.get(change.target) ?? [];
        group.push(change);
        changes.set(change.target, group);
      }
    }
  }
  function revise(target: string, body: string) {
    for (const { before, after } of changes.get(target) ?? []) {
      const pos = body.indexOf(before);
      if (pos >= 0 && pos === body.lastIndexOf(before)) {
        body = body.slice(0, pos) + after + body.slice(pos + before.length);
      }
    }
    return body;
  }
  return { articles, changes, revise };
}
