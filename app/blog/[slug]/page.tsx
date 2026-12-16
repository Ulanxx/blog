import { createHash } from "node:crypto";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ComponentProps } from "react";
import { BookmarkButton } from "@/components/bookmarks";
import { ReadingTools } from "@/components/reading-tools";
import { PostFigure } from "@/components/post-figures";
import { titleOf } from "@/components/post-list";
import { Icon } from "@/components/icon";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { dailySources, isDailyPost, isOriginal, listPosts } from "@/modules/blog";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const posts = await listPosts();
  const post = posts.find((item) => item.slug === slug);
  if (!post) {
    return {};
  }
  return {
    title: post.title,
    description: post.summary,
    openGraph: {
      title: post.title,
      description: post.summary,
      type: "article",
      publishedTime: post.date,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const site = getSiteConfig();
  const { slug } = await params;
  const posts = await listPosts();
  const postIndex = posts.findIndex((item) => item.slug === slug);
  const post = posts[postIndex];

  if (!post) {
    notFound();
  }

  const PostContent = post.dailyItems || post.markdown ? null : (await import(
    `@/content/blog/${slug}.mdx`
  )).default;

  const daily = isDailyPost(post);
  const sources = await dailySources(post);
  function SourceLink(props: ComponentProps<"a">) {
    const item = sources.find((source) => source.href === props.href);
    return <>
      <a className="font-semibold text-[var(--accent-readable)] underline underline-offset-4" {...props} />
      {item && <BookmarkButton item={item} />}
    </>;
  }
  const siblings = posts.filter((item) => isDailyPost(item) === daily && isOriginal(item) === isOriginal(post));
  const index = siblings.indexOf(post);
  const newer = siblings[index - 1];
  const older = siblings[index + 1];

  return (
    <>
      <SiteHeader site={site} />
      <main className="page-shell reading">
        <div className="article-wrap">
          <Link className="return" href={daily ? "/daily" : "/blog"}>
            <Icon name="back" size={16} />{daily ? "AI 每日精选" : "博客"}
          </Link>
          <article data-revision={post.markdown ? createHash("sha256").update(post.markdown).digest("hex") : undefined}>
            <h1>{titleOf(post)}</h1>
            <div className="byline"><b>{post.tags.join(" · ")}</b><time>{post.date}</time>
              <BookmarkButton item={{ title: titleOf(post), href: "/blog/" + slug, category: post.tags[0] ?? "博客", date: post.date }} />
            </div>
            <p className="standfirst">{post.summary}</p>
            <ReadingTools key={slug} mobile />
            <div className="prose">
              {post.markdown ? (
                <Markdown skipHtml remarkPlugins={[remarkGfm]} components={{ img: () => null, a: SourceLink, pre: PostFigure }}>
                  {post.markdown}
                </Markdown>
              ) : PostContent ? <PostContent components={daily ? { a: SourceLink } : {}} /> :
                post.dailyItems?.map((item, i) => (
                  <section key={item.href}>
                    <h2>{String(i + 1).padStart(2, "0")}　{item.heading}</h2>
                    <p><SourceLink href={item.href}>{item.title}</SourceLink> · {item.date} · {item.category}</p>
                    <p>{item.body}</p>
                    <p><strong>动手试试。</strong>{item.advice}</p>
                  </section>
                ))}
            </div>
          </article>
          <nav className="adjacent" aria-label="相邻文章">
            {older && <Link href={"/blog/" + older.slug}><small>← {daily ? "上一期" : "上一篇"}</small>{titleOf(older)}</Link>}
            {newer && <Link href={"/blog/" + newer.slug}><small>{daily ? "下一期" : "下一篇"} →</small>{titleOf(newer)}</Link>}
            {!older && !newer && <Link href={daily ? "/daily" : "/blog"}>← 返回{daily ? "全部精选" : "博客"}</Link>}
          </nav>
        </div>
        <ReadingTools key={slug} />
      </main>
    </>
  );
}
