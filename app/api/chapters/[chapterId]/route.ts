import { readChapter } from "@/content/guides";
import { editorial } from "@/modules/blog/editorial";
import { NextResponse, type NextRequest } from "next/server";
import { isValidObjectId } from "mongoose";

import { publicCourseFilter } from "@/modules/entitlement";
import { connectMongo } from "@/providers/database/mongodb/connection";
import { CourseChapterModel } from "@/providers/database/mongodb/models/learning";
import { CourseModel } from "@/providers/database/mongodb/models/series";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ chapterId: string }> },
) {
  const { chapterId } = await context.params;
  if (!isValidObjectId(chapterId)) {
    return NextResponse.json({ error: "章节不存在" }, { status: 404 });
  }

  await connectMongo();
  const chapter = await CourseChapterModel.findById(chapterId);
  if (!chapter) {
    return NextResponse.json({ error: "章节不存在" }, { status: 404 });
  }

  const course = await CourseModel.exists({
    _id: chapter.courseId,
    ...publicCourseFilter,
  });
  if (!course) {
    return NextResponse.json({ error: "章节不存在" }, { status: 404 });
  }

  const { revise } = await editorial();
  const entry = readChapter(String(chapter.courseId), chapter);
  return NextResponse.json(
    {
      chapterId: chapter._id.toString(),
      courseId: chapter.courseId.toString(),
      title: entry.title,
      body: revise("chapter:" + chapter._id.toString(), entry.body),
      position: chapter.position,
      isPreview: chapter.isPreview,
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
