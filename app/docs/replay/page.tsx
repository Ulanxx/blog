import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { ReplayLab } from "@/components/replay-lab";
import styles from "@/components/replay.module.css";
import { listPosts } from "@/modules/blog";
import { replayExperiment, replaySeries } from "@/modules/blog/replay";

export const dynamic = "force-dynamic";
export const metadata = { title: "Agent 回放专题", description: "从一段重复的播客片头出发，练习重建现场、模拟工具、隔离样本、判分和发布验收。" };

export default async function ReplayPage() {
  const posts = await listPosts();
  const chapters = replaySeries(posts);
  const experiment = posts.find(p => p.slug === replayExperiment);
  return <>
    <SiteHeader site={getSiteConfig()} />
    <main className={"page-shell " + styles.page}>
      <header>
        <Link href="/docs">← 实践文档</Link>
        <h1>Agent 回放<span>专题</span></h1>
        <p>同一次失败，换个版本重跑。怎样知道它真的修好了？</p>
      </header>
      <ReplayLab />
      <div className={styles.read}>
        <aside>
          <h2>从现场到验收</h2>
          <p>六篇文档沿用同一份播客交付单。实验只在浏览器内计算，不调用模型，也不会导出音频。</p>
          {experiment && <Link href={"/blog/" + experiment.slug}>配套实测 · Python 复现 ↗</Link>}
        </aside>
        <ol>{chapters.map(p => <li key={p.slug}>
          <Link href={"/blog/" + p.slug}><span>{p.slug.split("-")[1]}</span>
            <div><h3>{p.title.replace(/^Agent 回放 \d+：/, "")}</h3><p>{p.summary}</p></div><b>→</b>
          </Link>
        </li>)}</ol>
      </div>
    </main>
  </>;
}
