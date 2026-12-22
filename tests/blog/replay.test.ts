import { expect, it } from "vitest";
import { listPosts } from "@/modules/blog";
import { replay, replaySeries } from "@/modules/blog/replay";

it("四种回放使用相同的请求，只有分组或索引不同", () => {
  for (const [mode, seen, correct] of [
    ["phrase", 36, 36], ["mixed", 33, 36], ["episode", 0, 24], ["stale", 36, 36],
  ] as const) {
    const report = replay(mode);
    expect(report).toMatchObject({ size: 36, seen, correct });
    const rows = report.episodes.flatMap(ep => ep.results);
    expect([0,1,2].map(k => rows.filter(r => r.fold === k).length)).toEqual([12,12,12]);
    expect(report.episodes.filter(ep => ep.count + ep.baseline !== 1).map(ep => ep.number))
      .toEqual([5,6,11,12]);
  }
  const mixed = replay("mixed");
  expect(mixed.episodes.filter(ep => ep.results.some(r => !r.seen)).map(ep => ep.number)).toEqual([7]);
  const grouped = replay("episode").episodes;
  expect(grouped[4].results[0].total).toBe(2);
  expect(grouped[10].results[0].total).toBe(0);
  expect(grouped.map(ep => ep.results.map(r => r.fold)))
    .toEqual(replay("stale").episodes.map(ep => ep.results.map(r => r.fold)));
});

it("专题只收录有序的六篇实践文档", async () => {
  const series = replaySeries((await listPosts()).reverse());
  expect(series.map(p => p.slug.split("-")[1])).toEqual(["01","02","03","04","05","06"]);
  expect(series.every(p => p.tags.includes("实践文档"))).toBe(true);
});
