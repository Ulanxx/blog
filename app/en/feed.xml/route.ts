import { rss } from "@/modules/blog/rss";
import { topicItems } from "@/modules/blog/topics";

export function GET() {
  return rss("en", topicItems("en").map(t => ({
    title: t.title, summary: t.summary, date: t.date, href: t.article,
  })));
}
