import { z } from "zod";
export type ShieldCategory = "secret" | "wallet" | "email" | "payment_card" | "phone" | "ip_address" | "custom" | "manual" | "person_hint";
export interface CustomShieldPreset {
    id: string;
    name: string;
    placeholderPrefix: string;
    terms: string[];
}
export interface DetectedSpan {
    id: string;
    start: number;
    end: number;
    rawValue: string;
    category: ShieldCategory;
    placeholder: string;
    enabled: boolean;
    source: "deterministic" | "heuristic_local" | "custom_preset" | "manual";
}
export interface ManualSpanInput {
    id: string;
    start: number;
    end: number;
    category?: ShieldCategory;
}
export interface ShieldScanOptions {
    disabledSpanIds?: ReadonlySet<string>;
    manualSpans?: ReadonlyArray<ManualSpanInput>;
    customPresets?: ReadonlyArray<CustomShieldPreset>;
    enableLocalNameHints?: boolean;
    targetAgentKey?: string | null;
}
export interface ShieldWarning {
    code: "UNMASKED_SECRET" | "UNMASKED_PII" | "ONCHAIN_ADDRESS_MASKED" | "SEED_PHRASE_SUSPECTED";
    severity: "high" | "medium";
    message: string;
}
export interface ShieldScanResult {
    originalLength: number;
    sanitizedText: string;
    spans: DetectedSpan[];
    vaultMap: Record<string, string>;
    warnings: ShieldWarning[];
    activeRedactionCount: number;
    residualSensitiveCount: number;
}
export type AccessTierKey = "PUBLIC" | "NODE" | "NEXUS" | "SOVEREIGN";
export interface AccessTierSpec {
    tierKey: AccessTierKey;
    displayName: string;
    minTokensWhole: number;
    dailyDiscoveryLimit: number;
    dailyExecutionLimit: number;
    maxContextTokens: number;
    rankOrder: number;
}
export interface CatalogAgentSummary {
    id: string;
    slug: string;
    name: string;
    category: string;
    productType: string;
    summary: string;
    description: string;
    capabilities: string[];
    useCases: string[];
    inputTypes: string[];
    outputTypes: string[];
    officialUrl: string;
    privacyPolicyUrl: string | null;
}
export declare const DiscoveryQuerySchema: z.ZodObject<{
    query: z.ZodString;
    privacyMode: z.ZodDefault<z.ZodEnum<["private", "standard"]>>;
    category: z.ZodOptional<z.ZodString>;
    requireSelfHostable: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    query: string;
    privacyMode: "private" | "standard";
    category?: string | undefined;
    requireSelfHostable?: boolean | undefined;
}, {
    query: string;
    privacyMode?: "private" | "standard" | undefined;
    category?: string | undefined;
    requireSelfHostable?: boolean | undefined;
}>;
export type DiscoveryQueryInput = z.infer<typeof DiscoveryQuerySchema>;
