import type { MetadataRoute } from "next";

import { pairedPaths, localized } from "@/modules/blog/topics";
import { getSiteConfig } from "@/config/site.config";
import { listPosts } from "@/modules/blog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteConfig();
  const base = site.url.replace(/\/$/, "");
  const posts = await listPosts();

  const staticPages: MetadataRoute.Sitemap = [
    ...pairedPaths.flatMap((path) => {
      const languages = { "zh-CN": base + path, en: base + localized(path, "en") };
      return Object.values(languages).map(url => ({ url, alternates: { languages }, priority: path === "/" ? 1 : 0.8 }));
    }),
    { url: `${base}/blog`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/daily`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/bookmarks`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/docs`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/docs/replay`, changeFrequency: "weekly", priority: 0.8 },
  ];

  const postPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: new Date(`${post.date}T00:00:00+08:00`),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticPages, ...postPages];
}
