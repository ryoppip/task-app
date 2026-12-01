import { describe, expect, it } from "vitest";
import {
  countGoalAchievedDays,
  createEmptyGoalDraft,
  pickNewCharacter,
  dueDateForPeriod,
  dueLabel,
  goalDayLabel,
  matchGoalPeriod,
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
      value: {
        name: "体を引き締める",
        reason: "服を着たい",
        dueDate: null,
        characterId: "shimaenaga",
        bodyType: "slim",
        growthPeriod: 90,
      },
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
    const value = {
      name: "本を読む",
      reason: "",
      dueDate: "2027-03-31",
      characterId: "cat" as const,
      bodyType: "chubby" as const,
      growthPeriod: 60 as const,
    };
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

describe("目標のキャラクター", () => {
  it("新しい目標には、まだ使っていない子を選ぶ", () => {
    expect(pickNewCharacter([])).toBe("shimaenaga");
    expect(
      pickNewCharacter([{ characterId: "shimaenaga" }, { characterId: "kiwi" }]),
    ).toBe("penguin");
  });

  it("その目標の習慣(削除済みも含む)を達成した日だけ数える", () => {
    const habits = [
      { id: "h1", goalId: "g1" },
      { id: "h2", goalId: "g1" },
      { id: "h3", goalId: "g2" },
    ];
    const logs = [
      { habitId: "h1", logDate: "2026-11-01" },
      { habitId: "h2", logDate: "2026-11-01" },
      { habitId: "h2", logDate: "2026-11-02" },
      { habitId: "h3", logDate: "2026-11-03" },
      { habitId: "gone", logDate: "2026-11-04" },
    ];
    expect(countGoalAchievedDays("g1", habits, logs)).toBe(2);
    expect(countGoalAchievedDays("g2", habits, logs)).toBe(1);
    expect(countGoalAchievedDays("g3", habits, logs)).toBe(0);
  });
});

describe("期間と期限", () => {
  it("今日から30日間なら、期限は29日後(今日が1日目)", () => {
    expect(dueDateForPeriod(TODAY, 30)).toBe("2026-12-30");
    expect(dueDateForPeriod(TODAY, 180)).toBe("2027-05-29");
  });

  it("期限から期間の選択肢を判定する", () => {
    expect(matchGoalPeriod(TODAY, "2026-12-30")).toBe(30);
    expect(matchGoalPeriod(TODAY, dueDateForPeriod(TODAY, 90))).toBe(90);
    expect(matchGoalPeriod(TODAY, "2026-12-31")).toBeNull();
    expect(matchGoalPeriod(TODAY, null)).toBeNull();
  });

  it("残り日数は今日を含めて数える", () => {
    expect(dueLabel(null, TODAY)).toBeNull();
    expect(dueLabel("2026-12-30", TODAY)).toBe("残り30日");
    expect(dueLabel(TODAY, TODAY)).toBe("今日が期限");
    expect(dueLabel("2026-11-29", TODAY)).toBe("期限を2日過ぎています");
  });

  it("何日目かを表示する", () => {
    expect(goalDayLabel(TODAY, "2026-12-30", TODAY)).toBe("1日目 / 30日");
    expect(goalDayLabel(TODAY, "2026-12-30", "2026-12-30")).toBe("30日目 / 30日");
    expect(goalDayLabel(TODAY, "2026-12-30", "2026-12-31")).toBeNull();
    expect(goalDayLabel(TODAY, null, TODAY)).toBeNull();
  });
});
