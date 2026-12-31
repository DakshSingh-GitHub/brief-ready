import { describe, expect, it } from "vitest";
import { maskClientPii, scanClientPii } from "@/lib/pii";

describe("client PII scanner and masker", () => {
  it("detects email, phone, and api_key without flagging currency or years", () => {
    const raw =
      "Budget $5,000 for 2026. Email priya@northstar.example, call +91 98765 43210, key sk-1234567890abcdefghijklmnop.";
    const findings = scanClientPii(raw);

    expect(findings.map((f) => f.pii_type)).toEqual(["email", "phone", "api_key"]);
    expect(findings.map((f) => f.placeholder)).toEqual(["[EMAIL_1]", "[PHONE_1]", "[API_KEY_1]"]);

    const { masked } = maskClientPii(raw);
    expect(masked).toContain("$5,000");
    expect(masked).toContain("2026");
    expect(masked).not.toContain("priya@northstar.example");
    expect(masked).toContain("[EMAIL_1]");
    expect(masked).toContain("[PHONE_1]");
    expect(masked).toContain("[API_KEY_1]");
  });

  it("returns original text untouched when no PII is found", () => {
    const raw = "Build a modern website quickly.";
    expect(scanClientPii(raw)).toEqual([]);
    expect(maskClientPii(raw).masked).toBe(raw);
  });
});
