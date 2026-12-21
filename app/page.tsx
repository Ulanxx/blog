import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Guides } from "@/components/guides";
import { Icon } from "@/components/icon";
import { Lead, PostList } from "@/components/post-list";
import { getSiteConfig } from "@/config/site.config";
import { isDailyPost, isOriginal, listPosts } from "@/modules/blog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const posts = await listPosts();
  const latest = posts.find(isDailyPost);
  const originals = posts.filter(isOriginal);
  const outerLoopPosts = originals.filter((post) =>
    /外循环|回放|评测|失败归因|技能修订|Agent 评测/i.test([post.title, post.summary, ...post.tags].join(" ")));
  const history = posts.filter(isDailyPost).slice(1);
  const day = Math.floor((Date.now() + 8 * 3600000) / 86400000);
  const revisit = history.length ? history[day % history.length] : null;
  return (
    <>
      <SiteHeader site={getSiteConfig()} />
      <main className="page-shell">
        {latest ? <Lead post={latest} /> : <h1 className="index-title">ZMZAI Blog</h1>}
        {revisit && <section className="shelf">
          <div className="section-heading"><h2>往期精选</h2><Link className="more" href="/daily">全部精选 <Icon name="arrow" size={16}/></Link></div>
          <PostList posts={[revisit]} />
        </section>}
        <section className="shelf">
          <div className="section-heading">
            <h2>最新文章</h2>
            <Link className="more" href="/blog">全部文章 <Icon name="arrow" size={16}/></Link>
          </div>
          <PostList posts={originals.slice(0, 3)} />
        </section>
        <section className="shelf">
          <div className="section-heading"><h2>Agent 外循环</h2><Link className="more" href="/docs">实践文档 <Icon name="arrow" size={16}/></Link></div>
          <PostList posts={outerLoopPosts.slice(0, 3)} />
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
