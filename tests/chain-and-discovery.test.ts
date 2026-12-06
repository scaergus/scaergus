import { describe, expect, it } from "vitest";
import {
  computeDeterministicEmbedding,
  cosineSimilarity,
  DEFAULT_SCAERGUS_TIERS,
  EMBEDDING_DIM,
  formatUnitsExact,
  fuseRankingsRrf,
  isValidSolanaAddress,
  SOLANA_MAINNET,
  selectTierForRawBalance,
  ScaergusClient,
  verifySiwsDomainBinding,
  wholeTokensToRawUnits,
} from "../src/index.js";

describe("Hybrid 128d discovery, RRF fusion, and Solana Mainnet SPL tiers", () => {
  it("clusters Anchor/Rust security queries near smart contract auditors and fuses RRF lists", () => {
    const q = computeDeterministicEmbedding("audit anchor rust program for cpi vulnerability");
    const secDoc = computeDeterministicEmbedding("Static Anchor Rust vulnerability analyzer for smart contracts");
    const videoDoc = computeDeterministicEmbedding("Generate voiceovers and edit marketing video reels");

    expect(q).toHaveLength(EMBEDDING_DIM);
    expect(cosineSimilarity(q, secDoc)).toBeGreaterThan(cosineSimilarity(q, videoDoc));

    const fused = fuseRankingsRrf([
      ["warden", "snyk", "semgrep"],
      ["snyk", "warden", "scout"],
    ]);
    expect(fused[0]?.id).toBe("snyk");
  });

  it("evaluates exact bigint tier boundaries and SIWS bindings on Solana Mainnet (101)", () => {
    expect(SOLANA_MAINNET.chainId).toBe(101);
    expect(SOLANA_MAINNET.cluster).toBe("mainnet-beta");
    expect(isValidSolanaAddress("So11111111111111111111111111111111111111112")).toBe(true);

    const nodeMin = wholeTokensToRawUnits(300_000n, 6);
    const sovMin = wholeTokensToRawUnits(1_000_000n, 6);
    expect(selectTierForRawBalance(nodeMin - 1n, 6, DEFAULT_SCAERGUS_TIERS).tierKey).toBe("PUBLIC");
    expect(selectTierForRawBalance(nodeMin, 6, DEFAULT_SCAERGUS_TIERS).tierKey).toBe("NODE");
    expect(selectTierForRawBalance(sovMin, 6, DEFAULT_SCAERGUS_TIERS).tierKey).toBe("SOVEREIGN");
    expect(formatUnitsExact(wholeTokensToRawUnits(12_500n, 6), 6)).toBe("12500");

    expect(
      verifySiwsDomainBinding({
        messageDomain: "scaergus.xyz",
        messageUri: "https://scaergus.xyz/app/access",
        expectedOrigin: "https://scaergus.xyz",
        cluster: "mainnet-beta",
      }).ok
    ).toBe(true);
  });

  it("prevents ScaergusClient from transmitting accidental vaultMap properties", async () => {
    const client = new ScaergusClient({
      fetchImpl: async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    });
    await expect(
      client.discoverSanitized({
        query: "Find [EMAIL_01]",
        vaultMap: { "[EMAIL_01]": "ops@scaergus.xyz" },
      } as unknown as { query: string })
    ).rejects.toThrow(/Security boundary violation/);
  });
});
