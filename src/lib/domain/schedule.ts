import {
  addDays,
  eachDay,
  getWeekday,
  startOfWeek,
  toDateKey,
  type DateKey,
} from "@/lib/date/date-key";
import type { Habit, HabitLog } from "./types";

type ScheduledHabit = Pick<
  Habit,
  "id" | "frequency" | "createdAt" | "archivedAt"
>;
type LogKey = Pick<HabitLog, "habitId" | "logDate">;

/**
 * 習慣が予定に数えられる期間。
 * 作成日(過去の日を後から記録した場合はその日)から、削除した日の前日まで。
 */
function activeRange(
  habit: ScheduledHabit,
  logs: LogKey[],
): { from: DateKey; to: DateKey | null } {
  const created = toDateKey(new Date(habit.createdAt));
  const earliestLog = logs
    .filter((log) => log.habitId === habit.id)
    .reduce<DateKey>(
      (earliest, log) => (log.logDate < earliest ? log.logDate : earliest),
      created,
    );
  return {
    from: earliestLog,
    to: habit.archivedAt
      ? addDays(toDateKey(new Date(habit.archivedAt)), -1)
      : null,
  };
}

function isInRange(date: DateKey, range: { from: DateKey; to: DateKey | null }) {
  return date >= range.from && (range.to === null || date <= range.to);
}

export function isAchieved(
  logs: LogKey[],
  habitId: string,
  date: DateKey,
): boolean {
  return logs.some((log) => log.habitId === habitId && log.logDate === date);
}

/** 曜日の条件だけで見た、その日が実施日かどうか */
export function isScheduledWeekday(habit: ScheduledHabit, date: DateKey) {
  const { frequency } = habit;
  if (frequency.type === "weekdays") {
    return frequency.days.includes(getWeekday(date));
  }
  return true;
}

/**
 * その日にやる予定の習慣か。
 * 週N回の習慣は、その週の回数に届くまで毎日対象にする(その日に達成済みなら対象のまま)。
 */
export function isDueOn(
  habit: ScheduledHabit,
  date: DateKey,
  logs: LogKey[],
): boolean {
  if (habit.archivedAt !== null) return false;
  const { frequency } = habit;
  if (frequency.type !== "weekly") return isScheduledWeekday(habit, date);
  if (isAchieved(logs, habit.id, date)) return true;
  const doneThisWeek = eachDay(startOfWeek(date), addDays(date, -1)).filter(
    (day) => isAchieved(logs, habit.id, day),
  ).length;
  return doneThisWeek < frequency.times;
}

export interface WeekProgress {
  planned: number;
  /** 予定回数を上限に数えた達成回数 */
  achieved: number;
  /** 0〜1。予定がなければ null */
  rate: number | null;
}

/** 月曜始まりの1週間(weekStart〜その日曜)の予定回数と達成回数 */
export function getWeekProgress(
  habits: ScheduledHabit[],
  logs: LogKey[],
  weekStart: DateKey,
): WeekProgress {
  const days = eachDay(weekStart, addDays(weekStart, 6));
  let planned = 0;
  let achieved = 0;

  for (const habit of habits) {
    const range = activeRange(habit, logs);
    const activeDays = days.filter((day) => isInRange(day, range));
    const { frequency } = habit;
    const habitPlanned =
      frequency.type === "weekly"
        ? Math.min(frequency.times, activeDays.length)
        : activeDays.filter((day) => isScheduledWeekday(habit, day)).length;
    const done = activeDays.filter((day) =>
      isAchieved(logs, habit.id, day),
    ).length;

    planned += habitPlanned;
    achieved += Math.min(done, habitPlanned);
  }

  return { planned, achieved, rate: planned > 0 ? achieved / planned : null };
}
