import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { parsePostFrontmatter, type Post } from "./frontmatter";
import { sortPostsByDateDesc } from "./sorting";

const blogRoot = path.join(process.cwd(), "content", "blog");

async function readEdition(file: string, slug: string) {
  const raw = await readFile(file, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (raw === null) return null;
  const { data, content } = matter(raw);
  const metadata = parsePostFrontmatter(data, slug);
  return metadata && !metadata.draft ? { slug, ...metadata, markdown: content } : null;
}

export async function getEnglishPost(slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  const file = slug + ".mdx";
  const translated = await readEdition(path.join(blogRoot, "en", file), slug);
  if (!translated) return null;
  // Only advertise a language switch when the counterpart is public.
  const original = await readEdition(path.join(blogRoot, file), slug);
  return original ? translated : null;
}

export async function listEnglishPosts(): Promise<Post[]> {
  const files = await readdir(path.join(blogRoot, "en")).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return [];
  });
  const posts = await Promise.all(files.filter(file => file.endsWith(".mdx")).map(file => getEnglishPost(file.slice(0, -4))));
  return sortPostsByDateDesc(posts.filter(post => post !== null));
}

export function postLanguages(slug: string, base = "") {
  return { "zh-CN": base + "/blog/" + slug, en: base + "/en/blog/" + slug };
}
