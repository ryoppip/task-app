import { describe, expect, it } from "vitest";
import {
  appendRecords,
  createEmptyReviewDraft,
  isSameReview,
  reviewPreview,
  toReviewDraft,
  validateReviewDraft,
} from "./review";

const draft = (overrides = {}) => ({ ...createEmptyReviewDraft(), ...overrides });

describe("validateReviewDraft", () => {
  it("空白を除いて保存する", () => {
    expect(validateReviewDraft(draft({ impression: "  よかった \n" }))).toEqual({
      ok: true,
      value: { accomplishments: "", impression: "よかった", tomorrow: "", memo: "" },
    });
  });

  it("全部空・長すぎるとエラー", () => {
    expect(validateReviewDraft(draft({ memo: "  " }))).toMatchObject({ ok: false });
    expect(validateReviewDraft(draft({ memo: "あ".repeat(1001) }))).toMatchObject({
      ok: false,
      errors: { memo: expect.any(String) },
    });
  });
});

describe("表示と比較", () => {
  it("要約は最初に書かれた欄の1行目", () => {
    expect(reviewPreview(draft({ tomorrow: "早起き\nジム" }))).toBe("早起き");
    expect(reviewPreview(draft({ memo: "あ".repeat(50) }), 5)).toBe("あああああ…");
    expect(reviewPreview(draft())).toBe("");
  });

  it("前後の空白だけの違いは同じとみなす", () => {
    expect(isSameReview(draft({ memo: "a " }), draft({ memo: "a" }))).toBe(true);
    expect(isSameReview(draft({ memo: "a" }), toReviewDraft(null))).toBe(false);
  });
});

describe("appendRecords", () => {
  it("その日の記録を箇条書きで足し、同じ行は足さない", () => {
    expect(appendRecords("", ["腕立て", "読書"])).toBe("・腕立て\n・読書");
    expect(appendRecords("がんばった\n・腕立て", ["腕立て", "読書"])).toBe(
      "がんばった\n・腕立て\n・読書",
    );
    expect(appendRecords("・腕立て", ["腕立て"])).toBe("・腕立て");
  });
});
