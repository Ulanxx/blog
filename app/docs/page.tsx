import { SiteHeader } from "@/components/site-header";
import { Guides } from "@/components/guides";
import { getSiteConfig } from "@/config/site.config";

export const dynamic = "force-dynamic";
export const metadata = { title: "文档" };

export default function DocsPage() {
  return (
    <>
      <SiteHeader site={getSiteConfig()} />
      <main className="page-shell">
        <div className="index-heading">
          <span className="kicker">Documentation</span>
          <h1>实践文档</h1>
          <p>从第一行代码到完整的 Agent 系统。自由阅读、观看视频或下载资料，登录后可同步学习进度。</p>
        </div>
        <Guides />
      </main>
    </>
  );
}
