import { postArtwork } from "@/modules/blog/artwork";
import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Icon } from "@/components/icon";
import { getSiteConfig } from "@/config/site.config";
import { isDailyPost, listPosts, titleOf } from "@/modules/blog";

export const dynamic = "force-dynamic";

export const metadata = { title: "AI 每日精选" };

export default async function DailyPage() {
  const posts = (await listPosts()).filter(isDailyPost);
  return (
    <>
      <SiteHeader site={getSiteConfig()} />
      <main className="page-shell">
        <div className="index-heading daily-intro">
          <div>
            <span className="kicker">Daily digest</span>
            <h1>AI 每日精选</h1>
            <p>精选 AI 工程博客、研究论文和开发者讨论，附中文导读与原文链接。</p>
            <Link href="/bookmarks" className="return mr-6"><Icon name="bookmark" size={16}/>按主题浏览原文</Link>
            <a href="/feed.xml" className="return"><Icon name="rss" size={16}/>订阅全站 RSS</a>
          </div>
        </div>
        {posts.length === 0 && <p className="blank">暂无精选</p>}
        {posts.map((post) => (
          <Link className="issue" key={post.slug} href={"/blog/" + post.slug}>
            <Image src={postArtwork(post)} width={800} height={480} alt="" unoptimized />
            <div><time dateTime={post.date}>{post.date}</time><h2>{titleOf(post)}</h2><p>{post.summary}</p></div>
            <Icon name="arrow" size={22}/>
          </Link>
        ))}
      </main>
    </>
  );
}
