import { assertNoVaultInPayload } from "../shield/redactor.js";
export class ScaergusClient {
    baseUrl;
    timeoutMs;
    fetchImpl;
    constructor(options) {
        this.baseUrl = (options?.baseUrl ?? "https://scaergus.xyz").replace(/\/+$/, "");
        this.timeoutMs = options?.timeoutMs ?? 8000;
        this.fetchImpl = options?.fetchImpl ?? fetch;
    }
    async listAgents(params) {
        const url = new URL(`${this.baseUrl}/api/agents`);
        if (params?.q)
            url.searchParams.set("q", params.q);
        if (params?.category)
            url.searchParams.set("category", params.category);
        if (params?.productType)
            url.searchParams.set("productType", params.productType);
        const res = await this.requestJson(url.toString());
        return res;
    }
    async getAccessStatus() {
        return this.requestJson(`${this.baseUrl}/api/access`);
    }
    async discoverSanitized(payload) {
        assertNoVaultInPayload(payload);
        return this.requestJson(`${this.baseUrl}/api/discover`, {
            method: "POST",
            body: JSON.stringify({
                query: payload.query,
                privacyMode: payload.privacyMode ?? "private",
            }),
        });
    }
    async requestJson(url, init) {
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
            return (await res.json());
        }
        finally {
            clearTimeout(timer);
        }
    }
}
