import crypto from "node:crypto";
import type { CatalogAgentSummary } from "../types/scaergus.js";

export const EMBEDDING_DIM = 128;

const DOMAIN_CONCEPTS: ReadonlyArray<readonly string[]> = [
  ["research", "paper", "academic", "citation", "literature", "scholar", "study", "synthesis", "evidence", "report"],
  ["web", "search", "crawl", "scrape", "browse", "url", "extract", "news", "source", "fetch"],
  ["code", "coding", "programming", "typescript", "javascript", "python", "rust", "repo", "git", "refactor", "ide", "debug"],
  ["fullstack", "app", "frontend", "ui", "react", "nextjs", "deploy", "prototype", "builder", "website"],
  ["security", "audit", "vulnerability", "secret", "sast", "exploit", "cve", "phishing", "threat", "static", "review"],
  ["anchor", "rust", "smart", "contract", "program", "cpi", "solidity", "slither", "formal", "verification", "defi", "bug"],
  ["onchain", "wallet", "blockchain", "address", "transaction", "explorer", "rpc", "token", "solana", "spl", "mint", "solscan", "phantom", "portfolio"],
  ["finance", "market", "stock", "equity", "price", "chart", "earnings", "sec", "filing", "valuation", "return", "crypto"],
  ["data", "sql", "analytics", "notebook", "warehouse", "csv", "duckdb", "charting", "bi", "query", "dataset"],
  ["automation", "workflow", "webhook", "trigger", "schedule", "pipeline", "integration", "crm", "zap", "orchestrate"],
  ["browser", "headless", "playwright", "session", "dom", "form", "navigation", "rpa"],
  ["creative", "video", "audio", "voice", "image", "design", "editing", "render", "tts", "media", "slide", "deck"],
  ["marketing", "outbound", "lead", "enrichment", "copywriting", "seo", "campaign", "gtm", "sales", "prospect"],
  ["productivity", "notes", "meeting", "calendar", "email", "inbox", "issue", "project", "workspace", "summary"],
  ["privacy", "redaction", "zero", "retention", "local", "ephemeral", "mask", "pii", "confidential", "selfhosted", "open"],
  ["autonomous", "agent", "background", "swe", "terminal", "cli", "pull", "request"],
];

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "your", "find", "agent", "agents",
  "need", "want", "help", "task", "tool", "can", "use", "using", "about", "what", "which", "best",
]);

function fnv1a32(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function tokenizeText(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/[\s-]+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

export function computeDeterministicEmbedding(text: string): number[] {
  const vec = new Float64Array(EMBEDDING_DIM);
  const tokens = tokenizeText(text);
  if (tokens.length === 0) {
    return Array.from(vec);
  }

  for (let c = 0; c < DOMAIN_CONCEPTS.length; c += 1) {
    const keywords = DOMAIN_CONCEPTS[c]!;
    let hits = 0;
    for (const tok of tokens) {
      if (
        keywords.some(
          (kw) =>
            tok === kw ||
            (tok.length >= 4 && kw.startsWith(tok)) ||
            (kw.length >= 4 && tok.startsWith(kw))
        )
      ) {
        hits += 1;
      }
    }
    if (hits > 0) {
      vec[c * 2] = Math.min(2.5, Math.log1p(hits) * 1.35);
      vec[c * 2 + 1] = Math.min(1.8, (hits / Math.max(4, tokens.length)) * 6.0);
    }
  }

  const bucketSpan = EMBEDDING_DIM - 32;
  const addFeature = (feat: string, weight: number) => {
    const h = fnv1a32(feat);
    const idx = 32 + (h % bucketSpan);
    const sign = (h & 0x10000) !== 0 ? 1 : -1;
    vec[idx] = (vec[idx] ?? 0) + sign * weight;
  };

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i]!;
    addFeature(`u:${tok}`, 1.0);
    if (i + 1 < tokens.length) {
      addFeature(`b:${tok}_${tokens[i + 1]}`, 0.75);
    }
    if (tok.length >= 4) {
      for (let k = 0; k <= tok.length - 4; k += 1) {
        addFeature(`c:${tok.slice(k, k + 4)}`, 0.28);
      }
    }
  }

  let normSq = 0;
  for (let i = 0; i < EMBEDDING_DIM; i += 1) {
    normSq += (vec[i] ?? 0) * (vec[i] ?? 0);
  }
  const norm = Math.sqrt(normSq) || 1;
  const out: number[] = new Array(EMBEDDING_DIM);
  for (let i = 0; i < EMBEDDING_DIM; i += 1) {
    out[i] = Number(((vec[i] ?? 0) / norm).toFixed(6));
  }
  return out;
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i += 1) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    dot += va * vb;
    na += va * va;
    nb += vb * vb;
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function computeCatalogDocumentHash(agent: CatalogAgentSummary): {
  document: string;
  contentHash: string;
  vector: number[];
} {
  const document = [
    agent.name,
    agent.category,
    agent.productType.replace(/_/g, " "),
    agent.summary,
    agent.description,
    agent.capabilities.join(" "),
    agent.useCases.join(" "),
    agent.inputTypes.join(" "),
    agent.outputTypes.join(" "),
  ].join(" ");
  const contentHash = crypto.createHash("sha256").update(document).digest("hex").slice(0, 24);
  return {
    document,
    contentHash,
    vector: computeDeterministicEmbedding(document),
  };
}
