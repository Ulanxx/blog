import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseDrawing, renderDrawing } from "@/modules/blog/artwork";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!/^[a-f0-9]{64}$/.test(key)) return new Response(null, { status: 404 });
  const dir = process.env.BLOG_COVER_DIR ?? "/var/lib/blog-editorial/covers";
  const art = await readFile(join(dir, key + ".json"), "utf8").then(parseDrawing).catch(() => null);
  return new Response(renderDrawing(key, art), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": art ? "public, max-age=86400" : "public, max-age=60",
      "X-Illustration": art ? "generated" : "preview",
    },
  });
}
