import { createHash } from "node:crypto";
import type { Post } from "./frontmatter";

// 与 /api/library 及 scripts/editorial/artwork.py 共用公开的标题、摘要和路径。
export function artworkUrl(href: string, title: string, text: string) {
  const key = createHash("sha256").update([href, title, text].join("\n")).digest("hex");
  return "/artwork/" + key;
}

export function postArtwork(post: Post, lang: "zh" | "en" = "zh") {
  return post.cover ?? artworkUrl((lang === "en" ? "/en" : "") + "/blog/" + post.slug, post.title, [post.summary, ...post.tags].join(" "));
}

type Art = { sky: [string, string]; paths: [string, string][] };
const color = /^#[0-9a-fA-F]{6}$/;
const shape = /^M[MLHVCQZ0-9 .,\-]{4,1799}$/;

function isColor(value: unknown): value is string {
  return typeof value === "string" && color.test(value);
}

export function parseDrawing(raw: string): Art | null {
  if (raw.length > 24000) return null;
  try {
    const { sky, paths } = JSON.parse(raw);
    if (!Array.isArray(sky) || sky.length !== 2 || !sky.every(isColor)
      || !Array.isArray(paths) || paths.length < 6 || paths.length > 90
      || !paths.every((p) => Array.isArray(p) && p.length === 2 && isColor(p[0])
        && typeof p[1] === "string" && shape.test(p[1]))
      || new Set(paths.map(([fill]) => fill.toLowerCase())).size < 4) return null;
    return { sky, paths } as Art;
  } catch {
    return null;
  }
}

// 新稿发布到插画生成之间，按内容指纹绘制稳定的山形，页面无需等待模型。
function landscape(key: string) {
  const bytes = Buffer.from(key, "hex");
  const hue = 182 + bytes[0] % 95;
  const sun = `<circle cx="${150 + bytes[1] * 2}" cy="${90 + bytes[2] % 125}" r="${52 + bytes[3] % 52}" fill="#ff843b"/>`;
  const ridges = Array.from({ length: 4 }, (_, i) => {
    const y = 180 + i * 68;
    const points = Array.from({ length: 7 }, (_, j) =>
      `${j * 135},${y + bytes[4 + i * 7 + j] % 130 - 65}`).join(" ");
    return `<polygon points="0,480 ${points} 800,480" fill="hsl(${hue},62%,${73 - 16 * i}%)"/>`;
  });
  return sun + ridges.join("");
}

export function renderDrawing(key: string, art: Art | null) {
  const [top, bottom] = art?.sky ?? ["#98caff", "#fff1ca"];
  const layers = art ? art.paths.map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join("") : landscape(key);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
      <pattern id="paper" width="4" height="4" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r=".8" fill="#fff" opacity=".11"/><circle cx="3" cy="3" r=".7" opacity=".08"/>
      </pattern>
    </defs>
    <rect width="800" height="480" fill="url(#sky)"/>${layers}
    <rect width="800" height="480" fill="url(#paper)"/>
  </svg>`;
}
