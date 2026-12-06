import { describe, expect, it } from "vitest";
import {
  assertNoVaultInPayload,
  restorePlaceholdersSafeHtml,
  restorePlaceholdersText,
  runShieldScan,
  scanCodeHazards,
  validatePublicHttpUrlSync,
} from "../src/index.js";

describe("Scaergus Shield redaction and SSRF/Warden security primitives", () => {
  it("masks secrets, emails, wallets, and phones with deduplicated typed placeholders", () => {
    const input =
      "Contact ops@scaergus.xyz and ops@scaergus.xyz regarding key sk-proj-9A8b7C6d5E4f3G2h1I0jKlMn and wallet 0x71C7656EC7ab88b098defB751B7401B5f6d8976F on +1 (415) 555-2671.";
    const res = runShieldScan(input);

    expect(res.sanitizedText).not.toContain("ops@scaergus.xyz");
    expect(res.sanitizedText).not.toContain("sk-proj-9A8b7C6d5E4f3G2h1I0jKlMn");
    expect(res.sanitizedText).not.toContain("0x71C7656EC7ab88b098defB751B7401B5f6d8976F");
    expect(res.sanitizedText).toContain("[EMAIL_01]");
    expect(res.sanitizedText).toContain("[SECRET_01]");
    expect(res.sanitizedText).toContain("[WALLET_01]");
    expect(res.sanitizedText).toContain("[PHONE_01]");

    const restored = restorePlaceholdersText(res.sanitizedText, res.vaultMap);
    expect(restored.restoredText).toBe(input);
    expect(restored.restoredCount).toBe(5);
  });

  it("escapes HTML when rendering restored values and blocks vaultMap leakage", () => {
    const scan = runShieldScan("Send alert to ops@scaergus.xyz");
    const html = restorePlaceholdersSafeHtml(
      "<script>alert(1)</script> Notified [EMAIL_01]",
      scan.vaultMap
    );
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain('<mark data-restored="true">ops@scaergus.xyz</mark>');

    expect(() =>
      assertNoVaultInPayload({ prompt: scan.sanitizedText, vaultMap: scan.vaultMap })
    ).toThrow(/Security boundary violation/);
  });

  it("blocks private, loopback, metadata, and non-standard port URLs", () => {
    expect(validatePublicHttpUrlSync("https://scaergus.xyz/privacy").ok).toBe(true);
    expect(validatePublicHttpUrlSync("http://127.0.0.1/admin").ok).toBe(false);
    expect(validatePublicHttpUrlSync("http://169.254.169.254/latest/meta-data/").ok).toBe(false);
    expect(validatePublicHttpUrlSync("https://[::ffff:10.0.0.1]/api").ok).toBe(false);
    expect(validatePublicHttpUrlSync("https://scaergus.xyz:8443/api").ok).toBe(false);
  });

  it("detects Solidity tx.origin and delegatecall hazards", () => {
    const findings = scanCodeHazards(
      "require(tx.origin == admin); impl.delegatecall(payload);"
    );
    expect(findings.map((f) => f.ruleId)).toEqual([
      "SOL_TX_ORIGIN_AUTH",
      "SOL_DELEGATECALL",
    ]);
  });
});
