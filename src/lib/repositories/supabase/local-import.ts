import { UNSORTED_GOAL_ID } from "@/lib/domain/goal";
import { createId } from "../local/create-id";
import type { LocalDatabaseState } from "../local/database";

/** 取り込むデータの件数(画面の確認用) */
export interface LocalDataSummary {
  goals: number;
  habits: number;
  habitLogs: number;
  tasks: number;
  dailyReviews: number;
}

/** 移行用の入れ物(これまでの習慣)は、習慣が入っているときだけ数える */
function importableGoals(state: LocalDatabaseState) {
  return state.goals.filter(
    (goal) =>
      goal.id !== UNSORTED_GOAL_ID ||
      state.habits.some((habit) => habit.goalId === goal.id),
  );
}

export function summarizeLocalData(state: LocalDatabaseState): LocalDataSummary | null {
  const summary = {
    goals: importableGoals(state).filter((goal) => goal.deletedAt === null).length,
    habits: state.habits.length,
    habitLogs: state.habitLogs.length,
    tasks: state.tasks.length,
    dailyReviews: state.dailyReviews.length,
  };
  return Object.values(summary).some((count) => count > 0) ? summary : null;
}

/**
 * import_local_data 関数に渡すデータ(列名は snake_case)。
 * ID はすべて振り直す(別のアカウントに同じデータを取り込んでも重ならないように)。
 * 行き先のない記録(消えた習慣の記録など)は送らない
 */
export function buildImportPayload(
  state: LocalDatabaseState,
  newId: () => string = createId,
) {
  const ids = new Map<string, string>();
  const mapId = (oldId: string) => {
    const existing = ids.get(oldId);
    if (existing) return existing;
    const id = newId();
    ids.set(oldId, id);
    return id;
  };

  const goals = importableGoals(state).map((goal) => ({
    id: mapId(goal.id),
    name: goal.name,
    reason: goal.reason,
    start_date: goal.startDate,
    due_date: goal.dueDate,
    pauses: goal.pauses,
    character_id: goal.characterId,
    body_type: goal.bodyType,
    growth_period: goal.growthPeriod,
    archived_at: goal.archivedAt,
    deleted_at: goal.deletedAt,
    created_at: goal.createdAt,
    updated_at: goal.updatedAt,
  }));
  const goalIds = new Set(importableGoals(state).map((goal) => goal.id));

  const habits = state.habits
    .filter((habit) => goalIds.has(habit.goalId))
    .map((habit) => ({
      id: mapId(habit.id),
      goal_id: mapId(habit.goalId),
      name: habit.name,
      category: habit.category,
      xp: habit.xp,
      frequency: habit.frequency,
      target: habit.target,
      icon: habit.icon,
      archived_at: habit.archivedAt,
      created_at: habit.createdAt,
      updated_at: habit.updatedAt,
    }));
  const habitIds = new Set(
    state.habits.filter((habit) => goalIds.has(habit.goalId)).map((habit) => habit.id),
  );

  return {
    goals,
    habits,
    habit_logs: state.habitLogs
      .filter((log) => habitIds.has(log.habitId))
      .map((log) => ({
        id: mapId(log.id),
        habit_id: mapId(log.habitId),
        log_date: log.logDate,
        xp_awarded: log.xpAwarded,
        created_at: log.createdAt,
      })),
    xp_transactions: state.xpTransactions
      .filter((transaction) => habitIds.has(transaction.habitId))
      .map((transaction) => ({
        id: mapId(transaction.id),
        habit_id: mapId(transaction.habitId),
        log_date: transaction.logDate,
        kind: transaction.kind,
        amount: transaction.amount,
        created_at: transaction.createdAt,
      })),
    tasks: state.tasks.map((task) => ({
      id: mapId(task.id),
      name: task.name,
      description: task.description,
      due_date: task.dueDate,
      priority: task.priority,
      goal_id: task.goalId !== null && goalIds.has(task.goalId) ? mapId(task.goalId) : null,
      completed_at: task.completedAt,
      created_at: task.createdAt,
      updated_at: task.updatedAt,
    })),
    daily_reviews: state.dailyReviews.map((review) => ({
      id: mapId(review.id),
      review_date: review.reviewDate,
      accomplishments: review.accomplishments,
      impression: review.impression,
      tomorrow: review.tomorrow,
      memo: review.memo,
      created_at: review.createdAt,
      updated_at: review.updatedAt,
    })),
  };
}

/**
 * このブラウザのデータを、どれかのアカウントに取り込んだ(または取り込まないと決めた)印。
 * 1つのブラウザのデータは1回だけ扱い、ほかのアカウントでは案内しない
 */
export const LOCAL_IMPORT_MARKER_KEY = "habit-quest:local-import";

/** 以前のアカウントごとの印(habit-quest:imported:<ユーザーID>)も、決めた印として扱う */
export function isLocalImportSettled(storageKeys: string[]): boolean {
  return storageKeys.some(
    (key) => key === LOCAL_IMPORT_MARKER_KEY || key.startsWith("habit-quest:imported:"),
  );
}
