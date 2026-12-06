# Changelog

All notable changes to `scaergus` are documented in this file and published via GitHub Releases and the Atom feed at `/feed.xml`.

## [v1.0.0](https://github.com/scaergus/scaergus/releases/tag/v1.0.0) · 2026-12-04

### Added

- **Scaergus Shield (`src/shield/redactor.ts`):** Deterministic local redaction for API credentials, PEM blocks, Solana 64-byte Base58 keypairs, Solana Base58 wallets and SPL mints, email addresses, Luhn-verified payment cards, formatted phone numbers, IPv4 hosts, custom term presets, and manual text spans, with collision-resistant typed placeholders (`[EMAIL_01]`, `[SECRET_01]`, `[WALLET_01]`), safe HTML restoration, and `assertNoVaultInPayload` outbound serialization checks.
- **Hybrid Discovery (`src/discovery/embeddings.ts`, `src/discovery/rrf.ts`):** Local 128-dimensional L2-normalized semantic embeddings (`scaergus-hybrid-v1-128d`), cosine similarity, and Reciprocal Rank Fusion (`k = 60`) for zero-network catalog ranking.
- **Network & Code Safety (`src/security/ssrf.ts`, `src/security/warden-rules.ts`):** Synchronous and DNS-aware SSRF guards blocking RFC1918, CGNAT, loopback, link-local metadata, and IPv4-mapped IPv6 ranges, plus static Solana Anchor/Rust and smart-contract hazard detectors.
- **Solana Mainnet SPL Entitlements (`src/chain/solana.ts`):** Canonical **Solana Mainnet** (`mainnet-beta`, Chain ID `101`) definitions, read-only JSON-RPC `getAccountInfo` + `getTokenAccountsByOwner` SPL balance reader, exact `bigint` token unit conversion, deterministic software quota tier selection (`PUBLIC`, `NODE`, `NEXUS`, `SOVEREIGN`), and SIWS domain binding verification.
- **Live Platform Client & OpenAPI 3.1 (`src/client/scaergus-client.ts`, `openapi/openapi.v3.1.json`):** Typed read-only client and OpenAPI 3.1.0 specification for public endpoints.
