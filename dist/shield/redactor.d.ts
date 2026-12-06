import type { ShieldScanOptions, ShieldScanResult } from "../types/scaergus.js";
export declare function passesLuhn(digitsOnly: string): boolean;
export declare function runShieldScan(text: string, options?: ShieldScanOptions): ShieldScanResult;
export declare function escapeHtml(unsafe: string): string;
export declare function restorePlaceholdersText(textWithPlaceholders: string, vaultMap: Readonly<Record<string, string>>): {
    restoredText: string;
    restoredCount: number;
};
export declare function restorePlaceholdersSafeHtml(textWithPlaceholders: string, vaultMap: Readonly<Record<string, string>>): string;
export declare function assertNoVaultInPayload(payload: Record<string, unknown>): void;
