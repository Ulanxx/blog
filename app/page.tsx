import { TopicShelf } from "@/components/topic-pages";
import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { library } from "@/app/lib/library";
import { HomeDigest } from "@/components/home-digest";
import { Icon } from "@/components/icon";
import { getSiteConfig } from "@/config/site.config";
import { listPosts, titleOf } from "@/modules/blog";
import { homeSections } from "@/modules/blog/home";
import styles from "@/components/home.module.css";

export const metadata = { alternates: { canonical: "/", languages: { "zh-CN": "/", en: "/en" } } };

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [posts, groups] = await Promise.all([listPosts(), library().catch(() => [])]);
  const { editions, stories, series, exercises } = homeSections(posts);
  const day = Math.floor((Date.now() + 8 * 3600000) / 86400000);
  const guides = [
    { label: "Agent 回放专题", title: "换个分组还能拿满分吗？动手回放 36 条请求", href: "/docs/replay" },
    ...exercises.map((post) => ({
      label: post.tags[0], title: post.title, href: "/blog/" + post.slug,
    })),
    ...Array.from({ length: Math.min(3, groups.length) }, (_, i) => {
      const group = groups[(day + i) % groups.length];
      const course = group.courses[day % group.courses.length];
      return { label: group.title, title: course.title, href: course.href };
    }),
  ];
  return (
    <>
      <SiteHeader site={getSiteConfig()} />
      <main className="page-shell">
        <HomeDigest key={editions[0]?.slug} editions={editions.map((p) => ({ ...p, title: titleOf(p) }))} />
        <TopicShelf lang="zh" />
        <div className={styles.columns}>
          {stories.length > 0 && <section>
            <div className={styles.heading}>
              <h2>最新文章</h2>
              <Link href="/blog">全部文章 <Icon name="arrow" size={16} /></Link>
            </div>
            {stories.map((post) => (
              <Link key={post.slug} className={styles.story} href={"/blog/" + post.slug}>
                <Image src={post.cover} alt="" width={480} height={336} unoptimized />
                <div>
                  <div className={styles.meta}>
                    <b>{post.tags[0] ?? "博客"}</b>
                    <time dateTime={post.date}>{post.date}</time>
                  </div>
                  <h3>{post.title}</h3>
                  <p>{post.summary}</p>
                </div>
              </Link>
            ))}
          </section>}
          {series.length > 0 && <section className={styles.series}>
            <div className={styles.banner}>
              <svg viewBox="0 0 200 150" aria-hidden="true">
                {Array.from({ length: 32 }, (_, i) =>
                  <ellipse key={i} cx="100" cy="74" rx="84" ry="36"
                    transform={`rotate(${i * 4 - 90} 100 74)`} />)}
              </svg>
              <span>专题连载 · 共 {series.length} 篇</span>
              <h2>Agent 外循环实践</h2>
            </div>
            <ol>
              {series.map((post) => (
                <li key={post.slug}>
                  <Link href={"/blog/" + post.slug}>
                    <span>{post.slug.split("-")[2]}</span>
                    {post.title.replace(/^Agent 外循环实践\s*\d+\s*[：:]\s*/, "")}
                    <Icon name="arrow" size={16} />
                  </Link>
                </li>
              ))}
            </ol>
          </section>}
        </div>
        {guides.length > 0 && <section className={styles.guides}>
          <div className={styles.heading}>
            <h2>实践文档</h2>
            <Link href="/docs">全部文档 <Icon name="arrow" size={16} /></Link>
          </div>
          {guides.map((guide) => (
            <Link key={guide.href} className={styles.exercise} href={guide.href}>
              <b>{guide.label}</b>
              <h3>{guide.title}</h3>
              <Icon name="arrow" />
            </Link>
          ))}
        </section>}
      </main>
    </>
  );
}
