import { library } from "@/app/lib/library";
import { isDailyPost, listPosts } from "@/modules/blog";

export const dynamic = "force-dynamic";

export async function GET() {
  const [posts, docs] = await Promise.all([listPosts(), library().catch(() => null)]);
  return Response.json({
    partial: !docs,
    items: [
      ...posts.map((p) => ({
        title: p.title, href: "/blog/" + p.slug, kind: isDailyPost(p) ? "每日精选" : "博客",
        text: [p.summary, ...p.tags].join(" "),
      })),
      ...(docs ?? []).flatMap((s) => s.courses.map((c) => ({
        title: c.title, href: c.href, kind: "文档", text: s.title + " " + c.summary,
      }))),
    ],
  });
}
