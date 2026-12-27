import { rss } from "@/modules/blog/rss";
import { topicItems } from "@/modules/blog/topics";
import { listEnglishPosts } from "@/modules/blog/translations";

export async function GET() {
  const posts = await listEnglishPosts();
  return rss("en", [
    ...posts.map(post => ({ title: post.title, summary: post.summary, date: post.date, href: "/en/blog/" + post.slug })),
    ...topicItems("en").map(t => ({ title: t.title, summary: t.summary, date: t.date, href: t.article })),
  ].sort((a, b) => b.date.localeCompare(a.date)));
}
