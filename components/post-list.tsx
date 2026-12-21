import Image from "next/image";
import Link from "next/link";
import type { Post } from "@/modules/blog/frontmatter";

export function titleOf(post: Pick<Post, "title">) {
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
