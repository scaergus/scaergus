export interface StaticSecurityFinding {
    ruleId: string;
    severity: "high" | "medium" | "low";
    summary: string;
    matchSample: string;
}
export declare function scanCodeHazards(source: string): StaticSecurityFinding[];
