import Link from "next/link";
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
          <p>第一次动手，从 AI 实操手册开始。已有 TypeScript 基础，可以直接进入 Agent 工程。所有章节免费开放。</p>
        </div>
        <Guides />
        <section className="shelf">
          <div className="section-heading"><h2>项目指南</h2></div>
          <Link className="guide" href="/blog/code-first-diff"><span>01</span><div><h3>ZMZAI Code</h3><p>从阅读项目到验收第一次修改</p></div><span>→</span></Link>
          <Link className="guide" href="/blog/agent-resume"><span>02</span><div><h3>WorkOS</h3><p>恢复中断的任务，核对已完成的操作</p></div><span>→</span></Link>
        </section>
      </main>
    </>
  );
}
