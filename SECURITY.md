# Security Policy

## Supported Versions

- `1.0.x` · Actively supported security updates

## Reporting a Vulnerability

Please report security vulnerabilities privately through GitHub Security Advisories rather than public issues:

- **Advisory Portal:** [https://github.com/scaergus/scaergus/security/advisories/new](https://github.com/scaergus/scaergus/security/advisories/new)
- **Canonical Security Manifest:** [https://scaergus.xyz/.well-known/security.txt](https://scaergus.xyz/.well-known/security.txt)

## Scope

- Browser-local redaction and placeholder restoration (`src/shield/redactor.ts`)
- Outbound vault leakage guards (`assertNoVaultInPayload`)
- SSRF private/loopback/metadata URL blocking (`src/security/ssrf.ts`)
- SIWS origin/domain verification and Solana Mainnet (`mainnet-beta`, Chain ID `101`) SPL RPC balance checks (`src/chain/solana.ts`)

Please allow up to 72 hours for initial triage and verification.
