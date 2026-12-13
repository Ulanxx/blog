import { connectMongo } from "@/providers/database/mongodb/connection";
import { CourseModel, SeriesModel } from "@/providers/database/mongodb/models/series";
import { publicCourseFilter } from "@/modules/entitlement";

export async function library() {
  await connectMongo();
  const series = await SeriesModel.find({ status: "published" }).sort({ createdAt: -1 }).lean();
  const courses = await CourseModel.find({
    seriesId: { $in: series.map((s) => s._id) }, ...publicCourseFilter,
  }).sort({ position: 1 }).lean();
  return series.map((s) => ({
    id: String(s._id), title: s.title, description: s.description,
    courses: courses.filter((c) => String(c.seriesId) === String(s._id)).map((c) => ({
      href: "/learn/" + c._id, title: c.title, summary: c.summary, video: c.contentType !== "document",
    })),
  })).filter((s) => s.courses.length);
}
