import { listEnglishPosts } from "@/modules/blog/translations";
import { searchTopics } from "@/modules/blog/topics";
import { library } from "@/app/lib/library";
import { isDailyPost, listPosts } from "@/modules/blog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const lang = new URL(request.url).searchParams.get("lang");
  if (lang === "en") {
    const posts = await listEnglishPosts();
    return Response.json({ partial: false, items: [
      ...posts.map(post => ({
        title: post.title, href: "/en/blog/" + post.slug, kind: "Article",
        text: [post.summary, ...post.tags].join(" "),
      })),
      ...searchTopics("en"),
    ] });
  }
  if (lang !== null && lang !== "zh") return Response.json({ error: "Unsupported language" }, { status: 400 });
  const [posts, docs] = await Promise.all([listPosts(), library().catch(() => null)]);
  return Response.json({
    partial: !docs,
    items: [
      ...searchTopics("zh"),
      { title: "Agent 回放专题", href: "/docs/replay", kind: "专题", text: "实践文档 交互实验 播客 失败复现 分组泄漏 工具模拟 回放评测 验收" },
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
