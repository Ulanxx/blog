import type { Metadata } from "next";
import { PostList } from "@/components/post-list";

import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { isDailyPost, listPosts } from "@/modules/blog";

export const metadata: Metadata = {
  title: "博客",
  description: "免费免登的 AI 实操文章，写给想真正用起来的人。",
};

export default async function BlogIndexPage() {
  const site = getSiteConfig();
  const posts = (await listPosts()).filter((post) => !isDailyPost(post));

  return (
    <>
      <SiteHeader site={site} />
      <main className="page-shell py-16 lg:py-20">
        <p className="eyebrow text-[var(--color-muted)]">免费 · 免登录</p>
        <h1 className="headline mt-6 text-[clamp(3rem,9vw,7rem)]">博客</h1>
        <p className="mt-8 max-w-[38rem] border-t-2 border-[var(--color-rule)] pt-6 text-xl leading-9">
          记录 AI 应用开发、编程工具和 Agent 实践中的问题与解法。
        </p>

        <PostList posts={posts} />
      </main>
    </>
  );
}
