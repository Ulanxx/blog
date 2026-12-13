import { getServerEnv } from "@/config/env";
import type { SiteConfig } from "@/modules/site";

export function getSiteConfig(): SiteConfig {
  const env = getServerEnv();

  return {
    name: env.APP_NAME,
    description: "牧之是 Ulanxx 的工程写作与课程站，分享 AI 应用开发和 Agent 实践。",
    url: env.APP_URL,
    locale: "zh-CN",
    creator: {
      name: "牧之",
      supportEmail: "support@example.com",
    },
  };
}
