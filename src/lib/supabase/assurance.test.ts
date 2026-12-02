import { describe, expect, it } from "vitest";
import { needsMfaChallenge, readAal } from "./assurance";

const jwt = (claims: object) =>
  `x.${btoa(JSON.stringify(claims)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}.y`;

describe("二段階認証が必要か", () => {
  it("トークンから aal を読む", () => {
    expect(readAal(jwt({ aal: "aal2", sub: "u" }))).toBe("aal2");
    expect(readAal("broken")).toBeNull();
    expect(readAal("a.!!!.b")).toBeNull();
  });

  it("確認済みの認証アプリがあり、aal1 のときだけ必要", () => {
    const verified = [{ status: "verified" }];
    expect(needsMfaChallenge(jwt({ aal: "aal1" }), verified)).toBe(true);
    expect(needsMfaChallenge(jwt({ aal: "aal2" }), verified)).toBe(false);
    expect(needsMfaChallenge(jwt({ aal: "aal1" }), [{ status: "unverified" }])).toBe(false);
    expect(needsMfaChallenge(jwt({ aal: "aal1" }), undefined)).toBe(false);
  });
});
