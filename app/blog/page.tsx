import Link from "next/link";
import { PostList } from "@/components/post-list";
import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { isDailyPost, isOriginal, listPosts } from "@/modules/blog";

export const dynamic = "force-dynamic";
export const metadata = { title: "博客" };

export default async function BlogIndexPage() {
  const posts = (await listPosts()).filter((post) => !isDailyPost(post));
  return (
    <>
      <SiteHeader site={getSiteConfig()} />
      <main className="page-shell">
        <div className="index-heading">
          <span className="kicker">Articles</span>
          <h1>博客</h1>
          <p>记录 AI 应用开发、编程工具和 Agent 实践中的问题与解法。</p>
        </div>
        <PostList posts={posts.filter(isOriginal)} />
        <section className="shelf">
          <div className="section-heading"><h2>入门与关于</h2></div>
          {posts.filter((p) => !isOriginal(p)).map((p) => (
            <Link className="guide" href={"/blog/" + p.slug} key={p.slug}>
              <span>↗</span><div><h3>{p.title}</h3><p>{p.tags[0]} · {p.date}</p></div>
            </Link>
          ))}
        </section>
      </main>
    </>
  );
}
