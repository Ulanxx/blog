import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Guides } from "@/components/guides";
import { Icon } from "@/components/icon";
import { Lead, PostList } from "@/components/post-list";
import { getSiteConfig } from "@/config/site.config";
import { isDailyPost, listPosts } from "@/modules/blog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const posts = await listPosts();
  const latest = posts.find(isDailyPost);
  const originals = posts.filter((post) => !isDailyPost(post));
  return (
    <>
      <SiteHeader site={getSiteConfig()} />
      <main className="page-shell">
        {latest ? <Lead post={latest} /> : <h1 className="index-title">ZMZAI Blog</h1>}
        <section className="shelf">
          <div className="section-heading">
            <h2>最新文章</h2>
            <Link className="more" href="/blog">全部文章 <Icon name="arrow" size={16}/></Link>
          </div>
          <PostList posts={originals.slice(0, 3)} />
        </section>
        <section className="shelf">
          <div className="section-heading">
            <h2>实践文档</h2>
            <Link className="more" href="/docs">全部文档 <Icon name="arrow" size={16}/></Link>
          </div>
          <Guides preview />
        </section>
      </main>
    </>
  );
}
