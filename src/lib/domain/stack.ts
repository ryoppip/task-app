import {
  addDays,
  diffDays,
  eachDay,
  endOfMonth,
  startOfMonth,
  startOfWeek,
  type DateKey,
  type MonthKey,
} from "@/lib/date/date-key";
import type { Goal, Habit, HabitLog } from "./types";

/** 積み上げ(毎日の記録の見える化)のための計算 */

type LogKey = Pick<HabitLog, "habitId" | "logDate">;

/** 日ごとの達成数(同じ日に複数の習慣を達成すれば、その数) */
export function countByDay(logs: LogKey[]): Map<DateKey, number> {
  const counts = new Map<DateKey, number>();
  for (const log of logs) {
    counts.set(log.logDate, (counts.get(log.logDate) ?? 0) + 1);
  }
  return counts;
}

/** カレンダーの濃さ(0〜4)。0 は記録なし、4 は4つ以上 */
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

/** 年間表示。今週を最後の列にした、weeks 週分の月曜始まりの列 */
export function yearGrid(today: DateKey, weeks = 53): DateKey[][] {
  const firstWeek = addDays(startOfWeek(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, week) =>
    eachDay(addDays(firstWeek, week * 7), addDays(firstWeek, week * 7 + 6)),
  );
}

export interface StackSummary {
  /** 達成の合計回数 */
  total: number;
  /** 習慣を1つ以上できた日数 */
  activeDays: number;
  /** 今も続いている連続日数(今日まだでも、昨日まで続いていれば数える) */
  currentStreak: number;
  /** いちばん長かった連続日数 */
  longestStreak: number;
}

export function summarize(logs: LogKey[], today: DateKey): StackSummary {
  const counts = countByDay(logs);
  const days = [...counts.keys()].filter((day) => day <= today).toSorted();

  let longest = 0;
  let run = 0;
  let previous: DateKey | null = null;
  for (const day of days) {
    run = previous !== null && diffDays(previous, day) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  let current = 0;
  let cursor = counts.has(today) ? today : addDays(today, -1);
  while (counts.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  return {
    total: logs.length,
    activeDays: days.length,
    currentStreak: current,
    longestStreak: longest,
  };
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
