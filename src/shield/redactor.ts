import type {
  DetectedSpan,
  ShieldCategory,
  ShieldScanOptions,
  ShieldScanResult,
  ShieldWarning,
} from "../types/scaergus.js";

const CATEGORY_PRIORITY: Record<ShieldCategory, number> = {
  manual: 100,
  secret: 95,
  payment_card: 90,
  wallet: 85,
  email: 80,
  phone: 70,
  ip_address: 65,
  custom: 60,
  person_hint: 40,
};

const PLACEHOLDER_PREFIX: Record<ShieldCategory, string> = {
  secret: "SECRET",
  wallet: "WALLET",
  email: "EMAIL",
  payment_card: "CARD",
  phone: "PHONE",
  ip_address: "IP",
  custom: "TERM",
  manual: "REDACTED",
  person_hint: "PERSON",
};

export function passesLuhn(digitsOnly: string): boolean {
  if (digitsOnly.length < 13 || digitsOnly.length > 19) return false;
  if (/^(\d)\1+$/.test(digitsOnly)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digitsOnly.length - 1; i >= 0; i -= 1) {
    let digit = digitsOnly.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) return false;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

interface RawCandidate {
  start: number;
  end: number;
  rawValue: string;
  category: ShieldCategory;
  source: DetectedSpan["source"];
  priority: number;
  customPrefix?: string;
}

function collectDeterministicCandidates(
  text: string,
  options?: ShieldScanOptions
): RawCandidate[] {
  const candidates: RawCandidate[] = [];

  const addRegexMatches = (
    re: RegExp,
    category: ShieldCategory,
    source: DetectedSpan["source"],
    filterFn?: (matchText: string, index: number) => boolean
  ) => {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const val = m[0];
      const idx = m.index;
      if (!val) continue;
      if (filterFn && !filterFn(val, idx)) continue;
      candidates.push({
        start: idx,
        end: idx + val.length,
        rawValue: val,
        category,
        source,
        priority: CATEGORY_PRIORITY[category],
      });
    }
  };

  addRegexMatches(
    /-{5}BEGIN [A-Z ]*PRIVATE KEY-{5}[\s\S]*?-{5}END [A-Z ]*PRIVATE KEY-{5}/g,
    "secret",
    "deterministic"
  );
  addRegexMatches(
    /\b(?:sk-(?:proj-|ant-|or-v1-|live-|test-)?[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{24,}|github_pat_[A-Za-z0-9_]{24,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{16,}|eyJ[A-Za-z0-9_-]{12,}\.eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,})\b/g,
    "secret",
    "deterministic"
  );
  addRegexMatches(/\b(?:0x)?[a-fA-F0-9]{64}\b/g, "secret", "deterministic");
  addRegexMatches(/\b[1-9A-HJ-NP-Za-km-z]{85,90}\b/g, "secret", "deterministic");
  addRegexMatches(/\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g, "wallet", "deterministic");
  addRegexMatches(/\b0x[a-fA-F0-9]{40}\b/g, "wallet", "deterministic");
  addRegexMatches(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g,
    "email",
    "deterministic"
  );
  addRegexMatches(
    /\b(?:\d[ -]*?){13,19}\b/g,
    "payment_card",
    "deterministic",
    (val) => passesLuhn(val.replace(/\D/g, ""))
  );
  addRegexMatches(
    /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{3}[\s.-])\d{3}[\s.-]\d{4}\b/g,
    "phone",
    "deterministic",
    (val) => {
      const digits = val.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }
  );
  addRegexMatches(
    /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
    "ip_address",
    "deterministic"
  );

  for (const preset of options?.customPresets ?? []) {
    const cleanPrefix =
      (preset.placeholderPrefix || "CUSTOM")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 12) || "CUSTOM";
    for (const rawTerm of preset.terms) {
      const term = rawTerm.trim();
      if (term.length < 2) continue;
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(escaped, "gi");
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        candidates.push({
          start: m.index,
          end: m.index + m[0].length,
          rawValue: m[0],
          category: "custom",
          source: "custom_preset",
          priority: CATEGORY_PRIORITY.custom,
          customPrefix: cleanPrefix,
        });
      }
    }
  }

  if (options?.enableLocalNameHints !== false) {
    const cueRegex =
      /\b(?:my name is|i am|contact|client|founder|ceo|patient|employee|prepared for|from)\s+([A-Z][a-z]{1,20}(?:\s+[A-Z][a-z]{1,22}){1,2})\b/g;
    let m: RegExpExecArray | null;
    while ((m = cueRegex.exec(text)) !== null) {
      const full = m[0];
      const namePart = m[1];
      if (!namePart) continue;
      const offsetInMatch = full.lastIndexOf(namePart);
      const start = m.index + offsetInMatch;
      candidates.push({
        start,
        end: start + namePart.length,
        rawValue: namePart,
        category: "person_hint",
        source: "heuristic_local",
        priority: CATEGORY_PRIORITY.person_hint,
      });
    }
  }

  for (const man of options?.manualSpans ?? []) {
    const s = Math.max(0, Math.min(text.length, Math.floor(man.start)));
    const e = Math.max(0, Math.min(text.length, Math.floor(man.end)));
    if (e <= s) continue;
    const slice = text.slice(s, e);
    if (!slice.trim()) continue;
    const cat = man.category ?? "manual";
    candidates.push({
      start: s,
      end: e,
      rawValue: slice,
      category: cat,
      source: "manual",
      priority: CATEGORY_PRIORITY.manual,
    });
  }

  return candidates;
}

function resolveOverlaps(candidates: RawCandidate[]): RawCandidate[] {
  const sorted = [...candidates].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: RawCandidate[] = [];
  for (const cand of sorted) {
    const overlapsExisting = accepted.some(
      (ex) => cand.start < ex.end && cand.end > ex.start
    );
    if (!overlapsExisting) {
      accepted.push(cand);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

export function runShieldScan(
  text: string,
  options?: ShieldScanOptions
): ShieldScanResult {
  const rawCandidates = collectDeterministicCandidates(text, options);
  const nonOverlapping = resolveOverlaps(rawCandidates);

  const valueToPlaceholder = new Map<string, string>();
  const prefixCounters = new Map<string, number>();

  const allocatePlaceholder = (prefix: string, normalizedValue: string): string => {
    const key = `${prefix}::${normalizedValue}`;
    const existing = valueToPlaceholder.get(key);
    if (existing) return existing;

    let idx = (prefixCounters.get(prefix) ?? 0) + 1;
    let candidate = `[${prefix}_${String(idx).padStart(2, "0")}]`;
    while (text.includes(candidate)) {
      idx += 1;
      candidate = `[${prefix}_${String(idx).padStart(2, "0")}]`;
    }
    prefixCounters.set(prefix, idx);
    valueToPlaceholder.set(key, candidate);
    return candidate;
  };

  const disabledSet = options?.disabledSpanIds ?? new Set<string>();
  const spans: DetectedSpan[] = nonOverlapping.map((cand) => {
    const prefix = cand.customPrefix ?? PLACEHOLDER_PREFIX[cand.category];
    const normVal =
      cand.category === "email"
        ? cand.rawValue.toLowerCase()
        : cand.category === "wallet" && cand.rawValue.startsWith("0x")
          ? cand.rawValue.toLowerCase()
          : cand.rawValue;
    const placeholder = allocatePlaceholder(prefix, normVal);
    const spanId = `span_${cand.start}_${cand.end}_${cand.category}`;
    return {
      id: spanId,
      start: cand.start,
      end: cand.end,
      rawValue: cand.rawValue,
      category: cand.category,
      placeholder,
      enabled: !disabledSet.has(spanId),
      source: cand.source,
    };
  });

  const vaultMap: Record<string, string> = {};
  let cursor = 0;
  const outParts: string[] = [];
  let activeRedactionCount = 0;
  let residualSensitiveCount = 0;

  for (const sp of spans) {
    outParts.push(text.slice(cursor, sp.start));
    if (sp.enabled) {
      outParts.push(sp.placeholder);
      vaultMap[sp.placeholder] = sp.rawValue;
      activeRedactionCount += 1;
    } else {
      outParts.push(sp.rawValue);
      if (sp.category !== "person_hint") {
        residualSensitiveCount += 1;
      }
    }
    cursor = sp.end;
  }
  outParts.push(text.slice(cursor));
  const sanitizedText = outParts.join("");

  const warnings: ShieldWarning[] = [];
  if (spans.some((s) => !s.enabled && s.category === "secret")) {
    warnings.push({
      code: "UNMASKED_SECRET",
      severity: "high",
      message: "An API key or private credential span is currently unmasked and will be transmitted if submitted.",
    });
  }

  if (
    spans.some(
      (s) =>
        !s.enabled &&
        (s.category === "email" || s.category === "phone" || s.category === "payment_card")
    )
  ) {
    warnings.push({
      code: "UNMASKED_PII",
      severity: "medium",
      message: "Personal contact or card details remain unmasked in the outbound payload.",
    });
  }

  if (
    options?.targetAgentKey === "spectre" &&
    spans.some((s) => s.enabled && s.category === "wallet")
  ) {
    warnings.push({
      code: "ONCHAIN_ADDRESS_MASKED",
      severity: "medium",
      message: "Masking the target Solana address prevents Spectre from querying public RPC state. Unmask only the public address you intend to inspect.",
    });
  }

  const lowerWords = text.trim().split(/\s+/);
  if (
    lowerWords.length >= 12 &&
    lowerWords.slice(0, 12).every((w) => /^[a-z]{3,8}$/.test(w))
  ) {
    warnings.push({
      code: "SEED_PHRASE_SUSPECTED",
      severity: "high",
      message: "Input resembles a mnemonic seed phrase. Never submit seed phrases or recovery words to any agent.",
    });
  }

  return {
    originalLength: text.length,
    sanitizedText,
    spans,
    vaultMap,
    warnings,
    activeRedactionCount,
    residualSensitiveCount,
  };
}

export function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function restorePlaceholdersText(
  textWithPlaceholders: string,
  vaultMap: Readonly<Record<string, string>>
): { restoredText: string; restoredCount: number } {
  let restoredCount = 0;
  const keys = Object.keys(vaultMap);
  if (keys.length === 0) {
    return { restoredText: textWithPlaceholders, restoredCount: 0 };
  }

  const pattern = new RegExp(
    keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
    "g"
  );

  const restoredText = textWithPlaceholders.replace(pattern, (matched) => {
    const val = vaultMap[matched];
    if (val !== undefined) {
      restoredCount += 1;
      return val;
    }
    return matched;
  });

  return { restoredText, restoredCount };
}

export function restorePlaceholdersSafeHtml(
  textWithPlaceholders: string,
  vaultMap: Readonly<Record<string, string>>
): string {
  const safeBase = escapeHtml(textWithPlaceholders);
  const keys = Object.keys(vaultMap);
  if (keys.length === 0) return safeBase;

  const pattern = new RegExp(
    keys.map((k) => escapeHtml(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
    "g"
  );

  return safeBase.replace(pattern, (matched) => {
    const raw = vaultMap[matched];
    if (raw === undefined) return matched;
    return `<mark data-restored="true">${escapeHtml(raw)}</mark>`;
  });
}

export function assertNoVaultInPayload(payload: Record<string, unknown>): void {
  const forbiddenKeys = ["vaultMap", "redactionMap", "rawText", "originalText"];
  for (const key of forbiddenKeys) {
    if (key in payload && payload[key] !== undefined) {
      throw new Error(`Security boundary violation: ${key} must never be transmitted.`);
    }
  }
}
