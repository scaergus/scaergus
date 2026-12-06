import type { AccessTierSpec } from "../types/scaergus.js";
export declare const SOLANA_MAINNET: {
    readonly chainId: 101;
    readonly cluster: "mainnet-beta";
    readonly name: "Solana Mainnet";
    readonly nativeSymbol: "SOL";
    readonly decimals: 9;
    readonly rpcUrl: "https://solana-rpc.publicnode.com";
    readonly fallbackRpcUrl: "https://api.mainnet-beta.solana.com";
    readonly explorerUrl: "https://solscan.io";
};
export declare const SCAERGUS_TOKEN_CONFIG: {
    readonly symbol: "SCAGUS";
    readonly decimals: 6;
    readonly chainId: 101;
    readonly cluster: "mainnet-beta";
    readonly mintAddress: "";
};
export declare const DEFAULT_SCAERGUS_TIERS: ReadonlyArray<AccessTierSpec>;
export declare function decodeBase58(input: string): Uint8Array;
export declare function isValidSolanaAddress(address: string): boolean;
export declare function wholeTokensToRawUnits(wholeTokens: bigint, decimals: number): bigint;
export declare function formatUnitsExact(rawBalance: bigint, decimals: number): string;
export declare function selectTierForRawBalance(rawBalance: bigint, decimals: number, tiers?: ReadonlyArray<AccessTierSpec>): AccessTierSpec;
export interface OnchainSplBalanceResult {
    ok: boolean;
    rawBalance: bigint;
    formattedBalance: string;
    decimals: number;
    tier: AccessTierSpec;
    mintExists: boolean;
    error?: string;
}
export declare function readSolanaSplBalance(params: {
    walletAddress: string;
    mintAddress: string;
    rpcUrl?: string;
    decimals?: number;
    timeoutMs?: number;
}): Promise<OnchainSplBalanceResult>;
export declare const ALLOWED_SIWS_CLUSTERS: Set<string>;
export declare function verifySiwsDomainBinding(params: {
    messageDomain: string;
    messageUri: string;
    expectedOrigin: string;
    cluster: string;
}): {
    ok: boolean;
    reason?: string;
};
