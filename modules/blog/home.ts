import type { Post } from "./frontmatter";
import { isDailyPost, isOriginal } from "./index";
import { postArtwork } from "./artwork";
import { replaySeries } from "./replay";

function illustrated(posts: Post[]) {
  return posts.map((post) => {
    const { slug, title, date, summary, tags } = post;
    return { slug, title, date, summary, tags, cover: postArtwork(post) };
  });
}

export function practiceSeries(posts: Post[]) {
  return posts.filter((p) => /^agent-loop-\d+-/.test(p.slug))
    .sort((a, b) => a.slug.localeCompare(b.slug, "en", { numeric: true }));
}

export function homeSections(posts: Post[]) {
  const originals = posts.filter(isOriginal);
  const series = practiceSeries(originals);
  const replay = replaySeries(originals);
  const rest = originals.filter((p) => !series.includes(p) && !replay.includes(p));
  return {
    editions: illustrated(posts.filter(isDailyPost).slice(0, 5)),
    stories: illustrated(rest.filter((p) => !p.tags.includes("实践文档")).slice(0, 4)),
    exercises: rest.filter((p) => p.tags.includes("实践文档")).slice(0, 2),
    series,
  };
}
