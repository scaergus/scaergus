export function fuseRankingsRrf(lists, k = 60) {
    const totals = new Map();
    for (const list of lists) {
        for (let rank = 0; rank < list.length; rank += 1) {
            const id = list[rank];
            totals.set(id, (totals.get(id) ?? 0) + 1 / (k + rank + 1));
        }
    }
    return Array.from(totals.entries())
        .map(([id, score]) => ({ id, score: Number(score.toFixed(8)) }))
        .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}
