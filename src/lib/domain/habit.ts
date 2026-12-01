import type { Weekday } from "@/lib/date/date-key";
import type { CreateInput } from "@/lib/repositories/types";
import type { Category, Frequency, Habit, Target } from "./types";

export type HabitInput = Omit<CreateInput<Habit>, "archivedAt">;
/** 目標を決める前の習慣の中身(おすすめの習慣など) */
export type HabitTemplate = Omit<HabitInput, "goalId">;

export const CATEGORIES: readonly { id: Category; label: string }[] = [
  { id: "fitness", label: "筋トレ・健康" },
  { id: "learning", label: "学習・スキルアップ" },
  { id: "work", label: "仕事・開発" },
  { id: "reading", label: "読書" },
  { id: "life", label: "生活" },
  { id: "other", label: "その他" },
];

export function categoryLabel(category: Category): string {
  return CATEGORIES.find((item) => item.id === category)?.label ?? "その他";
}

/** 月曜始まりで並べた曜日 */
export const WEEKDAYS: readonly { id: Weekday; label: string }[] = [
  { id: 1, label: "月" },
  { id: 2, label: "火" },
  { id: 3, label: "水" },
  { id: 4, label: "木" },
  { id: 5, label: "金" },
  { id: 6, label: "土" },
  { id: 0, label: "日" },
];

export function frequencyLabel(frequency: Frequency): string {
  switch (frequency.type) {
    case "daily":
      return "毎日";
    case "weekdays":
      return WEEKDAYS.filter(({ id }) => frequency.days.includes(id))
        .map(({ label }) => label)
        .join("・");
    case "weekly":
      return `週${frequency.times}回`;
  }
}

export function targetLabel(target: Target): string {
  return target.unit === "minutes" ? `${target.value}分` : `${target.value}回`;
}

export const XP_RANGE = { min: 1, max: 1000 } as const;
export const NAME_MAX_LENGTH = 30;
export const WEEKLY_TIMES_RANGE = { min: 1, max: 6 } as const;
export const TARGET_RANGE = { min: 1, max: 999 } as const;

/** フォームの入力値。数値も入力途中の文字列のまま持つ */
export interface HabitDraft {
  goalId: string;
  name: string;
  category: Category;
  xp: string;
  frequencyType: Frequency["type"];
  weekdays: Weekday[];
  weeklyTimes: string;
  targetValue: string;
  targetUnit: Target["unit"];
  icon: string;
}

export type HabitDraftErrors = Partial<
  Record<"goalId" | "name" | "xp" | "weekdays" | "weeklyTimes" | "targetValue", string>
>;

export type HabitDraftResult =
  | { ok: true; value: HabitInput }
  | { ok: false; errors: HabitDraftErrors };

export function createEmptyDraft(goalId: string): HabitDraft {
  return {
    goalId,
    name: "",
    category: "fitness",
    xp: "10",
    frequencyType: "daily",
    weekdays: [1, 3, 5],
    weeklyTimes: "3",
    targetValue: "",
    targetUnit: "minutes",
    icon: "circle-check",
  };
}

export function toDraft(habit: HabitInput): HabitDraft {
  const { frequency, target } = habit;
  return {
    goalId: habit.goalId,
    name: habit.name,
    category: habit.category,
    xp: String(habit.xp),
    frequencyType: frequency.type,
    weekdays: frequency.type === "weekdays" ? frequency.days : [1, 3, 5],
    weeklyTimes: frequency.type === "weekly" ? String(frequency.times) : "3",
    targetValue: target ? String(target.value) : "",
    targetUnit: target?.unit ?? "minutes",
    icon: habit.icon,
  };
}

/** 範囲内の整数なら数値、そうでなければ null */
function parseInteger(
  value: string,
  { min, max }: { min: number; max: number },
): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const number = Number(trimmed);
  return number >= min && number <= max ? number : null;
}

export function validateHabitDraft(draft: HabitDraft): HabitDraftResult {
  const errors: HabitDraftErrors = {};

  if (draft.goalId === "") errors.goalId = "目標を選んでください。";

  const name = draft.name.trim();
  if (name.length === 0) errors.name = "習慣名を入力してください。";
  else if ([...name].length > NAME_MAX_LENGTH) {
    errors.name = `習慣名は${NAME_MAX_LENGTH}文字以内で入力してください。`;
  }

  const xp = parseInteger(draft.xp, XP_RANGE);
  if (xp === null) {
    errors.xp = `${XP_RANGE.min}〜${XP_RANGE.max}の整数で入力してください。`;
  }

  let frequency: Frequency = { type: "daily" };
  if (draft.frequencyType === "weekdays") {
    const days = WEEKDAYS.map(({ id }) => id).filter((id) =>
      draft.weekdays.includes(id),
    );
    if (days.length === 0) errors.weekdays = "曜日を1つ以上選んでください。";
    frequency = { type: "weekdays", days };
  } else if (draft.frequencyType === "weekly") {
    const times = parseInteger(draft.weeklyTimes, WEEKLY_TIMES_RANGE);
    if (times === null) {
      errors.weeklyTimes = `${WEEKLY_TIMES_RANGE.min}〜${WEEKLY_TIMES_RANGE.max}回で入力してください(週7回は「毎日」を選んでください)。`;
    }
    frequency = { type: "weekly", times: times ?? 1 };
  }

  let target: Target | null = null;
  if (draft.targetValue.trim() !== "") {
    const value = parseInteger(draft.targetValue, TARGET_RANGE);
    if (value === null) {
      errors.targetValue = `${TARGET_RANGE.min}〜${TARGET_RANGE.max}の整数で入力するか、空欄にしてください。`;
    } else {
      target = { value, unit: draft.targetUnit };
    }
  }

  if (Object.keys(errors).length > 0 || xp === null) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      goalId: draft.goalId,
      name,
      category: draft.category,
      xp,
      frequency,
      target,
      icon: draft.icon,
    },
  };
}

/** 初めて使う人向けの、すぐ追加できる習慣 */
export const HABIT_PRESETS: readonly HabitTemplate[] = [
  {
    name: "筋トレ・ジム",
    category: "fitness",
    xp: 50,
    frequency: { type: "weekly", times: 3 },
    target: null,
    icon: "dumbbell",
  },
  {
    name: "プログラミング学習",
    category: "learning",
    xp: 30,
    frequency: { type: "daily" },
    target: { value: 30, unit: "minutes" },
    icon: "code",
  },
  {
    name: "ブログ更新",
    category: "work",
    xp: 30,
    frequency: { type: "weekly", times: 1 },
    target: null,
    icon: "pen-line",
  },
  {
    name: "読書",
    category: "reading",
    xp: 10,
    frequency: { type: "daily" },
    target: { value: 15, unit: "minutes" },
    icon: "book-open",
  },
  {
    name: "ストレッチ",
    category: "fitness",
    xp: 10,
    frequency: { type: "daily" },
    target: null,
    icon: "person-standing",
  },
];
