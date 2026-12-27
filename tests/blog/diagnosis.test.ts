import { expect, it } from "vitest";
import { coverDecisions, printDecision, reviewQueue, scopes } from "@/modules/blog/diagnosis";

it("烫金条款的可见性和优先级都满足才会在 15:30 拒绝当天取货", () => {
  for (const visible of [false, true]) for (const priority of [false, true]) {
    const picksFoil = visible && priority;
    expect(printDecision(visible, priority, 930)).toEqual({
      correct: picksFoil, sameDay: !picksFoil, cutoff: picksFoil ? 15 : 16,
    });
    expect(printDecision(visible, priority, 899)).toMatchObject({ correct: true, sameDay: true });
    expect(printDecision(visible, priority, 900).correct).toBe(picksFoil);
    expect(printDecision(visible, priority, 960)).toMatchObject({ correct: true, sameDay: false });
  }
});

it("保存范围要同时区别重印、下一期和另一本同号刊物，撤销后恢复默认模板", () => {
  expect(scopes.map(scope => coverDecisions(scope, false).map(r => r.correct))).toEqual([
    [true, false, true, true], [true, true, true, true],
    [true, true, false, true], [true, true, false, false],
  ]);
  for (const scope of scopes) {
    expect(coverDecisions(scope, true).every(r => r.correct && !r.hide)).toBe(true);
  }
});

it("同分整组入队，复核容量为 15 时任何阈值都不能将漏过的错引控制在 2 条内并且不积压", () => {
  expect(reviewQueue(60, 15)).toMatchObject({ auto: 100, review: 0, missed: 10 });
  expect(reviewQueue(80, 15)).toMatchObject({ auto: 88, review: 12, missed: 4, overflow: 0 });
  expect(reviewQueue(85, 15)).toEqual(reviewQueue(95, 15));
  expect(reviewQueue(95, 15)).toMatchObject({ auto: 65, review: 35, missed: 1, overflow: 20 });
  for (let score = 0; score <= 100; score++) {
    const result = reviewQueue(score, 15);
    expect(result.fits).toBe(false);
    expect(result.auto + result.review).toBe(100);
  }
  expect(reviewQueue(95, 35).fits).toBe(true);
  expect(reviewQueue(100, 100)).toMatchObject({ auto: 0, missed: 0, review: 100 });
});
