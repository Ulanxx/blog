import { BookmarkButton } from "@/components/bookmarks";
import { describeGuide, guides, readChapter } from "@/content/guides";
import { editorial } from "@/modules/blog/editorial";
import Link from "next/link";
import { isValidObjectId } from "mongoose";
import { notFound } from "next/navigation";

import { publicCourseFilter } from "@/modules/entitlement";
import { DocumentReader } from "@/components/document-reader";
import { SiteHeader } from "@/components/site-header";
import { VideoPlayer } from "@/components/video-player";
import { sortChapters } from "@/modules/catalog/chapters";
import { getSiteConfig } from "@/config/site.config";
import { getCurrentUser } from "@/providers/auth/session";
import { connectMongo } from "@/providers/database/mongodb/connection";
import {
  CourseChapterModel,
  CourseMaterialModel,
} from "@/providers/database/mongodb/models/learning";
import { MediaAssetModel } from "@/providers/database/mongodb/models/media";
import {
  CourseModel,
  SeriesModel,
} from "@/providers/database/mongodb/models/series";

export const dynamic = "force-dynamic";

export default async function LearnPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  if (!isValidObjectId(courseId)) {
    notFound();
  }

  await connectMongo();
  const course = await CourseModel.findOne({
    _id: courseId,
    ...publicCourseFilter,
  });
  if (!course) {
    notFound();
  }

  const [series, materials, user] = await Promise.all([
    SeriesModel.findById(course.seriesId).lean(),
    CourseMaterialModel.find({ courseId: course._id })
      .sort({ position: 1 })
      .lean(),
    getCurrentUser().catch(() => null),
  ]);

  const asset = course.videoAssetId
    ? await MediaAssetModel.findById(course.videoAssetId).lean()
    : null;
  const site = getSiteConfig();
  const isDocument = course.contentType === "document";

  const id = String(course._id);
  const guide = guides[id];
  const info = describeGuide(id, course);
  const { revise } = await editorial();
  const chapters = isDocument
    ? sortChapters(await CourseChapterModel.find({ courseId: course._id }).lean())
        .map((row) => {
          const chapterId = row._id.toString();
          const entry = readChapter(id, row);
          return { chapterId, title: entry.title, body: revise("chapter:" + chapterId, entry.body) };
        })
    : [];

  return (
    <>
      <SiteHeader site={site} />
      <main className="page-shell learn py-12">
        <Link
          className="return"
          href="/docs"
        >
          ← 返回文档
        </Link>

        <div
          className={
            isDocument
              ? "mt-6"
              : "mt-6 grid gap-10 lg:grid-cols-[1fr_20rem]"
          }
        >
          <article>
            <p className="font-mono text-xs text-[var(--accent-readable)]">
              {guide ? "实践文档" : series?.title ?? "课程"}
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">
              {info.title}
            </h1>
            <p className="mt-4 max-w-3xl leading-7 text-[var(--color-muted)]">
              {info.summary}
            </p>

            {guide && (
              <p className="mt-3 text-sm leading-6 text-[var(--color-muted)]">
                内容核对于 {guide.reviewed} · {guide.version}
              </p>
            )}
            <div className="mt-4">
              <BookmarkButton item={{ href: "/learn/" + id, title: info.title, category: "实践文档" }} />
            </div>
            <div className="mt-9">
              {isDocument ? (
                <DocumentReader
                  chapters={chapters}
                  courseId={course._id.toString()}
                  signedIn={user !== null}
                />
              ) : asset?.status === "ready" ? (
                <VideoPlayer
                  assetId={asset._id.toString()}
                  courseId={course._id.toString()}
                  title={info.title}
                />
              ) : (
                <div className="surface p-8">
                  <h2 className="text-xl font-semibold">视频尚未就绪</h2>
                  <p className="mt-2 text-[var(--color-muted)]">
                    发布前媒体校验会阻止缺少视频文件的课程上线。
                  </p>
                </div>
              )}
            </div>
          </article>

          {!isDocument || materials.length > 0 ? (
            <aside>
              <div className="surface p-5">
                <h2 className="font-semibold">课程资料</h2>
                {materials.length === 0 ? (
                  <p className="mt-3 text-sm text-[var(--color-muted)]">暂无资料</p>
                ) : (
                  <div className="mt-4 grid gap-2">
                    {materials.map((material) => (
                      <a
                        className="focus-ring rounded-lg border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-3 text-sm font-medium hover:border-[var(--color-accent)]"
                        href={`/api/materials/${material._id.toString()}/download`}
                        key={material._id.toString()}
                      >
                        {material.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          ) : null}
        </div>
      </main>
    </>
  );
}
