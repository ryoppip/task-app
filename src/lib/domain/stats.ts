import {
  addDays,
  addMonths,
  eachDay,
  endOfMonth,
  startOfMonth,
  startOfWeek,
  toMonthKey,
  type DateKey,
  type MonthKey,
} from "@/lib/date/date-key";
import { countPlanned, type PlannedCount } from "./challenge";
import { UNSORTED_GOAL_ID } from "./goal";
import { categoryLabel } from "./habit";
import type { Category, Goal, Habit, HabitLog, XpTransaction } from "./types";

type LogKey = Pick<HabitLog, "habitId" | "logDate">;

/** 日ごとの達成数(同じ日に複数の習慣を達成すれば、その数) */
export function countByDay(logs: LogKey[]): Map<DateKey, number> {
  const counts = new Map<DateKey, number>();
  for (const log of logs) {
    counts.set(log.logDate, (counts.get(log.logDate) ?? 0) + 1);
  }
  return counts;
}

/** ヒートマップの濃さ(0〜4)。0 は記録なし、4 は4つ以上 */
export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export function heatLevel(count: number): HeatLevel {
  if (count <= 0) return 0;
  if (count >= 4) return 4;
  return count as HeatLevel;
}

/** 月のカレンダー。月曜始まりの週ごとに、月の外の日は null */
export function monthGrid(month: MonthKey): (DateKey | null)[][] {
  const first = startOfMonth(month);
  const last = endOfMonth(month);
  const days = eachDay(startOfWeek(first), addDays(startOfWeek(last), 6));
  const weeks: (DateKey | null)[][] = [];
  for (let index = 0; index < days.length; index += 7) {
    weeks.push(
      days
        .slice(index, index + 7)
        .map((day) => (day >= first && day <= last ? day : null)),
    );
  }
  return weeks;
}

/** 年間表示。今週を最後の列にして、weeks 週分の月曜始まりの列 */
export function yearGrid(today: DateKey, weeks = 53): DateKey[][] {
  const firstWeek = addDays(startOfWeek(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, week) =>
    eachDay(addDays(firstWeek, week * 7), addDays(firstWeek, week * 7 + 6)),
  );
}

type StatsGoal = Pick<Goal, "id" | "pauses" | "deletedAt">;
type StatsHabit = Pick<
  Habit,
  "id" | "goalId" | "frequency" | "createdAt" | "archivedAt"
>;

/**
 * from〜to(今日まで)の予定回数と達成回数。目標ごとの一時停止の日は除き、
 * 削除した目標の習慣は数えない。今日の予定は達成するまで数えない
 */
export function countPlannedBetween(
  goals: StatsGoal[],
  habits: StatsHabit[],
  logs: LogKey[],
  from: DateKey,
  to: DateKey,
  today: DateKey,
): PlannedCount {
  const days = eachDay(from, to < today ? to : today);
  const deleted = new Set(
    goals.filter((goal) => goal.deletedAt !== null).map((goal) => goal.id),
  );
  const pausesOf = (goalId: string) =>
    goals.find((goal) => goal.id === goalId)?.pauses ?? [];
  const goalIds = [...new Set(habits.map((habit) => habit.goalId))].filter(
    (goalId) => !deleted.has(goalId),
  );
  return goalIds.reduce<PlannedCount>(
    (total, goalId) => {
      const result = countPlanned(
        habits.filter((habit) => habit.goalId === goalId),
        logs,
        days,
        pausesOf(goalId),
        today,
      );
      return {
        planned: total.planned + result.planned,
        achieved: total.achieved + result.achieved,
      };
    },
    { planned: 0, achieved: 0 },
  );
}

export function toRate({ planned, achieved }: PlannedCount): number | null {
  return planned > 0 ? achieved / planned : null;
}

export interface WeeklyRate {
  weekStart: DateKey;
  rate: number | null;
  planned: number;
  achieved: number;
}

/** 直近 weeks 週(今週を含む)の週ごとの達成率 */
export function weeklyRates(
  goals: StatsGoal[],
  habits: StatsHabit[],
  logs: LogKey[],
  today: DateKey,
  weeks = 8,
): WeeklyRate[] {
  const thisWeek = startOfWeek(today);
  return Array.from({ length: weeks }, (_, index) => {
    const weekStart = addDays(thisWeek, -7 * (weeks - 1 - index));
    const count = countPlannedBetween(
      goals,
      habits,
      logs,
      weekStart,
      addDays(weekStart, 6),
      today,
    );
    return { weekStart, rate: toRate(count), ...count };
  });
}

export interface MonthlyActivity {
  month: MonthKey;
  /** 習慣の達成回数 */
  achievements: number;
  /** 獲得した XP(取り消し分を差し引いた値) */
  xp: number;
}

/** 直近 months か月(今月を含む)の月ごとの達成回数と XP */
export function monthlyActivity(
  logs: LogKey[],
  transactions: Pick<XpTransaction, "logDate" | "amount">[],
  today: DateKey,
  months = 12,
): MonthlyActivity[] {
  const thisMonth = toMonthKey(today);
  return Array.from({ length: months }, (_, index) => {
    const month = addMonths(thisMonth, index - (months - 1));
    return {
      month,
      achievements: logs.filter((log) => toMonthKey(log.logDate) === month)
        .length,
      xp: transactions
        .filter((transaction) => toMonthKey(transaction.logDate) === month)
        .reduce((sum, transaction) => sum + transaction.amount, 0),
    };
  });
}

export interface Breakdown {
  key: string;
  label: string;
  count: number;
}

/** 目標ごとの達成回数(多い順)。削除した目標・移行用の入れ物は「その他」にまとめる */
export function achievementsByGoal(
  goals: Pick<Goal, "id" | "name" | "deletedAt">[],
  habits: Pick<Habit, "id" | "goalId">[],
  logs: LogKey[],
): Breakdown[] {
  const goalOf = new Map(habits.map((habit) => [habit.id, habit.goalId]));
  const counts = new Map<string, Breakdown>();
  for (const log of logs) {
    const goal = goals.find(
      (item) =>
        item.id === goalOf.get(log.habitId) &&
        item.id !== UNSORTED_GOAL_ID &&
        item.deletedAt === null,
    );
    const key = goal?.id ?? "other";
    const current = counts.get(key) ?? {
      key,
      label: goal?.name ?? "その他",
      count: 0,
    };
    counts.set(key, { ...current, count: current.count + 1 });
  }
  return sortBreakdown([...counts.values()]);
}

/** カテゴリーごとの達成回数(多い順) */
export function achievementsByCategory(
  habits: Pick<Habit, "id" | "category">[],
  logs: LogKey[],
): Breakdown[] {
  const categoryOf = new Map(habits.map((habit) => [habit.id, habit.category]));
  const counts = new Map<Category | "other", number>();
  for (const log of logs) {
    const key = categoryOf.get(log.habitId) ?? "other";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return sortBreakdown(
    [...counts.entries()].map(([key, count]) => ({
      key,
      label: key === "other" ? "その他" : categoryLabel(key),
      count,
    })),
  );
}

function sortBreakdown(items: Breakdown[]): Breakdown[] {
  // 「その他」は件数に関係なく最後
  return items.toSorted((a, b) =>
    a.key === "other" ? 1 : b.key === "other" ? -1 : b.count - a.count,
  );
}

export interface DayDetail {
  habitId: string;
  habitName: string;
  goalName: string | null;
  xp: number;
}

/** その日に達成した習慣 */
export function dayDetail(
  date: DateKey,
  logs: Pick<HabitLog, "habitId" | "logDate" | "xpAwarded">[],
  habits: Pick<Habit, "id" | "name" | "goalId">[],
  goals: Pick<Goal, "id" | "name" | "deletedAt">[],
): DayDetail[] {
  return logs
    .filter((log) => log.logDate === date)
    .map((log) => {
      const habit = habits.find((item) => item.id === log.habitId);
      const goal = goals.find(
        (item) => item.id === habit?.goalId && item.deletedAt === null,
      );
      return {
        habitId: log.habitId,
        habitName: habit?.name ?? "削除した習慣",
        goalName: goal?.name ?? null,
        xp: log.xpAwarded,
      };
    });
}
