import { notFound, redirect } from "next/navigation";
import { getCourse } from "@/modules/agent-courses";

export default async function CourseIndex({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const course = await getCourse(courseId);
  if (!course) notFound();
  redirect(`/docs/agent-courses/${course.id}/${course.chapters[0].id}`);
}
