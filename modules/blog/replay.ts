import type { Post } from "./frontmatter";

export function replaySeries(posts: Post[]) {
  return posts.filter((p) => /^replay-\d{2}-/.test(p.slug)).sort((a,b) => a.slug.localeCompare(b.slug));
}

export const replayExperiment = "engineering-2026-12-22";

export const modes = {
  phrase: "按问法分", mixed: "打散请求", episode: "按节目分", stale: "误用全量库",
};
export type Mode = keyof typeof modes;

// 每三个数字是同一期三条请求所在的折。固定 Python 3.9.6 Random(42) 的一次打散结果。
const shuffled = "002 021 011 211 212 212 000 110 202 002 120 211".split(" ");

export function replay(mode: Mode) {
  const episodes = Array.from("000011111100", (flag, i) => {
    const count = Number(flag);
    const folds = Array.from({length: 3}, (_, j) => {
      if (mode === "phrase") return j;
      if (mode === "mixed") return Number(shuffled[i][j]);
      return i % 3;
    });
    const baseline = Number(i < 6);
    const results = folds.map((fold) => {
      // 字典只按节目编号命中。同一期在其他折有记录，就能查到编辑的决定。
      const seen = mode === "stale" || folds.some((k) => k !== fold);
      const add = seen ? 1 - count : baseline;
      return { fold, seen, add, total: count + add };
    });
    return { number: i + 1, count, baseline, results };
  });
  const rows = episodes.flatMap((e) => e.results);
  return { episodes, correct: rows.filter((r) => r.total === 1).length,
    seen: rows.filter((r) => r.seen).length, size: rows.length };
}
