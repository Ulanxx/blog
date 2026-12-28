import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { MarkdownBody } from "@/components/markdown-body";
import { Masthead } from "@/components/masthead";
import { getSiteConfig } from "@/config/site.config";
import { postArtwork } from "@/modules/blog/artwork";
import { getEnglishPost, postLanguages } from "@/modules/blog/translations";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getEnglishPost(slug);
  if (!post) return {};
  const languages = postLanguages(slug);
  return {
    title: post.title,
    description: post.summary,
    alternates: {
      canonical: languages.en,
      languages,
      types: { "application/rss+xml": "/en/feed.xml" },
    },
    openGraph: {
      title: post.title,
      description: post.summary,
      url: languages.en,
      locale: "en_US",
      type: "article",
      publishedTime: post.date,
      images: [postArtwork(post, "en")],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.summary,
      images: [postArtwork(post, "en")],
    },
  };
}

export default async function EnglishPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getEnglishPost(slug);
  if (!post) notFound();
  const site = getSiteConfig();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    inLanguage: "en",
    url: new URL(postLanguages(slug).en, site.url).toString(),
    image: new URL(postArtwork(post, "en"), site.url).toString(),
    author: { "@type": "Person", name: site.creator.name, url: "https://github.com/Ulanxx" },
    publisher: { "@type": "Organization", name: site.name, url: site.url },
    keywords: post.tags.join(", "),
  };
  return <>
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
    />
    <Masthead brand={site.name} alternateHref={postLanguages(slug)["zh-CN"]} />
    <main className="page-shell reading">
      <div className="article-wrap">
        <Link className="return" href="/en#articles"><Icon name="back" size={16} /> Articles</Link>
        <article>
          <h1>{post.title}</h1>
          <div className="byline"><b>{post.tags.join(" · ")}</b><time dateTime={post.date}>{post.date}</time></div>
          <Image src={postArtwork(post, "en")} width={post.cover ? 1200 : 800} height={post.cover ? 630 : 480}
            className="article-cover" style={post.cover ? { aspectRatio: "1200 / 630" } : undefined} alt="" priority unoptimized />
          <p className="standfirst">{post.summary}</p>
          <div className="prose">
            <Suspense><MarkdownBody>{post.markdown}</MarkdownBody></Suspense>
          </div>
        </article>
      </div>
    </main>
  </>;
}
