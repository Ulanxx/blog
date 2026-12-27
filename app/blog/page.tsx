import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Icon } from "@/components/icon";
import { getSiteConfig } from "@/config/site.config";
import { isDailyPost, isOriginal, listPosts } from "@/modules/blog";
import { postArtwork } from "@/modules/blog/artwork";
import type { Post } from "@/modules/blog/frontmatter";
import styles from "@/components/library.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "博客" };

function topic(post: Post) {
  if (!isOriginal(post)) return "start";
  if (post.tags.includes("实践文档")) return "practice";
  if (post.tags.some((tag) => tag.includes("外循环"))) return "loop";
  return "engineering";
}

const topics = [
  ["all", "全部"], ["engineering", "工程文章"], ["loop", "外循环深读"],
  ["practice", "实践文档"], ["start", "入门与关于"],
];

export default async function BlogIndexPage({ searchParams }: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const posts = (await listPosts()).filter((post) => !isDailyPost(post));
  const requested = (await searchParams).topic;
  const filters = topics.map(([id, label]) => ({
    id, label, entries: id === "all" ? posts : posts.filter((p) => topic(p) === id),
  })).filter((group) => group.entries.length);
  const active = filters.find((group) => group.id === requested) ?? filters[0];
  return (
    <>
      <SiteHeader site={getSiteConfig()} />
      <main className="page-shell">
        <header className={styles.intro}>
          <div><h1>博客</h1><p>记录 AI 应用开发、编程工具和 Agent 实践中的问题与解法。</p></div>
          <a href="/feed.xml"><Icon name="rss" size={16} />订阅 RSS</a>
        </header>
        <nav className={styles.filters} aria-label="文章分类">
          {filters.map(({ id, label, entries }) => (
            <Link key={id} href={id === "all" ? "/blog" : "/blog?topic=" + id}
              aria-current={id === active.id ? "page" : undefined}>
              {label}<small>{entries.length}</small>
            </Link>
          ))}
          <Link href="/cases">双语案例长读 ↗</Link>
          <Link href="/docs/replay">Agent 回放专题 ↗</Link>
        </nav>
        {!active && <p className="blank">暂无文章</p>}
        <div className={styles.articles}>
          {active?.entries.map((post, i) => (
            <Link key={post.slug} className={styles.article} href={"/blog/" + post.slug}>
              <div className={styles.frame}>
                <Image src={postArtwork(post)} alt="" width={800} height={480} unoptimized priority={i < 3} />
              </div>
              <div>
                <div className="byline"><b>{post.title.match(/^Agent 外循环实践\s*\d+/)?.[0] ?? post.tags[0] ?? "博客"}</b><time dateTime={post.date}>{post.date}</time></div>
                <h2>{post.title.replace(/^Agent 外循环实践\s*\d+\s*[：:]\s*/, "")}</h2>
                <p>{post.summary}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
