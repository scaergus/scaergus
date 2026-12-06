export declare function isBlockedIpv4(ip: string): boolean;
export declare function isBlockedIpv6(rawHost: string): boolean;
export interface SafeUrlValidationResult {
    ok: boolean;
    normalizedUrl?: string;
    hostname?: string;
    reason?: string;
}
export declare function validatePublicHttpUrlSync(input: string, options?: {
    requireHttps?: boolean;
}): SafeUrlValidationResult;
