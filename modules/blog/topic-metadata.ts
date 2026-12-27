import type { Metadata } from "next";
import { localized, topicItems, type Locale } from "./topics";

export function pageMeta(lang: Locale, path: string, title: string, description: string): Metadata {
  const url = localized(path, lang);
  const feed = localized("/feed.xml", lang);
  return {
    title, description,
    alternates: {
      canonical: url,
      languages: { "zh-CN": path, en: localized(path, "en") },
      types: { "application/rss+xml": feed },
    },
    openGraph: { title, description, url, locale: lang === "en" ? "en_US" : "zh_CN", type: path.startsWith("/cases/") ? "article" : "website" },
  };
}

export function indexMeta(lang: Locale, kind: "topics" | "cases") {
  const en = lang === "en";
  return kind === "topics"
    ? pageMeta(lang, "/topics", en ? "Agent field guides" : "Agent 实践专题",
      en ? "Hands-on experiments in agent reliability, from silent failures to release decisions." : "用浏览器实验练习 Agent 外循环，涵盖抽样、回放、发布、检索、记忆与评分。")
    : pageMeta(lang, "/cases", en ? "Case studies" : "案例长读",
      en ? "Worked examples of agent failures in scheduling, publishing and fulfillment, with interactive experiments." : "从预约、播客、出库到印刷与编辑，拆解 Agent 外循环案例。");
}

export async function detailMeta(lang: Locale, kind: "topics" | "cases", params: Promise<{slug: string}>) {
  const { slug } = await params;
  const item = topicItems(lang).find(t => t.id === slug);
  if (!item) return {};
  return kind === "topics"
    ? pageMeta(lang, "/topics/" + slug, item.name, item.intro)
    : pageMeta(lang, "/cases/" + slug, item.title, item.summary);
}
