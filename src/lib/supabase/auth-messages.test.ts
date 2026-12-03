import { describe, expect, it } from "vitest";
import { normalizeOtp, readRedirectError } from "./auth-messages";

describe("readRedirectError", () => {
  it("確認リンクのエラーを読む", () => {
    expect(readRedirectError("")).toBeNull();
    expect(readRedirectError("#access_token=abc&type=signup")).toBeNull();
    expect(
      readRedirectError("#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid"),
    ).toContain("期限が切れて");
    expect(readRedirectError("#error=server_error")).toContain("開けませんでした");
  });
});

describe("normalizeOtp", () => {
  it("数字だけを6桁まで取り出す", () => {
    expect(normalizeOtp("123 456")).toBe("123456");
    expect(normalizeOtp("12-34-567")).toBe("123456");
  });
});
