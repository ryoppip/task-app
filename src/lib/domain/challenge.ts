import {
  addDays,
  diffDays,
  eachDay,
  startOfWeek,
  toDateKey,
  type DateKey,
} from "@/lib/date/date-key";
import { isAchieved, isScheduledWeekday } from "./schedule";
import type { Goal, GoalPause, Habit, HabitLog } from "./types";

/**
 * 期限のある目標を「チャレンジ(習慣化の目標期間)」として見たときの状態。
 * - upcoming: 開始日前 / active: 取り組み中 / paused: 一時停止中
 * - completed: 期限まで取り組んだ / ended: 期限前に終えた
 */
export type ChallengeStatus =
  | "upcoming"
  | "active"
  | "paused"
  | "completed"
  | "ended";

export const CHALLENGE_STATUS_LABELS: Record<ChallengeStatus, string> = {
  upcoming: "開始前",
  active: "進行中",
  paused: "一時停止中",
  completed: "完了",
  ended: "終了",
};

type ChallengeGoal = Pick<
  Goal,
  "id" | "startDate" | "dueDate" | "pauses" | "archivedAt"
>;
type ChallengeHabit = Pick<
  Habit,
  "id" | "goalId" | "frequency" | "createdAt" | "archivedAt"
>;
type LogKey = Pick<HabitLog, "habitId" | "logDate">;

/** その日が一時停止中か */
export function isPausedOn(pauses: GoalPause[], date: DateKey): boolean {
  return pauses.some(
    (pause) =>
      date >= pause.startDate &&
      (pause.resumeDate === null || date < pause.resumeDate),
  );
}

/** 今停止中の期間(なければ null) */
export function getOpenPause(pauses: GoalPause[]): GoalPause | null {
  return pauses.find((pause) => pause.resumeDate === null) ?? null;
}

function archivedDate(goal: ChallengeGoal): DateKey | null {
  return goal.archivedAt ? toDateKey(new Date(goal.archivedAt)) : null;
}

export function getChallengeStatus(
  goal: ChallengeGoal,
  today: DateKey,
): ChallengeStatus {
  const ended = archivedDate(goal);
  if (ended !== null) {
    return goal.dueDate !== null && ended > goal.dueDate
      ? "completed"
      : "ended";
  }
  if (goal.dueDate !== null && today > goal.dueDate) return "completed";
  if (today < goal.startDate) return "upcoming";
  if (getOpenPause(goal.pauses)) return "paused";
  return "active";
}

/** 予定回数と達成回数。停止中の日は数えない */
export interface PlannedCount {
  planned: number;
  /** 予定回数を上限に数えた達成回数 */
  achieved: number;
}

/**
 * days のうち、停止中でない日の予定回数と達成回数。
 * 毎日・曜日指定は予定の日を、週N回は週ごとに min(N, その週の対象日数) を予定とする。
 * 習慣は作成日(さかのぼって記録した日があればその日)から、削除した日の前日まで数える。
 * today を渡すと、毎日・曜日指定の今日の予定は、達成するまで数えない(朝から未達成扱いにしない)
 */
export function countPlanned(
  habits: ChallengeHabit[],
  logs: LogKey[],
  days: DateKey[],
  pauses: GoalPause[],
  today: DateKey | null = null,
): PlannedCount {
  const activeDays = days.filter((day) => !isPausedOn(pauses, day));
  let planned = 0;
  let achieved = 0;

  for (const habit of habits) {
    const habitLogs = logs.filter((log) => log.habitId === habit.id);
    const from = habitLogs.reduce<DateKey>(
      (earliest, log) => (log.logDate < earliest ? log.logDate : earliest),
      toDateKey(new Date(habit.createdAt)),
    );
    const to = habit.archivedAt
      ? addDays(toDateKey(new Date(habit.archivedAt)), -1)
      : null;
    const habitDays = activeDays.filter(
      (day) => day >= from && (to === null || day <= to),
    );

    const { frequency } = habit;
    if (frequency.type === "weekly") {
      const weeks = new Map<DateKey, DateKey[]>();
      for (const day of habitDays) {
        const week = startOfWeek(day);
        weeks.set(week, [...(weeks.get(week) ?? []), day]);
      }
      for (const weekDays of weeks.values()) {
        const weekPlanned = Math.min(frequency.times, weekDays.length);
        const done = weekDays.filter((day) =>
          isAchieved(habitLogs, habit.id, day),
        ).length;
        planned += weekPlanned;
        achieved += Math.min(done, weekPlanned);
      }
    } else {
      const scheduled = habitDays.filter(
        (day) =>
          isScheduledWeekday(habit, day) &&
          (day !== today || isAchieved(habitLogs, habit.id, day)),
      );
      planned += scheduled.length;
      achieved += scheduled.filter((day) =>
        isAchieved(habitLogs, habit.id, day),
      ).length;
    }
  }
  return { planned, achieved };
}

export interface ChallengeProgress {
  status: ChallengeStatus;
  startDate: DateKey;
  dueDate: DateKey | null;
  /** 期間の日数。期限がなければ null */
  totalDays: number | null;
  /** 開始日から今日(期間が終わっていれば最終日)までの日数。開始前は0 */
  elapsedDays: number;
  /** 今日を含めた残り日数。期限がない・期間が終わったなら null */
  remainingDays: number | null;
  /** 停止中を除き、この目標の習慣を1つ以上達成した日数 */
  achievedDays: number;
  /** 今日までの予定回数に対する達成回数 */
  soFar: PlannedCount;
  /** 達成率(0〜1)。まだ予定がなければ null */
  rate: number | null;
  /** 期間全体の予定回数(今の習慣のまま続けた場合)。期限がなければ null */
  totalPlanned: number | null;
  /** 一時停止した日数の合計(今日まで) */
  pausedDays: number;
}

/**
 * チャレンジの進捗。経過日数と達成日数は分けて数え、
 * 達成率は実施頻度から計算した予定回数に対する達成回数で出す
 */
export function getChallengeProgress(
  goal: ChallengeGoal,
  allHabits: ChallengeHabit[],
  logs: LogKey[],
  today: DateKey,
): ChallengeProgress {
  const status = getChallengeStatus(goal, today);
  // 目標を終えたときに一緒にアーカイブした習慣は、終えた日まで数える(終えた日は lastDay で区切る)
  const habits = allHabits
    .filter((habit) => habit.goalId === goal.id)
    .map((habit) =>
      goal.archivedAt !== null && habit.archivedAt === goal.archivedAt
        ? { ...habit, archivedAt: null }
        : habit,
    );
  const habitIds = new Set(habits.map((habit) => habit.id));
  const goalLogs = logs.filter((log) => habitIds.has(log.habitId));

  // 今日まで(期限・終えた日を超えない)
  const ended = archivedDate(goal);
  let lastDay = today;
  if (goal.dueDate !== null && goal.dueDate < lastDay) lastDay = goal.dueDate;
  if (ended !== null && ended < lastDay) lastDay = ended;
  const daysSoFar = eachDay(goal.startDate, lastDay);

  const totalDays =
    goal.dueDate === null ? null : diffDays(goal.startDate, goal.dueDate) + 1;
  const remainingDays =
    goal.dueDate === null || status === "completed" || status === "ended"
      ? null
      : Math.min(
          diffDays(today, goal.dueDate) + 1,
          totalDays ?? Number.POSITIVE_INFINITY,
        );

  const achievedDays = new Set(
    goalLogs
      .map((log) => log.logDate)
      .filter(
        (day) =>
          day >= goal.startDate &&
          day <= lastDay &&
          !isPausedOn(goal.pauses, day),
      ),
  ).size;

  const soFar = countPlanned(habits, goalLogs, daysSoFar, goal.pauses, today);
  // 期間全体: これから先の停止はわからないので、今の停止(続いている停止は今日まで)だけ除く
  const totalPlanned =
    goal.dueDate === null
      ? null
      : countPlanned(
          habits,
          goalLogs,
          eachDay(goal.startDate, goal.dueDate),
          goal.pauses.map((pause) =>
            pause.resumeDate === null
              ? { ...pause, resumeDate: addDays(today, 1) }
              : pause,
          ),
        ).planned;

  return {
    status,
    startDate: goal.startDate,
    dueDate: goal.dueDate,
    totalDays,
    elapsedDays: daysSoFar.length,
    remainingDays,
    achievedDays,
    soFar,
    rate: soFar.planned > 0 ? soFar.achieved / soFar.planned : null,
    totalPlanned,
    pausedDays: daysSoFar.filter((day) => isPausedOn(goal.pauses, day)).length,
  };
}

/** 停止中の期間を resumeDate で閉じる。同じ日に停止・再開した期間は消す */
export function closePauses(pauses: GoalPause[], resumeDate: DateKey): GoalPause[] {
  return pauses
    .map((pause) =>
      pause.resumeDate === null ? { ...pause, resumeDate } : pause,
    )
    .filter((pause) => pause.resumeDate !== pause.startDate);
}
