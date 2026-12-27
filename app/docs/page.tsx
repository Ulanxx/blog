import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Icon } from "@/components/icon";
import { library } from "@/app/lib/library";
import { getSiteConfig } from "@/config/site.config";
import { listPosts } from "@/modules/blog";
import { artworkUrl, postArtwork } from "@/modules/blog/artwork";
import { practiceSeries } from "@/modules/blog/home";
import { replaySeries } from "@/modules/blog/replay";
import type { Post } from "@/modules/blog/frontmatter";
import styles from "@/components/library.module.css";
import { learningPaths } from "@/app/docs/agent-courses/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "实践文档" };

function guide(post: Post) {
  return {
    href: "/blog/" + post.slug,
    title: post.title.replace(/^Agent (外循环实践|回放)\s*\d+\s*[：:]\s*/, ""),
    summary: post.summary, cover: postArtwork(post),
  };
}

export default async function DocsPage() {
  const [posts, courses] = await Promise.all([listPosts(), library().catch(() => null)]);
  const series = practiceSeries(posts);
  const replay = replaySeries(posts);
  const projects = ["code-first-diff", "agent-resume"];
  const practice = ["outer-loop-first-replay", "outer-loop-release-gate", "outer-loop-replay-isolation", "outer-loop-evidence"];
  function ordered(slugs: string[]) {
    return slugs.flatMap((slug) => posts.filter((post) => post.slug === slug)).map(guide);
  }
  const additions = posts.filter((p) => p.tags.includes("实践文档")
    && !series.includes(p) && !replay.includes(p) && !practice.includes(p.slug) && !projects.includes(p.slug));
  const groups = [
    { id: "agent-courses", title: "Agent 学习路线与课程", description: "选择一条主线，再按需补基础、手写 Agent 和工程实践。", items: learningPaths.map((path) => {
      const href = "/docs/agent-courses#" + path.id;
      return { href, title: path.title, summary: path.summary, cover: artworkUrl(href, path.title, path.summary) };
    }) },
    { id: "replay", title: "Agent 回放专题", description: "用一段重复的播客片头，练习从失败现场重建一套可验收的测试。", items: replay.map(guide) },
    { id: "practice", title: "Agent 外循环实践", description: "用一组虚构的退款案例，跟踪一次任务从发现问题到上线观察的全过程。", items: series.map(guide) },
    { id: "exercises", title: "外循环动手练习", description: "从一条失败记录开始，动手写回归测试、比较版本并制定发布条件。", items: [...ordered(practice), ...additions.map(guide)] },
    ...(courses ?? []).map((group) => ({
      id: "series-" + group.id, title: group.title, description: group.description,
      items: group.courses.map((c) => ({
        ...c, cover: artworkUrl(c.href, c.title, group.title + " " + c.summary),
      })),
    })),
    { id: "projects", title: "项目指南", description: "跟着真实工具练习代码验收和中断恢复。", items: ordered(projects) },
  ].filter((group) => group.items.length);
  return (
    <>
      <SiteHeader site={getSiteConfig()} />
      <main className="page-shell">
        <header className={styles.intro}>
          <div><h1>实践文档</h1><p>按专题阅读，或直接从手头的问题开始。</p></div>
          <Link href="/blog"><Icon name="paper" size={17} />浏览博客</Link>
        </header>
        <div className={styles.docs}>
          <nav aria-label="专题目录">
            <h2>专题目录</h2>
            <Link href="/topics">双语实验专题 ↗</Link>
            {groups.map((group) => (
              <a key={group.id} href={group.id === "replay" ? "/docs/replay" : "#" + group.id}>{group.title}<small>{group.items.length}</small></a>
            ))}
          </nav>
          <div>
            {!courses && <p className="blank">部分专栏暂时无法加载，可先阅读下方文档。</p>}
            {groups.map((group) => (
              <section id={group.id} key={group.id} className={styles.group}>
                <h2>{group.id === "replay" ? <Link href="/docs/replay">{group.title} →</Link> : group.title}</h2>
                <p>{group.description}</p>
                {group.id === "replay" && <Link href="/docs/replay#lab" className="return mt-3">打开交互实验 · 36 条请求为什么只对了 24 条？ →</Link>}
                <div className={styles.docsGrid}>
                  {group.items.map((item, i) => (
                    <Link href={item.href} key={item.href} className={styles.document}>
                      <div className={styles.frame}>
                        <Image src={item.cover} alt="" width={800} height={480} unoptimized />
                      </div>
                      <div>
                        <h3>{(group.id === "practice" || group.id === "replay") && <small>{String(i + 1).padStart(2, "0")}</small>}{item.title}</h3>
                        <p>{item.summary}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
