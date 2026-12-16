export type Sample = { group: string; times: number[] };

// Each row measures the same three milestones from a shared starting point.
export function parseLatency(text: string): Sample[] | null {
  const lines = text.trim().split("\n");
  if (lines.length < 2 || lines.length > 200) return null;
  const samples: Sample[] = [];
  for (const line of lines) {
    const [group, ...fields] = line.split("|").map((s) => s.trim());
    if (!/^[\p{L}\d ._-]{1,24}$/u.test(group) || fields.length !== 3 ||
        fields.some((s) => !/^\d{1,5}$/.test(s))) return null;
    const times = fields.map(Number);
    if (times[0] > times[1] || times[1] > times[2]) return null;
    samples.push({ group, times });
  }
  return new Set(samples.map((s) => s.group)).size <= 6 ? samples : null;
}

export function countsBelow(samples: Sample[], limit: number) {
  return [0, 1, 2].map((index) => samples.filter(({ times }) => times[index] < limit).length);
}
