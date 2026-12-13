import Image from "next/image";
import Link from "next/link";
import type { Post } from "@/modules/blog/frontmatter";
import { Icon } from "./icon";

export function titleOf(post: Post) {
  return post.title.replace(/^AI 每日精选\s*\d*\s*[·|｜：:]\s*/, "");
}

const covers: Record<string, string> = {
  "zmzai-client-architecture": "client",
  "zmzai-agent-architecture": "agent",
  "code-first-diff": "client",
  "daily-pipeline": "host",
  "hello-muzhi": "about",
  "ai-for-beginners-01": "terminal",
  "why-self-hosted": "host",
};

export function PostList({ posts }: { posts: Post[] }) {
  if (!posts.length) return <p className="blank">暂无文章</p>;
  return (
    <div className="post-grid">
      {posts.map((post) => (
        <Link key={post.slug} href={"/blog/" + post.slug} className="story">
          <div className="art">
            <Image src={"/covers/" + (covers[post.slug] ?? (post.tags.includes("入门") ? "client" : "agent")) + ".webp"}
              alt="" width={850} height={475} unoptimized />
          </div>
          <div className="byline"><b>{post.tags[0] ?? "博客"}</b><time>{post.date}</time></div>
          <h3>{post.title}</h3>
          <p>{post.summary}</p>
        </Link>
      ))}
    </div>
  );
}

export function Lead({ post }: { post: Post }) {
  const href = "/blog/" + post.slug;
  return (
    <section className="lead">
      <div className="lead-text">
        <div className="byline">
          <Link href="/daily"><Icon name="paper" size={19}/>AI 每日精选</Link>
          <time dateTime={post.date}>{post.date.replaceAll("-", " / ")}</time>
        </div>
        <h1><Link href={href}>{titleOf(post)}</Link></h1>
        <p>{post.summary}</p>
        <div className="lead-actions">
          <Link className="primary" href={href}>阅读本期<Icon name="arrow"/></Link>
          <Link className="more" href="/daily">往期精选</Link>
        </div>
      </div>
      <Link href={href} aria-label={"阅读：" + titleOf(post)} className="art" tabIndex={-1}>
        <Image src="/covers/daily.webp" alt="正在读报的机器人" width={1250} height={834} unoptimized priority />
      </Link>
    </section>
  );
}
