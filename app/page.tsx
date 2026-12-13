import Link from "next/link";
import type { Types } from "mongoose";

import { Logo } from "@zmzai/theme";

import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { isDailyPost, listPosts } from "@/modules/blog";
import { connectMongo } from "@/providers/database/mongodb/connection";
import {
  CourseModel,
  type CourseRecord,
  SeriesModel,
} from "@/providers/database/mongodb/models/series";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const site = getSiteConfig();

  let courses: Array<CourseRecord & { _id: Types.ObjectId }> = [];
  try {
    await connectMongo();
    const series = await SeriesModel.find({ status: "published" })
      .sort({ createdAt: -1 })
      .lean();
    if (series.length > 0) {
      courses = await CourseModel.find({
        seriesId: { $in: series.map((item) => item._id) },
        status: "published",
      })
        .sort({ position: 1 })
        .limit(3)
        .lean();
    }
  } catch {
    courses = [];
  }

  const posts = await listPosts();
  const latest = posts.find(isDailyPost);
  const recentPosts = posts.filter((post) => !isDailyPost(post)).slice(0, 3);

  return (
    <>
      <SiteHeader site={site} />
      <main>
        <section className="page-shell py-16 lg:py-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow text-[var(--color-muted)]">Ulanxx · AI 工程与实践</p>
            <a className="focus-ring font-mono text-sm underline underline-offset-4" href="/feed.xml">订阅 RSS</a>
          </div>
          <h1 className="headline mt-8 text-[clamp(2.6rem,10vw,9rem)]">
            <span className="ai-glow inline-block bg-[var(--color-accent)] px-3 text-[var(--color-accent-ink)]">AI</span>{" "}每日精选
          </h1>
          <div className="mt-12 grid gap-7 border-t-2 border-[var(--color-rule)] pt-8 lg:grid-cols-[1fr_2.5fr]">
            <div>
              <p className="font-mono text-sm">{latest?.date}</p>
              <p className="mt-3 text-sm text-[var(--color-muted)]">全部内容永久免费，无需登录。</p>
            </div>
            <div>
              {latest && (
                <Link className="focus-ring group block" href={`/blog/${latest.slug}`}>
                  <h2 className="text-3xl font-bold leading-tight group-hover:underline sm:text-4xl">
                    {latest.title.split(" · ").at(-1)}
                  </h2>
                  <p className="mt-5 max-w-[40rem] text-lg leading-8 text-[var(--color-muted)]">
                    {latest.summary}
                  </p>
                </Link>
              )}
              <div className="mt-7 flex items-center gap-6 font-bold">
                {latest && (
                  <Link className="focus-ring bg-[var(--color-ink)] px-6 py-3 text-[var(--color-paper)]" href={`/blog/${latest.slug}`}>
                    阅读本期 →
                  </Link>
                )}
                <Link className="focus-ring border-b-2 border-current" href="/daily">全部精选</Link>
              </div>
            </div>
          </div>
        </section>

        {/* 最新文章：免费内容承上启下 */}
        {recentPosts.length > 0 ? (
          <section className="rule-top bg-[var(--color-surface)] py-20" id="blog">
            <div className="page-shell">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <h2 className="headline text-[clamp(2.5rem,6vw,5rem)]">
                  最新文章
                </h2>
                <Link
                  className="focus-ring border-b-2 border-[var(--color-ink)] pb-1 text-sm font-bold"
                  href="/blog"
                >
                  全部文章
                </Link>
              </div>

              <ol className="mt-12 grid gap-px bg-[var(--color-line)] sm:grid-cols-3">
                {recentPosts.map((post) => (
                  <li key={post.slug}>
                    <Link
                      className="focus-ring group flex h-full flex-col bg-[var(--color-bg)] p-7 transition-colors hover:bg-[var(--color-surface-2)]"
                      href={`/blog/${post.slug}`}
                    >
                      <time className="eyebrow text-[var(--color-muted)]">
                        {post.date}
                      </time>
                      <span className="mt-4 block text-xl font-bold leading-snug tracking-[-0.01em] group-hover:underline">
                        {post.title}
                      </span>
                      <span className="mt-3 block flex-1 leading-7 text-[var(--color-muted)]">
                        {post.summary}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        ) : null}
        {/* 课程：文章式条目，大编号 + 标题 + 导读，不用圆角卡片 */}
        <section className="rule-top bg-[var(--color-paper)] py-20" id="courses">
          <div className="page-shell">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2 className="headline text-[clamp(2.5rem,6vw,5rem)]">文档</h2>
              <Link
                className="focus-ring border-b-2 border-[var(--color-ink)] pb-1 text-sm font-bold"
                href="/docs"
              >
                查看全部
              </Link>
            </div>

            {courses.length === 0 ? (
              <p className="mt-12 border-t border-[var(--color-line)] pt-8 text-lg text-[var(--color-muted)]">
                还没有已发布的课程。
              </p>
            ) : (
              <ol className="mt-12">
                {courses.map((course, index) => (
                  <li key={course._id.toString()}>
                    <Link
                      className="focus-ring group grid gap-4 border-t border-[var(--color-line)] py-8 transition-colors hover:bg-[var(--color-paper)] sm:grid-cols-[5rem_1fr_auto] sm:items-baseline sm:gap-8"
                      href={`/learn/${course._id.toString()}`}
                    >
                      <span className="font-mono text-3xl font-black text-[var(--color-muted)] tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>
                        <span className="block text-2xl font-bold tracking-[-0.02em] group-hover:underline sm:text-3xl">
                          {course.title}
                        </span>
                        <span className="mt-3 block max-w-[42rem] leading-7 text-[var(--color-muted)]">
                          {course.summary}
                        </span>
                      </span>
                      <span className="eyebrow whitespace-nowrap bg-[var(--color-accent)] px-2.5 py-1.5 text-[var(--color-accent-ink)]">
                        {course.contentType === "document" ? "阅读课程" : "观看视频"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

      </main>

      <footer className="rule-top py-10">
        <div className="page-shell flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3">
            <Logo size={40} />
            <p className="font-mono text-xs text-[var(--color-muted)]">
              {site.name}
              <br />
              Ulanxx
            </p>
          </div>
          <p className="font-mono text-xs text-[var(--color-muted)] sm:text-right">
            AI 每日精选 · 博客 · 文档
            <br />
            Apache-2.0 · {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </>
  );
}
