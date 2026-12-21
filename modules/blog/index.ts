import { editorial } from "./editorial";
import { serverDailies } from "./server-daily";
import { sourcesFromMarkdown } from "./bookmarks";
import { promises as fs } from "node:fs";
import path from "node:path";

import matter from "gray-matter";

import {
  parsePostFrontmatter,
  type Post,
} from "./frontmatter";
import { filterPublishedPosts, sortPostsByDateDesc } from "./sorting";

export const BLOG_CONTENT_DIR = path.join(process.cwd(), "content", "blog");

/**
 * 读取 content/blog 下所有 .mdx 文件的 frontmatter，返回按日期倒序、
 * 已过滤草稿的文章列表。只读元数据，不编译正文。
 * 这一层负责文件系统 IO；校验和排序逻辑在纯函数里。
 */
export async function listPosts(): Promise<Post[]> {
  let fileNames: string[];
  try {
    fileNames = await fs.readdir(BLOG_CONTENT_DIR);
  } catch {
    fileNames = [];
  }

  const { articles, changes, revise } = await editorial();
  const posts = await Promise.all(
    fileNames
      .filter((name) => name.endsWith(".mdx"))
      .map(async (fileName) => {
        const slug = fileName.replace(/\.mdx$/, "");
        const raw = await fs.readFile(
          path.join(BLOG_CONTENT_DIR, fileName),
          "utf8",
        );
        const { data, content } = matter(raw);
        const frontmatter = parsePostFrontmatter(data, slug);
        if (!frontmatter) return null;
        const post: Post = { slug, ...frontmatter };
        if (!isDailyPost(post) && changes.has("post:" + slug)) {
          const updated = revise("post:" + slug, content);
          if (updated !== content) post.markdown = updated;
        }
        return post;
      }),
  );

  const valid = posts.filter((post): post is Post => post !== null);
  for (const post of articles) {
    if (!fileNames.includes(post.slug + ".mdx")) {
      post.markdown = revise("post:" + post.slug, post.markdown!);
      valid.push(post);
    }
  }
  const live = await serverDailies(new Set(fileNames.map((name) => name.replace(/\.mdx$/, ""))));
  return sortPostsByDateDesc(filterPublishedPosts([...valid, ...live]));
}

export function isOriginal(post: Post): boolean {
  return !isDailyPost(post) && !post.tags.some((tag) => ["关于", "入门文档"].includes(tag));
}

export function isDailyPost(post: Post): boolean {
  return post.tags.includes("AI 每日精选");
}

/** 取最新 N 篇，用于首页「最新文章」区块。 */
export async function listRecentPosts(count: number): Promise<Post[]> {
  const posts = await listPosts();
  return posts.slice(0, count);
}

export async function dailySources(post: Post) {
  if (!isDailyPost(post)) return [];
  if (post.dailyItems) return post.dailyItems.map(({ title, href, category, date }) => ({ title, href, category, date }));
  const source = await fs.readFile(path.join(BLOG_CONTENT_DIR, post.slug + ".mdx"), "utf8");
  return sourcesFromMarkdown(matter(source).content);
}

export function titleOf(post: Pick<Post, "title">) {
  return post.title.replace(/^AI 每日精选\s*\d*\s*[·|｜：:]\s*/, "");
}
