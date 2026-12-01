import { describe, expect, it } from "vitest";
import { formatDateLabel } from "@/lib/date/format";
import {
  createEmptyDraft,
  frequencyLabel,
  HABIT_PRESETS,
  HABIT_XP,
  toDraft,
  validateHabitDraft,
  type HabitDraft,
  type HabitDraftErrors,
} from "./habit";

const draft = (overrides: Partial<HabitDraft> = {}): HabitDraft => ({
  ...createEmptyDraft("goal-1"),
  name: "読書",
  ...overrides,
});

describe("validateHabitDraft", () => {
  it("正しい入力を保存用の値に変換する", () => {
    expect(
      validateHabitDraft(
        draft({ name: "  読書  ", targetValue: "20" }),
      ),
    ).toEqual({
      ok: true,
      value: {
        goalId: "goal-1",
        name: "読書",
        category: "fitness",
        xp: 10,
        frequency: { type: "daily" },
        target: { value: 20, unit: "minutes" },
        icon: "circle-check",
      },
    });
  });

  it.each<[Partial<HabitDraft>, keyof HabitDraftErrors]>([
    [{ name: " " }, "name"],
    [{ name: "あ".repeat(31) }, "name"],
    [{ frequencyType: "weekdays", weekdays: [] }, "weekdays"],
    [{ frequencyType: "weekly", weeklyTimes: "7" }, "weeklyTimes"],
    [{ targetValue: "-3" }, "targetValue"],
  ])("%o は %s のエラー", (overrides, field) => {
    const result = validateHabitDraft(draft(overrides));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[field]).toBeTruthy();
  });

  it("曜日は月曜始まりの順にそろえる", () => {
    const result = validateHabitDraft(
      draft({ frequencyType: "weekdays", weekdays: [0, 5, 1] }),
    );
    expect(result.ok && result.value.frequency).toEqual({
      type: "weekdays",
      days: [1, 5, 0],
    });
  });

  it("XP は入力せず、新しい習慣は10、既存の習慣は今の値を保つ", () => {
    expect(createEmptyDraft("g").xp).toBe(HABIT_XP);
    const existing = { ...HABIT_PRESETS[0]!, goalId: "g", xp: 50 };
    const result = validateHabitDraft(toDraft(existing));
    expect(result.ok && result.value.xp).toBe(50);
  });

  it("目標(goalId)は必須", () => {
    expect(validateHabitDraft(draft({ goalId: "" }))).toMatchObject({
      ok: false,
      errors: { goalId: "目標を選んでください。" },
    });
  });

  it("1日の量が空欄なら null", () => {
    const result = validateHabitDraft(draft({ targetValue: " " }));
    expect(result.ok && result.value.target).toBeNull();
  });

  it("おすすめの習慣は、フォームに入れ直しても同じ値になる", () => {
    for (const preset of HABIT_PRESETS) {
      const input = { ...preset, goalId: "goal-1" };
      expect(validateHabitDraft(toDraft(input))).toEqual({
        ok: true,
        value: input,
      });
    }
  });
});

describe("表示用の文字列", () => {
  it("頻度", () => {
    expect(frequencyLabel({ type: "daily" })).toBe("毎日");
    expect(frequencyLabel({ type: "weekdays", days: [0, 1, 3] })).toBe(
      "月・水・日",
    );
    expect(frequencyLabel({ type: "weekly", times: 3 })).toBe("週3回");
  });

  it("日付", () => {
    expect(formatDateLabel("2026-11-25")).toBe("11月25日(水)");
  });
});
