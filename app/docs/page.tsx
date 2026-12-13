import type { Metadata } from "next";
import Link from "next/link";
import type { Types } from "mongoose";

import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { connectMongo } from "@/providers/database/mongodb/connection";
import {
  CourseModel,
  type SeriesRecord,
  SeriesModel,
} from "@/providers/database/mongodb/models/series";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "文档",
};

export default async function CoursesPage() {
  const site = getSiteConfig();
  let series: Array<SeriesRecord & { _id: Types.ObjectId }> = [];

  try {
    await connectMongo();
    series = await SeriesModel.find({ status: "published" })
      .sort({ createdAt: -1 })
      .lean();
  } catch {
    series = [];
  }

  const entries = await Promise.all(
    series.map(async (item) => ({
      series: item,
      courses: await CourseModel.find({
        seriesId: item._id,
        status: "published",
      })
        .sort({ position: 1 })
        .lean(),
    })),
  );

  return (
    <>
      <SiteHeader site={site} />
      <main className="page-shell py-16 lg:py-20">
        <p className="eyebrow text-[var(--color-muted)]">Docs · 实践指南</p>
        <h1 className="headline mt-6 text-[clamp(3rem,9vw,7rem)]">文档</h1>
        <p className="mt-8 max-w-[38rem] border-t-2 border-[var(--color-rule)] pt-6 text-xl leading-9">
          按主题阅读 AI 工程教程，观看视频或下载配套资料。全部内容永久免费，无需登录。登录后可同步学习进度。
        </p>

        {entries.length === 0 ? (
          <p className="mt-16 border-t border-[var(--color-line)] pt-8 text-lg text-[var(--color-muted)]">
            还没有已发布课程。
          </p>
        ) : (
          <div className="mt-16 space-y-20">
            {entries.map(({ series: item, courses }, seriesIndex) => (
              <section key={item._id.toString()}>
                <div className="flex items-baseline gap-6">
                  <span className="eyebrow text-[var(--color-muted)]">
                    {String(seriesIndex + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h2 className="text-4xl font-black tracking-[-0.03em] sm:text-5xl">
                      {item.title}
                    </h2>
                    <p className="mt-4 max-w-[42rem] leading-7 text-[var(--color-muted)]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <ol className="mt-10">
                  {courses.map((course, index) => (
                    <li key={course._id.toString()}>
                      <Link
                        className="focus-ring group grid gap-4 border-t border-[var(--color-line)] py-7 transition-colors hover:bg-[var(--color-surface)] sm:grid-cols-[4rem_1fr_auto] sm:items-baseline sm:gap-8"
                        href={`/learn/${course._id.toString()}`}
                      >
                        <span className="font-mono text-2xl font-black text-[var(--color-muted)] tabular-nums">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span>
                          <span className="block text-xl font-bold tracking-[-0.02em] group-hover:underline sm:text-2xl">
                            {course.title}
                          </span>
                          <span className="mt-2 block max-w-[42rem] leading-7 text-[var(--color-muted)]">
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
              </section>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
