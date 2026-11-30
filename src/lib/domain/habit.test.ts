import { describe, expect, it } from "vitest";
import { formatDateLabel } from "@/lib/date/format";
import {
  createEmptyDraft,
  frequencyLabel,
  HABIT_PRESETS,
  toDraft,
  validateHabitDraft,
  type HabitDraft,
  type HabitDraftErrors,
} from "./habit";

const draft = (overrides: Partial<HabitDraft> = {}): HabitDraft => ({
  ...createEmptyDraft(),
  name: "読書",
  ...overrides,
});

describe("validateHabitDraft", () => {
  it("正しい入力を保存用の値に変換する", () => {
    expect(
      validateHabitDraft(
        draft({ name: "  読書  ", xp: "15", targetValue: "20" }),
      ),
    ).toEqual({
      ok: true,
      value: {
        name: "読書",
        category: "fitness",
        xp: 15,
        frequency: { type: "daily" },
        target: { value: 20, unit: "minutes" },
        icon: "circle-check",
      },
    });
  });

  it.each<[Partial<HabitDraft>, keyof HabitDraftErrors]>([
    [{ name: " " }, "name"],
    [{ name: "あ".repeat(31) }, "name"],
    [{ xp: "0" }, "xp"],
    [{ xp: "1001" }, "xp"],
    [{ xp: "1.5" }, "xp"],
    [{ xp: "" }, "xp"],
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

  it("目標が空欄なら null", () => {
    const result = validateHabitDraft(draft({ targetValue: " " }));
    expect(result.ok && result.value.target).toBeNull();
  });

  it("おすすめの習慣は、フォームに入れ直しても同じ値になる", () => {
    for (const preset of HABIT_PRESETS) {
      expect(validateHabitDraft(toDraft(preset))).toEqual({
        ok: true,
        value: preset,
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
