import type { AccessTierSpec } from "../types/scaergus.js";

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_MAP = new Map<string, number>(
  Array.from(BASE58_ALPHABET).map((ch, idx) => [ch, idx])
);

export const SOLANA_MAINNET = {
  chainId: 101,
  cluster: "mainnet-beta",
  name: "Solana Mainnet",
  nativeSymbol: "SOL",
  decimals: 9,
  rpcUrl: "https://solana-rpc.publicnode.com",
  fallbackRpcUrl: "https://api.mainnet-beta.solana.com",
  explorerUrl: "https://solscan.io",
} as const;

export const SCAERGUS_TOKEN_CONFIG = {
  symbol: "SCAGUS",
  decimals: 6,
  chainId: SOLANA_MAINNET.chainId,
  cluster: SOLANA_MAINNET.cluster,
  mintAddress: "",
} as const;

export const DEFAULT_SCAERGUS_TIERS: ReadonlyArray<AccessTierSpec> = [
  {
    tierKey: "PUBLIC",
    displayName: "Public Baseline",
    minTokensWhole: 0,
    dailyDiscoveryLimit: 5,
    dailyExecutionLimit: 2,
    maxContextTokens: 2400,
    rankOrder: 0,
  },
  {
    tierKey: "NODE",
    displayName: "Node",
    minTokensWhole: 300_000,
    dailyDiscoveryLimit: 25,
    dailyExecutionLimit: 10,
    maxContextTokens: 4000,
    rankOrder: 1,
  },
  {
    tierKey: "NEXUS",
    displayName: "Nexus",
    minTokensWhole: 500_000,
    dailyDiscoveryLimit: 75,
    dailyExecutionLimit: 25,
    maxContextTokens: 8000,
    rankOrder: 2,
  },
  {
    tierKey: "SOVEREIGN",
    displayName: "Sovereign",
    minTokensWhole: 1_000_000,
    dailyDiscoveryLimit: 200,
    dailyExecutionLimit: 60,
    maxContextTokens: 12000,
    rankOrder: 3,
  },
];

export function decodeBase58(input: string): Uint8Array {
  const str = input.trim();
  if (!str) return new Uint8Array(0);
  const bytes: number[] = [0];
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i]!;
    const val = BASE58_MAP.get(ch);
    if (val === undefined) throw new Error(`Invalid Base58 char: ${ch}`);
    let carry = val;
    for (let j = 0; j < bytes.length; j += 1) {
      carry += bytes[j]! * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  let leadingZeros = 0;
  while (leadingZeros < str.length && str[leadingZeros] === "1") {
    leadingZeros += 1;
  }
  const out = new Uint8Array(leadingZeros + (bytes.length === 1 && bytes[0] === 0 ? 0 : bytes.length));
  if (!(bytes.length === 1 && bytes[0] === 0)) {
    for (let i = 0; i < bytes.length; i += 1) {
      out[leadingZeros + i] = bytes[bytes.length - 1 - i]!;
    }
  }
  return out;
}

export function isValidSolanaAddress(address: string): boolean {
  const clean = address.trim();
  if (clean.length < 32 || clean.length > 44) return false;
  try {
    return decodeBase58(clean).length === 32;
  } catch {
    return false;
  }
}

export function wholeTokensToRawUnits(wholeTokens: bigint, decimals: number): bigint {
  if (decimals < 0 || decimals > 18 || !Number.isInteger(decimals)) {
    throw new Error(`Invalid token decimals: ${decimals}`);
  }
  return wholeTokens * 10n ** BigInt(decimals);
}

export function formatUnitsExact(rawBalance: bigint, decimals: number): string {
  if (decimals === 0) return rawBalance.toString();
  const base = 10n ** BigInt(decimals);
  const whole = rawBalance / base;
  const fraction = rawBalance % base;
  if (fraction === 0n) return whole.toString();
  const fracStr = fraction.toString().padStart(decimals, "0").replace(/0+$/, "");
  return `${whole.toString()}.${fracStr}`;
}

export function selectTierForRawBalance(
  rawBalance: bigint,
  decimals: number,
  tiers: ReadonlyArray<AccessTierSpec> = DEFAULT_SCAERGUS_TIERS
): AccessTierSpec {
  const sorted = [...tiers].sort((a, b) => a.rankOrder - b.rankOrder);
  let matched = sorted[0]!;
  for (const tier of sorted) {
    const requiredRaw = wholeTokensToRawUnits(BigInt(tier.minTokensWhole), decimals);
    if (rawBalance >= requiredRaw) {
      matched = tier;
    }
  }
  return matched;
}

export interface OnchainSplBalanceResult {
  ok: boolean;
  rawBalance: bigint;
  formattedBalance: string;
  decimals: number;
  tier: AccessTierSpec;
  mintExists: boolean;
  error?: string;
}

export async function readSolanaSplBalance(params: {
  walletAddress: string;
  mintAddress: string;
  rpcUrl?: string;
  decimals?: number;
  timeoutMs?: number;
}): Promise<OnchainSplBalanceResult> {
  const fallbackDecimals = params.decimals ?? 6;
  const rpcUrl = params.rpcUrl ?? SOLANA_MAINNET.rpcUrl;
  const fallbackTier = DEFAULT_SCAERGUS_TIERS[0]!;

  if (!isValidSolanaAddress(params.walletAddress) || !isValidSolanaAddress(params.mintAddress)) {
    return {
      ok: false,
      rawBalance: 0n,
      formattedBalance: "0",
      decimals: fallbackDecimals,
      tier: fallbackTier,
      mintExists: false,
      error: "Invalid Base58 Solana wallet or SPL mint address",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 6000);
  try {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify([
        {
          jsonrpc: "2.0",
          id: 1,
          method: "getAccountInfo",
          params: [params.mintAddress.trim(), { encoding: "jsonParsed", commitment: "confirmed" }],
        },
        {
          jsonrpc: "2.0",
          id: 2,
          method: "getTokenAccountsByOwner",
          params: [
            params.walletAddress.trim(),
            { mint: params.mintAddress.trim() },
            { encoding: "jsonParsed", commitment: "confirmed" },
          ],
        },
      ]),
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const batch = (await res.json()) as Array<{
      id: number;
      result?: { value?: unknown };
      error?: { message?: string };
    }>;

    const mintRes = batch.find((x) => x.id === 1);
    const acctsRes = batch.find((x) => x.id === 2);
    if (mintRes?.error) throw new Error(mintRes.error.message || "RPC mint error");
    if (acctsRes?.error) throw new Error(acctsRes.error.message || "RPC token accounts error");

    const mintVal = mintRes?.result?.value as
      | { data?: { parsed?: { type?: string; info?: { decimals?: number } } } }
      | null
      | undefined;
    if (!mintVal) {
      return {
        ok: false,
        rawBalance: 0n,
        formattedBalance: "0",
        decimals: fallbackDecimals,
        tier: fallbackTier,
        mintExists: false,
        error: "Target SPL token mint does not exist on Solana Mainnet",
      };
    }

    const parsedDecimals = mintVal.data?.parsed?.info?.decimals;
    const decimals =
      typeof parsedDecimals === "number" && Number.isInteger(parsedDecimals)
        ? parsedDecimals
        : fallbackDecimals;

    const accounts = (acctsRes?.result?.value ?? []) as Array<{
      account?: { data?: { parsed?: { info?: { tokenAmount?: { amount?: string } } } } };
    }>;
    let rawBalance = 0n;
    for (const item of accounts) {
      const amt = item.account?.data?.parsed?.info?.tokenAmount?.amount;
      if (typeof amt === "string" && /^\d+$/.test(amt)) {
        rawBalance += BigInt(amt);
      }
    }

    return {
      ok: true,
      rawBalance,
      formattedBalance: formatUnitsExact(rawBalance, decimals),
      decimals,
      tier: selectTierForRawBalance(rawBalance, decimals),
      mintExists: true,
    };
  } catch (err) {
    return {
      ok: false,
      rawBalance: 0n,
      formattedBalance: "0",
      decimals: fallbackDecimals,
      tier: fallbackTier,
      mintExists: false,
      error: err instanceof Error ? err.message : "Solana Mainnet RPC call failed",
    };
  } finally {
    clearTimeout(timer);
  }
}

export const ALLOWED_SIWS_CLUSTERS = new Set<string>(["mainnet-beta", "solana:mainnet"]);

export function verifySiwsDomainBinding(params: {
  messageDomain: string;
  messageUri: string;
  expectedOrigin: string;
  cluster: string;
}): { ok: boolean; reason?: string } {
  let expectedUrl: URL;
  let msgUrl: URL;
  try {
    expectedUrl = new URL(params.expectedOrigin);
    msgUrl = new URL(params.messageUri);
  } catch {
    return { ok: false, reason: "Invalid URI or expected origin" };
  }

  if (params.messageDomain.toLowerCase() !== expectedUrl.host.toLowerCase()) {
    return { ok: false, reason: "SIWS domain mismatch against expected host" };
  }
  if (msgUrl.origin.toLowerCase() !== expectedUrl.origin.toLowerCase()) {
    return { ok: false, reason: "SIWS URI origin mismatch" };
  }
  if (!ALLOWED_SIWS_CLUSTERS.has(params.cluster)) {
    return { ok: false, reason: `Unsupported SIWS Solana cluster: ${params.cluster}` };
  }
  return { ok: true };
}
