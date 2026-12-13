import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { isDailyPost, listPosts } from "@/modules/blog";
import { PostList } from "@/components/post-list";

export const metadata: Metadata = { title: "AI 每日精选" };

export default async function DailyPage() {
  const posts = (await listPosts()).filter(isDailyPost);
  return (
    <>
      <SiteHeader site={getSiteConfig()} />
      <main className="page-shell py-16 lg:py-20">
        <p className="eyebrow text-[var(--color-muted)]">Daily · 往期导读</p>
        <h1 className="headline mt-6 text-[clamp(2.5rem,8vw,7rem)]">AI 每日精选</h1>
        <p className="mt-6 text-lg">从工程博客、研究论文和开发者讨论中挑选原文，附上中文导读和实践建议。</p>
        <PostList posts={posts} />
      </main>
    </>
  );
}
