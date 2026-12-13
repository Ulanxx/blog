import { getServerEnv } from "@/config/env";
import type { SiteConfig } from "@/modules/site";

export function getSiteConfig(): SiteConfig {
  const env = getServerEnv();

  return {
    name: "ZMZAI Blog",
    description: "Ulanxx 的 AI 博客与文档站。每日精选 AI 原文，分享模型应用、编程工具与 Agent 工程实践。",
    url: env.APP_URL,
    locale: "zh-CN",
    creator: {
      name: "Ulanxx",
      supportEmail: "support@example.com",
    },
  };
}
