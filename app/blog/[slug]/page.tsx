import Image from "next/image";
import { postArtwork } from "@/modules/blog/artwork";
import { getEnglishPost, postLanguages } from "@/modules/blog/translations";
import { replayExperiment, replaySeries } from "@/modules/blog/replay";
import { createHash } from "node:crypto";
import { MarkdownBody } from "@/components/markdown-body";
import type { ComponentProps } from "react";
import { BookmarkButton } from "@/components/bookmarks";
import { ReadingTools } from "@/components/reading-tools";
import { PostFigure } from "@/components/post-figures";
import { Icon } from "@/components/icon";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { dailySources, isDailyPost, isOriginal, listPosts, titleOf } from "@/modules/blog";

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
  const english = await getEnglishPost(slug);
  const artwork = postArtwork(post);
  return {
    title: post.title,
    alternates: {
      canonical: "/blog/" + slug,
      ...(english ? { languages: postLanguages(slug) } : {}),
    },
    description: post.summary,
    openGraph: {
      title: post.title,
      description: post.summary,
      url: "/blog/" + slug,
      type: "article",
      publishedTime: post.date,
      images: [artwork],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.summary,
      images: [artwork],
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

  const english = await getEnglishPost(slug);
  const daily = isDailyPost(post);
  const sources = await dailySources(post);
  function SourceLink(props: ComponentProps<"a">) {
    const item = sources.find((source) => source.href === props.href);
    return <>
      <a className="font-semibold text-[var(--accent-readable)] underline underline-offset-4" {...props} />
      {item && <BookmarkButton item={item} />}
    </>;
  }
  const chapters = replaySeries(posts);
  const inSeries = chapters.includes(post);
  const siblings = inSeries ? chapters.reverse() : posts.filter((item) =>
    !chapters.includes(item) && isDailyPost(item) === daily && isOriginal(item) === isOriginal(post));
  const index = siblings.indexOf(post);
  const newer = siblings[index - 1];
  const older = siblings[index + 1];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: titleOf(post),
    description: post.summary,
    datePublished: post.date,
    inLanguage: "zh-CN",
    url: new URL("/blog/" + slug, site.url).toString(),
    image: new URL(postArtwork(post), site.url).toString(),
    author: { "@type": "Person", name: site.creator.name, url: "https://github.com/Ulanxx" },
    publisher: { "@type": "Organization", name: site.name, url: site.url },
    keywords: post.tags.join(", "),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <SiteHeader site={site} alternateHref={english ? "/en/blog/" + slug : undefined} />
      <main className="page-shell reading">
        <div className="article-wrap">
          <Link className="return" href={inSeries ? "/docs/replay" : daily ? "/daily" : "/blog"}>
            <Icon name="back" size={16} />{inSeries ? "Agent 回放专题" : daily ? "AI 每日精选" : "博客"}
          </Link>
          <article data-revision={post.markdown ? createHash("sha256").update(post.markdown).digest("hex") : undefined}>
            <h1>{titleOf(post)}</h1>
            <div className="byline"><b>{post.tags.join(" · ")}</b><time>{post.date}</time>
              <BookmarkButton item={{ title: titleOf(post), href: "/blog/" + slug, category: post.tags[0] ?? "博客", date: post.date }} />
            </div>
            <Image src={postArtwork(post)} width={post.cover ? 1200 : 800} height={post.cover ? 630 : 480}
              className="article-cover" style={post.cover ? { aspectRatio: "1200 / 630" } : undefined} alt="" priority unoptimized />
            <p className="standfirst">{post.summary}</p>
            {(inSeries || slug === replayExperiment) && <Link className="return mb-6" href="/docs/replay#lab">动手实验 · 切换 36 条请求的分组方式 →</Link>}
            <ReadingTools key={slug} mobile />
            <div className="prose">
              {post.markdown ? (
                <MarkdownBody components={{ img: () => null, a: SourceLink, pre: PostFigure }}>
                  {post.markdown}
                </MarkdownBody>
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
