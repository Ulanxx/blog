import Image from "next/image";
import Link from "next/link";
import type { Post } from "@/modules/blog/frontmatter";
import { Icon } from "./icon";

export function titleOf(post: Post) {
  return post.title.replace(/^AI 每日精选\s*\d*\s*[·|｜：:]\s*/, "");
}

const covers: Record<string, string> = {
  "code-first-diff": "client",
  "daily-pipeline": "host",
  "hello-muzhi": "about",
  "ai-for-beginners-01": "terminal",
};
const rotatingCovers = ["agent", "client", "host", "terminal"];
function topicCover(post: Post): string {
  const text = [post.title, post.summary, ...post.tags].join(" ").toLowerCase();
  if (/语音|音频|视频|多模态|voice|audio/.test(text)) return "client";
  if (/模型|数据|训练|推理|model|benchmark/.test(text)) return "host";
  if (/代码|编程|开发|cli|code|coding/.test(text)) return "terminal";
  if (/agent|智能体|外循环|评测|回放/.test(text)) return "agent";
  return "";
}
function coverFor(post: Post) {
  const hash = Array.from(post.slug).reduce((sum, char) => ((sum * 31 + char.charCodeAt(0)) >>> 0), 0);
  return covers[post.slug] ?? (topicCover(post) || rotatingCovers[hash % rotatingCovers.length]);
}

export function PostList({ posts }: { posts: Post[] }) {
  if (!posts.length) return <p className="blank">暂无文章</p>;
  return (
    <div className="post-grid">
      {posts.map((post) => (
        <Link key={post.slug} href={"/blog/" + post.slug} className="story">
          <div className="art">
            <Image src={"/covers/" + coverFor(post) + ".webp"}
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
        <Image src={"/covers/" + (topicCover(post) || "daily") + ".webp"} alt="" width={1250} height={834} unoptimized priority />
      </Link>
    </section>
  );
}
