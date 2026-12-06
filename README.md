# scaergus

**Find your agent. Keep your privacy.**

`scaergus` is the core TypeScript SDK and protocol specification for **Scaergus** on **Solana Mainnet** (`mainnet-beta`, Chain ID `101`).

- **Live Platform:** [https://scaergus.xyz](https://scaergus.xyz)
- **Protocol Docs:** [https://scaergus.xyz/docs](https://scaergus.xyz/docs)
- **OpenAPI 3.1 Spec:** [https://scaergus.xyz/openapi.json](https://scaergus.xyz/openapi.json) (`./openapi/openapi.v3.1.json`)
- **Changelog & Atom Feed:** [https://scaergus.xyz/changelog](https://scaergus.xyz/changelog) · [https://scaergus.xyz/feed.xml](https://scaergus.xyz/feed.xml)
- **Companion MCP Server:** [`scaergus/scaergus-mcp`](https://github.com/scaergus/scaergus-mcp)
- **SPL Token Mint (`$SCAGUS`):** `45aY2WWGwmFDjLZ5bAoZzzopJGLLbxiQbbQ4FGjUpump` · [Solscan](https://solscan.io/token/45aY2WWGwmFDjLZ5bAoZzzopJGLLbxiQbbQ4FGjUpump) · [Buy on Pump.fun](https://pump.fun/coin/45aY2WWGwmFDjLZ5bAoZzzopJGLLbxiQbbQ4FGjUpump)
- **X:** [@scaergus](https://x.com/scaergus)

## Installation

Install directly from the official GitHub repository:

```bash
npm install github:scaergus/scaergus
```

Or clone and build locally from source:

```bash
git clone https://github.com/scaergus/scaergus.git
cd scaergus
npm install
npm run build
npm test
```

## Architecture & Modules

- **`src/shield/redactor.ts`** · Browser-safe **Scaergus Shield** engine for deterministic PII, API credential, PEM key, Solana 64-byte keypair, Solana Base58 wallet and mint, Luhn card, phone, IPv4, custom preset, and manual range masking, plus local placeholder restoration and `assertNoVaultInPayload`.
- **`src/discovery/embeddings.ts` & `src/discovery/rrf.ts`** · 128-dimensional local semantic concept and FNV-1a signed feature-hashing embeddings (`scaergus-hybrid-v1-128d`) paired with Reciprocal Rank Fusion (`k = 60`).
- **`src/security/ssrf.ts` & `src/security/warden-rules.ts`** · SSRF boundary validators blocking private, loopback, link-local, CGNAT, and cloud metadata hosts, plus static Solana Anchor/Rust and smart-contract hazard rules.
- **`src/chain/solana.ts`** · **Solana Mainnet** (`mainnet-beta`, `https://solana-rpc.publicnode.com`, [Solscan](https://solscan.io)) descriptors, JSON-RPC SPL balance reader, exact `bigint` unit conversion, SIWS domain verification, and software quota tier selection (`PUBLIC`, `NODE`, `NEXUS`, `SOVEREIGN`).
- **`src/client/scaergus-client.ts`** · Typed HTTP client for querying `/api/agents`, `/api/discover`, and `/api/access`.
- **`openapi/openapi.v3.1.json`** · OpenAPI 3.1.0 schema matching live public endpoints at `/openapi.json`.

## Quick Example

```typescript
import {
  runShieldScan,
  restorePlaceholdersText,
  assertNoVaultInPayload,
  selectTierForRawBalance,
  wholeTokensToRawUnits,
} from "scaergus-sdk";

const scan = runShieldScan(
  "Rotate leaked key sk-proj-9A8b7C6d5E4f3G2h1I0jKlMn for ops@scaergus.xyz"
);

// Sanitized text: "Rotate leaked key [SECRET_01] for [EMAIL_01]"
assertNoVaultInPayload({ prompt: scan.sanitizedText });

const reply = "Rotated [SECRET_01] and alerted [EMAIL_01].";
const restored = restorePlaceholdersText(reply, scan.vaultMap);

const tier = selectTierForRawBalance(wholeTokensToRawUnits(500_000n, 6), 6);
// tier.tierKey === "NEXUS"
```

## License

MIT · see [`LICENSE`](./LICENSE) and [`SECURITY.md`](./SECURITY.md).
