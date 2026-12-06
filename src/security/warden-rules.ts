export interface StaticSecurityFinding {
  ruleId: string;
  severity: "high" | "medium" | "low";
  summary: string;
  matchSample: string;
}

const CONTRACT_HAZARDS: ReadonlyArray<{
  ruleId: string;
  severity: StaticSecurityFinding["severity"];
  pattern: RegExp;
  summary: string;
}> = [
  {
    ruleId: "ANCHOR_UNCHECKED_ACCOUNT",
    severity: "high",
    pattern: /\b(?:UncheckedAccount|AccountInfo)\s*<\s*'info\s*>/,
    summary: "Ensure raw AccountInfo or UncheckedAccount fields validate owner, PDA seeds, and signer constraints.",
  },
  {
    ruleId: "SOLANA_UNVERIFIED_CPI",
    severity: "high",
    pattern: /\binvoke(?:_signed)?\s*\(/,
    summary: "Verify target program ID against the canonical Solana program key before invoking cross-program instructions.",
  },
  {
    ruleId: "SOL_TX_ORIGIN_AUTH",
    severity: "high",
    pattern: /\btx\.origin\b/,
    summary: "Avoid tx.origin for authorization checks; prefer msg.sender to prevent phishing relay attacks.",
  },
  {
    ruleId: "SOL_DELEGATECALL",
    severity: "high",
    pattern: /\.delegatecall\s*\(/,
    summary: "Verify storage layout compatibility and target mutability on delegatecall targets.",
  },
  {
    ruleId: "SOL_SELFDESTRUCT",
    severity: "medium",
    pattern: /\bselfdestruct\s*\(/,
    summary: "selfdestruct semantics changed after EIP-6780; avoid relying on code deletion.",
  },
  {
    ruleId: "SOL_UNCHECKED_LOW_LEVEL_CALL",
    severity: "medium",
    pattern: /\.call\s*\{[^}]*\}\s*\(/,
    summary: "Ensure low-level call boolean return values and reentrancy locks are enforced.",
  },
];

export function scanCodeHazards(source: string): StaticSecurityFinding[] {
  const findings: StaticSecurityFinding[] = [];
  for (const rule of CONTRACT_HAZARDS) {
    const m = rule.pattern.exec(source);
    if (m) {
      findings.push({
        ruleId: rule.ruleId,
        severity: rule.severity,
        summary: rule.summary,
        matchSample: m[0],
      });
    }
  }
  return findings;
}
