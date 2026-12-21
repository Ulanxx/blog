import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Guides } from "@/components/guides";
import { getSiteConfig } from "@/config/site.config";
import { listPosts } from "@/modules/blog";

export const dynamic = "force-dynamic";
export const metadata = { title: "文档" };

export default async function DocsPage() {
  const added = (await listPosts()).filter((post) => post.tags.includes("实践文档") && post.slug.startsWith("guide-"));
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
          <div className="section-heading"><h2>外循环动手练习</h2></div>
          <Link className="guide" href="/blog/outer-loop-first-replay"><span>01</span><div><h3>从一次失败建立回归测试</h3><p>用可重置的预约案例练习记录、回放与版本比较</p></div><span>→</span></Link>
          <Link className="guide" href="/blog/outer-loop-release-gate"><span>02</span><div><h3>为 Agent 候选版本制定发布条件</h3><p>逐题比较改进和退化，明确上线观察与回退条件</p></div><span>→</span></Link>
          <Link className="guide" href="/blog/outer-loop-replay-isolation"><span>03</span><div><h3>让回放测试互不干扰</h3><p>隔离测试状态，验证超时恢复与重复执行</p></div><span>→</span></Link>
          <Link className="guide" href="/blog/outer-loop-evidence"><span>04</span><div><h3>判断证据不足的 Agent 任务</h3><p>将完成条件、执行轨迹和最终状态分开核对</p></div><span>→</span></Link>
          {added.map((post) => <Link className="guide" href={"/blog/" + post.slug} key={post.slug}><span>↗</span><div><h3>{post.title}</h3><p>{post.summary}</p></div><span>→</span></Link>)}
        </section>
        <section className="shelf">
          <div className="section-heading"><h2>项目指南</h2></div>
          <Link className="guide" href="/blog/code-first-diff"><span>01</span><div><h3>ZMZAI Code</h3><p>从阅读项目到验收第一次修改</p></div><span>→</span></Link>
          <Link className="guide" href="/blog/agent-resume"><span>02</span><div><h3>WorkOS</h3><p>恢复中断的任务，核对已完成的操作</p></div><span>→</span></Link>
        </section>
      </main>
    </>
  );
}
