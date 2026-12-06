export interface RankedCandidate {
    id: string;
    score: number;
}
export declare function fuseRankingsRrf(lists: ReadonlyArray<ReadonlyArray<string>>, k?: number): RankedCandidate[];
