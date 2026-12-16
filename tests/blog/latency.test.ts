import { expect, test } from "vitest";
import { countsBelow, parseLatency } from "../../modules/blog/latency";

test("比较同一零点的三次测量，等于阈值的样本不计入", () => {
  const rows = parseLatency("甲组|200|300|800\nB 2|700|800|910\nB 2|800|805|1000")!;
  expect(countsBelow(rows, 800)).toEqual([2, 1, 0]);
  expect(countsBelow(rows.filter((r) => r.group === "B 2"), 850)).toEqual([2, 2, 0]);
  expect(countsBelow(rows, 1050)).toEqual([3, 3, 3]);
});

test("过长、格式不合规和时间倒序的数据降级为普通代码", () => {
  expect(parseLatency("")).toBeNull();
  expect(parseLatency("A|1|2|3")).toBeNull();
  expect(parseLatency("A|1|2|3\n".repeat(201))).toBeNull();
  for (const input of ["B|2|1|3", "<img>|1|2|3", "A|1|2|NaN", "A|1|2|", "B|1|2|3|4"]) {
    expect(parseLatency(input + "\nB|2|3|4")).toBeNull();
  }
});
