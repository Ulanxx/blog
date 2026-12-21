import type { Post } from "./frontmatter";
import { isDailyPost, isOriginal } from "./index";

const landscapes = ["desert", "orbit", "sail", "summit", "observatory"];
const prints = ["signal", "layers", "blocks", "wave", "iris"];

function preferredPrint(post: Post) {
  const text = [post.title, post.summary, ...post.tags].join(" ");
  if (/语音|音频|延迟|转写/.test(text)) return "wave";
  if (/检索|上下文|知识/.test(text)) return "layers";
  if (/代码|编程|命令行/.test(text)) return "blocks";
  if (/Agent|评测|智能体/i.test(text)) return "signal";
  return "iris";
}

// 每块版面独立分配插画。断更或多个同主题稿件撞图时，顺延到未使用的插画。
function illustrated(posts: Post[], covers: string[], preferred: (post: Post) => string) {
  const available = new Set(covers);
  return posts.slice(0, covers.length).map((post) => {
    const first = preferred(post);
    const cover = available.has(first) ? first : [...available][0];
    available.delete(cover);
    const { slug, title, date, summary, tags } = post;
    return { slug, title, date, summary, tags, cover: "/covers/home/" + cover + ".webp" };
  });
}

export function homeSections(posts: Post[]) {
  const originals = posts.filter(isOriginal);
  const series = originals.filter((p) => /^agent-loop-\d+-/.test(p.slug))
    .sort((a, b) => a.slug.localeCompare(b.slug, "en", { numeric: true }));
  const rest = originals.filter((p) => !series.includes(p));
  return {
    editions: illustrated(posts.filter(isDailyPost), landscapes, ({ date }) => {
      const day = Math.floor(Date.parse(date) / 86400000);
      return landscapes[day % landscapes.length];
    }),
    stories: illustrated(rest.filter((p) => !p.tags.includes("实践文档")).slice(0, 4), prints, preferredPrint),
    exercises: rest.filter((p) => p.tags.includes("实践文档")).slice(0, 2),
    series,
  };
}
