import { getSiteConfig } from "@/config/site.config";
import { localized, type Locale } from "./topics";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

type Entry = { title: string; summary: string; href: string; date: string };

export function rss(lang: Locale, posts: Entry[]) {
  const site = getSiteConfig();
  const en = lang === "en";
  const base = site.url.replace(/\/$/, "");

  const items = posts
    .map(
      (post) => `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${base}${escapeXml(post.href)}</link>
      <guid isPermaLink="true">${base}${escapeXml(post.href)}</guid>
      <description>${escapeXml(post.summary)}</description>
      <pubDate>${new Date(`${post.date}T00:00:00+08:00`).toUTCString()}</pubDate>
    </item>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(site.name)}</title>
    <link>${base}${en ? "/en" : "/blog"}</link>
    <description>${escapeXml(en ? "AI engineering field notes and case studies." : site.description)}</description>
    <language>${en ? "en" : "zh-CN"}</language>
    <atom:link href="${base}${localized("/feed.xml", lang)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
