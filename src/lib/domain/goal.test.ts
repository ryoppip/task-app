import { describe, expect, it } from "vitest";
import {
  createEmptyGoalDraft,
  dueLabel,
  GOAL_EXAMPLES,
  toGoalDraft,
  validateGoalDraft,
  type GoalDraft,
} from "./goal";

const TODAY = "2026-12-01";
const draft = (overrides: Partial<GoalDraft> = {}): GoalDraft => ({
  ...createEmptyGoalDraft(),
  name: "体を引き締める",
  ...overrides,
});

describe("validateGoalDraft", () => {
  it("前後の空白を除き、期限が空なら null", () => {
    expect(
      validateGoalDraft(draft({ name: "  体を引き締める ", reason: " 服を着たい " }), {
        today: TODAY,
      }),
    ).toEqual({
      ok: true,
      value: { name: "体を引き締める", reason: "服を着たい", dueDate: null },
    });
  });

  it("目標は必須で、長すぎるとエラー", () => {
    expect(validateGoalDraft(draft({ name: " " }), { today: TODAY })).toMatchObject({
      ok: false,
      errors: { name: "目標を入力してください。" },
    });
    expect(
      validateGoalDraft(draft({ name: "あ".repeat(41) }), { today: TODAY }),
    ).toMatchObject({ ok: false, errors: { name: expect.any(String) } });
    expect(
      validateGoalDraft(draft({ reason: "あ".repeat(201) }), { today: TODAY }),
    ).toMatchObject({ ok: false, errors: { reason: expect.any(String) } });
  });

  it("期限は今日以降。編集で元の期限を残すなら過去でもよい", () => {
    expect(
      validateGoalDraft(draft({ dueDate: TODAY }), { today: TODAY }),
    ).toMatchObject({ ok: true, value: { dueDate: TODAY } });
    expect(
      validateGoalDraft(draft({ dueDate: "2026-11-30" }), { today: TODAY }),
    ).toMatchObject({ ok: false, errors: { dueDate: expect.any(String) } });
    expect(
      validateGoalDraft(draft({ dueDate: "2026-11-30" }), {
        today: TODAY,
        allowedDueDate: "2026-11-30",
      }),
    ).toMatchObject({ ok: true });
    expect(
      validateGoalDraft(draft({ dueDate: "2026-13-01" }), { today: TODAY }),
    ).toMatchObject({ ok: false, errors: { dueDate: expect.any(String) } });
  });

  it("保存した値をフォームに戻しても同じになる", () => {
    const value = { name: "本を読む", reason: "", dueDate: "2027-03-31" };
    expect(validateGoalDraft(toGoalDraft(value), { today: TODAY })).toEqual({
      ok: true,
      value,
    });
  });

  it("目標の例はそのまま保存できる", () => {
    for (const example of GOAL_EXAMPLES) {
      expect(validateGoalDraft(draft(example), { today: TODAY }).ok).toBe(true);
    }
  });
});

describe("dueLabel", () => {
  it("残り日数を表示する", () => {
    expect(dueLabel(null, TODAY)).toBeNull();
    expect(dueLabel("2026-12-31", TODAY)).toBe("あと30日");
    expect(dueLabel(TODAY, TODAY)).toBe("今日が期限");
    expect(dueLabel("2026-11-29", TODAY)).toBe("期限を2日過ぎています");
  });
});
