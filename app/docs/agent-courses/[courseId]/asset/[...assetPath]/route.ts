import { courseAsset, getCourse } from "@/modules/agent-courses";

const types: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", svg: "image/svg+xml" };
export async function GET(_request: Request, { params }: { params: Promise<{ courseId: string; assetPath: string[] }> }) {
  const { courseId, assetPath } = await params;
  const course = await getCourse(courseId);
  const file = assetPath.join("/");
  const type = types[file.split(".").pop()?.toLowerCase() ?? ""];
  if (!course || !type) return new Response(null, { status: 404 });
  const data = await courseAsset(course, file);
  if (!data) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(data), { headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox", "Cache-Control": "public, max-age=3600" } });
}
