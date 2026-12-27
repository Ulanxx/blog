import type { MetadataRoute } from "next";

import { pairedPaths, localized } from "@/modules/blog/topics";
import { getSiteConfig } from "@/config/site.config";
import { listEnglishPosts, postLanguages } from "@/modules/blog/translations";
import { listPosts } from "@/modules/blog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteConfig();
  const base = site.url.replace(/\/$/, "");
  const [posts, translations] = await Promise.all([listPosts(), listEnglishPosts()]);
  const translatedSlugs = new Set(translations.map(post => post.slug));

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

  const postPages = posts.flatMap<MetadataRoute.Sitemap[number]>((post) => {
    const languages = postLanguages(post.slug, base);
    const lastModified = new Date(`${post.date}T00:00:00+08:00`);
    return translatedSlugs.has(post.slug)
      ? Object.values(languages).map(url => ({ url, lastModified, alternates: { languages }, priority: 0.7 }))
      : [{ url: languages["zh-CN"], lastModified, changeFrequency: "monthly" as const, priority: 0.7 }];
  });

  return [...staticPages, ...postPages];
}
