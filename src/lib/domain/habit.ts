import type { Weekday } from "@/lib/date/date-key";
import type { CreateInput } from "@/lib/repositories/types";
import type { Category, Frequency, Habit, Target, TimeOfDay } from "./types";

/** 並び順は保存側が決める(新しい習慣はいちばん後ろ) */
export type HabitInput = Omit<CreateInput<Habit>, "archivedAt" | "sortOrder">;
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

/** 1回の達成でもらえる XP。習慣ごとには設定しない */
export const HABIT_XP = 10;
export const NAME_MAX_LENGTH = 30;
export const WEEKLY_TIMES_RANGE = { min: 1, max: 6 } as const;
export const TARGET_RANGE = { min: 1, max: 999 } as const;

/** フォームの入力値。数値も入力途中の文字列のまま持つ */
/** 時間帯。この順に表示する */
export const TIMES_OF_DAY: readonly { id: TimeOfDay; label: string }[] = [
  { id: "morning", label: "朝" },
  { id: "daytime", label: "昼" },
  { id: "evening", label: "夜" },
  { id: "anytime", label: "いつでも" },
];

export function timeOfDayLabel(timeOfDay: TimeOfDay): string {
  return TIMES_OF_DAY.find(({ id }) => id === timeOfDay)?.label ?? "";
}

export function isTimeOfDay(value: unknown): value is TimeOfDay {
  return TIMES_OF_DAY.some(({ id }) => id === value);
}

/** 並び順(sortOrder)→作った順 */
export function sortHabits<T extends Pick<Habit, "sortOrder" | "createdAt">>(
  habits: T[],
): T[] {
  return habits.toSorted(
    (a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt),
  );
}

/**
 * 今日の習慣の並び: 時間帯(朝→昼→夜→いつでも)ごとにまとめ、
 * その中は目標の並び(goalIds の順)→習慣の並び順
 */
export function groupByTimeOfDay<
  T extends Pick<Habit, "timeOfDay" | "goalId" | "sortOrder" | "createdAt">,
>(habits: T[], goalIds: string[]): { timeOfDay: TimeOfDay; label: string; habits: T[] }[] {
  const goalRank = (goalId: string) => {
    const index = goalIds.indexOf(goalId);
    return index === -1 ? goalIds.length : index;
  };
  return TIMES_OF_DAY.map(({ id, label }) => ({
    timeOfDay: id,
    label,
    habits: sortHabits(habits.filter((habit) => habit.timeOfDay === id)).toSorted(
      (a, b) => goalRank(a.goalId) - goalRank(b.goalId),
    ),
  })).filter((group) => group.habits.length > 0);
}

/** 1つ上(-1)・下(+1)に動かしたあとの、ID の並び。端なら null */
export function moveInOrder(ids: string[], id: string, direction: -1 | 1): string[] | null {
  const index = ids.indexOf(id);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= ids.length) return null;
  const next = [...ids];
  [next[index], next[target]] = [next[target] ?? id, next[index] ?? id];
  return next;
}

export interface HabitDraft {
  goalId: string;
  name: string;
  category: Category;
  /** 入力欄はない。新しい習慣は HABIT_XP、既存の習慣は今の値をそのまま保つ */
  xp: number;
  frequencyType: Frequency["type"];
  weekdays: Weekday[];
  weeklyTimes: string;
  targetValue: string;
  targetUnit: Target["unit"];
  icon: string;
  timeOfDay: TimeOfDay;
}

export type HabitDraftErrors = Partial<
  Record<"goalId" | "name" | "weekdays" | "weeklyTimes" | "targetValue", string>
>;

export type HabitDraftResult =
  | { ok: true; value: HabitInput }
  | { ok: false; errors: HabitDraftErrors };

export function createEmptyDraft(goalId: string): HabitDraft {
  return {
    goalId,
    name: "",
    category: "fitness",
    xp: HABIT_XP,
    frequencyType: "daily",
    weekdays: [1, 3, 5],
    weeklyTimes: "3",
    targetValue: "",
    targetUnit: "minutes",
    icon: "circle-check",
    timeOfDay: "anytime",
  };
}

export function toDraft(habit: HabitInput): HabitDraft {
  const { frequency, target } = habit;
  return {
    goalId: habit.goalId,
    name: habit.name,
    category: habit.category,
    xp: habit.xp,
    frequencyType: frequency.type,
    weekdays: frequency.type === "weekdays" ? frequency.days : [1, 3, 5],
    weeklyTimes: frequency.type === "weekly" ? String(frequency.times) : "3",
    targetValue: target ? String(target.value) : "",
    targetUnit: target?.unit ?? "minutes",
    icon: habit.icon,
    timeOfDay: habit.timeOfDay,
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

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      goalId: draft.goalId,
      name,
      category: draft.category,
      xp: draft.xp,
      frequency,
      target,
      icon: draft.icon,
      timeOfDay: draft.timeOfDay,
    },
  };
}

/** 初めて使う人向けの、すぐ追加できる習慣 */
export const HABIT_PRESETS: readonly HabitTemplate[] = [
  {
    name: "筋トレ・ジム",
    category: "fitness",
    xp: HABIT_XP,
    frequency: { type: "weekly", times: 3 },
    target: null,
    icon: "dumbbell",
    timeOfDay: "anytime",
  },
  {
    name: "プログラミング学習",
    category: "learning",
    xp: HABIT_XP,
    frequency: { type: "daily" },
    target: { value: 30, unit: "minutes" },
    icon: "code",
    timeOfDay: "anytime",
  },
  {
    name: "ブログ更新",
    category: "work",
    xp: HABIT_XP,
    frequency: { type: "weekly", times: 1 },
    target: null,
    icon: "pen-line",
    timeOfDay: "anytime",
  },
  {
    name: "読書",
    category: "reading",
    xp: HABIT_XP,
    frequency: { type: "daily" },
    target: { value: 15, unit: "minutes" },
    icon: "book-open",
    timeOfDay: "anytime",
  },
  {
    name: "ストレッチ",
    category: "fitness",
    xp: HABIT_XP,
    frequency: { type: "daily" },
    target: null,
    icon: "person-standing",
    timeOfDay: "anytime",
  },
];
