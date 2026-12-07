import {
  addDays,
  eachDay,
  endOfMonth,
  startOfMonth,
  startOfWeek,
  toDateKey,
  type DateKey,
  type MonthKey,
} from "@/lib/date/date-key";
import { isScheduledWeekday } from "./schedule";
import type { Habit, HabitLog } from "./types";

/** 積み上げ(習慣ごとのスタンプカード)のための計算 */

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

/**
 * スタンプの状態。
 * done: できた / missed: やる日だったが、まだ / off: やらない日(曜日指定の休み・習慣を作る前)/ future: これから
 */
export type StampState = "done" | "missed" | "off" | "future";

export interface Stamp {
  date: DateKey;
  state: StampState;
}

export interface HabitStampCard {
  /** 月曜始まりの週ごと。月の外の日は null */
  weeks: (Stamp | null)[][];
  /** この月にできた日数 */
  doneDays: number;
}

/** 1つの習慣の、その月のスタンプカード */
export function habitStampCard(
  habit: Pick<Habit, "id" | "frequency" | "createdAt">,
  logs: Pick<HabitLog, "habitId" | "logDate">[],
  month: MonthKey,
  today: DateKey,
): HabitStampCard {
  const done = new Set(
    logs.filter((log) => log.habitId === habit.id).map((log) => log.logDate),
  );
  const created = toDateKey(new Date(habit.createdAt));
  const stateOf = (date: DateKey): StampState => {
    if (done.has(date)) return "done";
    if (date > today) return "future";
    if (date < created || !isScheduledWeekday(habit, date)) return "off";
    return "missed";
  };
  const weeks = monthGrid(month).map((week) =>
    week.map((date) => (date === null ? null : { date, state: stateOf(date) })),
  );
  const doneDays = weeks.flat().filter((stamp) => stamp?.state === "done").length;
  return { weeks, doneDays };
}
