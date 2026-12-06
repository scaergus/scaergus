export interface RankedCandidate {
  id: string;
  score: number;
}

export function fuseRankingsRrf(
  lists: ReadonlyArray<ReadonlyArray<string>>,
  k = 60
): RankedCandidate[] {
  const totals = new Map<string, number>();
  for (const list of lists) {
    for (let rank = 0; rank < list.length; rank += 1) {
      const id = list[rank]!;
      totals.set(id, (totals.get(id) ?? 0) + 1 / (k + rank + 1));
    }
  }
  return Array.from(totals.entries())
    .map(([id, score]) => ({ id, score: Number(score.toFixed(8)) }))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}
