import { assertNoVaultInPayload } from "../shield/redactor.js";
import type { CatalogAgentSummary } from "../types/scaergus.js";

export interface ScaergusClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export class ScaergusClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options?: ScaergusClientOptions) {
    this.baseUrl = (options?.baseUrl ?? "https://scaergus.xyz").replace(/\/+$/, "");
    this.timeoutMs = options?.timeoutMs ?? 8000;
    this.fetchImpl = options?.fetchImpl ?? fetch;
  }

  async listAgents(params?: {
    q?: string;
    category?: string;
    productType?: string;
  }): Promise<{ total: number; agents: CatalogAgentSummary[] }> {
    const url = new URL(`${this.baseUrl}/api/agents`);
    if (params?.q) url.searchParams.set("q", params.q);
    if (params?.category) url.searchParams.set("category", params.category);
    if (params?.productType) url.searchParams.set("productType", params.productType);

    const res = await this.requestJson<{ total: number; agents: CatalogAgentSummary[] }>(
      url.toString()
    );
    return res;
  }

  async getAccessStatus(): Promise<Record<string, unknown>> {
    return this.requestJson<Record<string, unknown>>(`${this.baseUrl}/api/access`);
  }

  async discoverSanitized(payload: {
    query: string;
    privacyMode?: "private" | "standard";
  }): Promise<Record<string, unknown>> {
    assertNoVaultInPayload(payload as unknown as Record<string, unknown>);
    return this.requestJson<Record<string, unknown>>(`${this.baseUrl}/api/discover`, {
      method: "POST",
      body: JSON.stringify({
        query: payload.query,
        privacyMode: payload.privacyMode ?? "private",
      }),
    });
  }

  private async requestJson<T>(url: string, init?: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(url, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          ...(init?.body ? { "Content-Type": "application/json" } : {}),
          ...init?.headers,
        },
      });
      if (!res.ok) {
        throw new Error(`Scaergus API HTTP ${res.status} on ${url}`);
      }
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }
}
