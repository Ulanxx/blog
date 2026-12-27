import { listPosts } from "@/modules/blog";
import { rss } from "@/modules/blog/rss";
import { topicItems } from "@/modules/blog/topics";

export const dynamic = "force-dynamic";

export async function GET() {
  const posts = await listPosts();
  return rss("zh", [
    ...posts.map(p => ({ ...p, href: "/blog/" + p.slug })),
    ...topicItems("zh").map(t => ({ ...t, href: t.article })),
  ].sort((a, b) => b.date.localeCompare(a.date)));
}
