import type { CatalogAgentSummary } from "../types/scaergus.js";
export interface ScaergusClientOptions {
    baseUrl?: string;
    timeoutMs?: number;
    fetchImpl?: typeof fetch;
}
export declare class ScaergusClient {
    private readonly baseUrl;
    private readonly timeoutMs;
    private readonly fetchImpl;
    constructor(options?: ScaergusClientOptions);
    listAgents(params?: {
        q?: string;
        category?: string;
        productType?: string;
    }): Promise<{
        total: number;
        agents: CatalogAgentSummary[];
    }>;
    getAccessStatus(): Promise<Record<string, unknown>>;
    discoverSanitized(payload: {
        query: string;
        privacyMode?: "private" | "standard";
    }): Promise<Record<string, unknown>>;
    private requestJson;
}
