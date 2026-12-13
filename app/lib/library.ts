import { describeGuide, guides, handbook } from "@/content/guides";
import { connectMongo } from "@/providers/database/mongodb/connection";
import { CourseModel, SeriesModel } from "@/providers/database/mongodb/models/series";
import { publicCourseFilter } from "@/modules/entitlement";

export async function library() {
  await connectMongo();
  const series = await SeriesModel.find({ status: "published" }).sort({ createdAt: -1 }).lean();
  const courses = await CourseModel.find({
    seriesId: { $in: series.map((s) => s._id) }, ...publicCourseFilter,
  }).sort({ position: 1 }).lean();
  return series.map((s) => {
    const group = courses.filter((c) => String(c.seriesId) === String(s._id));
    const first = String(group[0]?._id);
    const intro = first === handbook;
    const label = intro
      ? { title: "从这里开始", description: "三步完成一次可检查的 AI 任务。" }
      : guides[first]
        ? { title: "Agent 工程", description: "从循环到故障恢复，再比较六款编程工具。原始项目已归档，示例保留当时的实现。" }
        : { title: s.title, description: s.description };
    return {
      id: String(s._id), ...label,
      courses: group.map((c) => ({
        href: "/learn/" + c._id, ...describeGuide(String(c._id), c), video: c.contentType !== "document",
      })),
    };
  }).filter((s) => s.courses.length);
}
