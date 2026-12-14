import { BookmarkLibrary } from "@/components/bookmarks";
import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { dailySources, isDailyPost, listPosts } from "@/modules/blog";
import { uniqueBookmarks } from "@/modules/blog/bookmarks";

export const dynamic = "force-dynamic";

export const metadata = { title: "书签" };

export default async function BookmarksPage() {
  const issues = (await listPosts()).filter(isDailyPost);
  const sources = uniqueBookmarks((await Promise.all(issues.map(dailySources))).flat());
  return (
    <>
      <SiteHeader site={getSiteConfig()} />
      <main className="page-shell">
        <div className="index-heading">
          <span className="kicker">Bookmarks</span>
          <h1>书签</h1>
          <p>按主题浏览每日精选的原文，或把文章与文档存入自己的分类。个人书签仅保存在当前浏览器。</p>
        </div>
        <BookmarkLibrary sources={sources} />
      </main>
    </>
  );
}
