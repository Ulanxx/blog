// Synthetic fixtures. Only the two switches vary across the four print runs.
export function printDecision(inContext: boolean, specificFirst: boolean, minutes: number) {
  const cutoff = inContext && specificFirst ? 15 : 16;
  const sameDay = minutes < cutoff * 60;
  return { cutoff, sameDay, correct: sameDay === (minutes < 15 * 60) };
}

export const scopes = ["chat", "issue", "series", "account"] as const;
export type Scope = typeof scopes[number];

const covers = [
  { series: "A", issue: 12, originalChat: true },
  { series: "A", issue: 12, originalChat: false },
  { series: "A", issue: 13, originalChat: false },
  { series: "B", issue: 12, originalChat: false },
];

export function coverDecisions(scope: Scope, revoked: boolean) {
  return covers.map(({ series, issue, originalChat }) => {
    const sameIssue = series === "A" && issue === 12;
    const applies = scope === "chat" ? originalChat
      : scope === "issue" ? sameIssue : scope === "series" ? series === "A" : true;
    const hide = applies && !revoked;
    return { series, issue, hide, correct: hide === (sameIssue && !revoked) };
  });
}

const buckets = [
  { score: 95, supported: 64, unsupported: 1 },
  { score: 80, supported: 20, unsupported: 3 },
  { score: 60, supported: 6, unsupported: 6 },
];

export function reviewQueue(cutoff: number, capacity: number) {
  let auto = 0, missed = 0, review = 0;
  for (const row of buckets) {
    const size = row.supported + row.unsupported;
    if (row.score >= cutoff) {
      auto += size;
      missed += row.unsupported;
    } else {
      review += size;
    }
  }
  return { auto, missed, review, overflow: Math.max(0, review - capacity), fits: review <= capacity && missed <= 2 };
}
