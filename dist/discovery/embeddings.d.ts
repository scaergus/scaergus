import type { CatalogAgentSummary } from "../types/scaergus.js";
export declare const EMBEDDING_DIM = 128;
export declare function tokenizeText(raw: string): string[];
export declare function computeDeterministicEmbedding(text: string): number[];
export declare function cosineSimilarity(a: readonly number[], b: readonly number[]): number;
export declare function computeCatalogDocumentHash(agent: CatalogAgentSummary): {
    document: string;
    contentHash: string;
    vector: number[];
};
