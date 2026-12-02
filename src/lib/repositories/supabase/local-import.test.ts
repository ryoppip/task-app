import { describe, expect, it } from "vitest";
import type { LocalDatabaseState } from "../local/database";
import {
  buildImportPayload,
  isLocalImportSettled,
  LOCAL_IMPORT_MARKER_KEY,
  summarizeLocalData,
} from "./local-import";

const T = "2026-11-01T00:00:00.000Z";
const base = { createdAt: T, updatedAt: T };

function state(): LocalDatabaseState {
  return {
    profile: null,
    goals: [
      { ...base, id: "g1", name: "体", reason: "", startDate: "2026-11-01", dueDate: null, pauses: [], characterId: "cat", bodyType: "slim", growthPeriod: 30, archivedAt: null, deletedAt: null },
      { ...base, id: "goal-unsorted", name: "これまでの習慣", reason: "", startDate: "2026-11-01", dueDate: null, pauses: [], characterId: "shimaenaga", bodyType: "slim", growthPeriod: 90, archivedAt: null, deletedAt: null },
    ],
    habits: [
      { ...base, id: "h1", goalId: "g1", name: "腕立て", category: "fitness", xp: 10, frequency: { type: "daily" }, target: null, icon: "dumbbell", archivedAt: null },
    ],
    habitLogs: [
      { id: "l1", habitId: "h1", logDate: "2026-11-02", xpAwarded: 10, createdAt: T },
      { id: "l2", habitId: "gone", logDate: "2026-11-02", xpAwarded: 10, createdAt: T },
    ],
    xpTransactions: [
      { id: "x1", habitId: "h1", logDate: "2026-11-02", kind: "earn", amount: 10, createdAt: T },
    ],
    tasks: [
      { ...base, id: "t1", name: "予約", description: "", dueDate: null, priority: "high", goalId: "g1", completedAt: null },
      { ...base, id: "t2", name: "片付け", description: "", dueDate: null, priority: "low", goalId: "deleted-goal", completedAt: null },
    ],
    dailyReviews: [
      { ...base, id: "r1", reviewDate: "2026-11-02", accomplishments: "a", impression: "", tomorrow: "", memo: "" },
    ],
  };
}

describe("summarizeLocalData", () => {
  it("件数を数え、何もなければ null", () => {
    expect(summarizeLocalData(state())).toEqual({ goals: 1, habits: 1, habitLogs: 2, tasks: 2, dailyReviews: 1 });
    expect(summarizeLocalData({ ...state(), goals: [], habits: [], habitLogs: [], xpTransactions: [], tasks: [], dailyReviews: [] })).toBeNull();
  });
});

describe("buildImportPayload", () => {
  let n = 0;
  const newId = () => `new-${++n}`;
  const payload = buildImportPayload(state(), newId);

  it("ID を振り直し、つながりを保つ", () => {
    const goalId = payload.goals[0]?.id;
    expect(goalId).toMatch(/^new-/);
    expect(payload.habits[0]?.goal_id).toBe(goalId);
    expect(payload.habit_logs[0]?.habit_id).toBe(payload.habits[0]?.id);
    expect(payload.xp_transactions[0]?.habit_id).toBe(payload.habits[0]?.id);
    expect(payload.tasks[0]?.goal_id).toBe(goalId);
  });

  it("空の移行用の入れ物・行き先のない記録は送らず、消えた目標のタスクは目標なし", () => {
    expect(payload.goals).toHaveLength(1);
    expect(payload.habit_logs).toHaveLength(1);
    expect(payload.tasks[1]?.goal_id).toBeNull();
  });

  it("列名は snake_case", () => {
    expect(Object.keys(payload.goals[0] ?? {})).toContain("growth_period");
    expect(payload.daily_reviews[0]).toMatchObject({ review_date: "2026-11-02", accomplishments: "a" });
  });
});

describe("isLocalImportSettled", () => {
  it("どれかのアカウントで取り込む・取り込まないを決めたら、もう案内しない", () => {
    expect(isLocalImportSettled(["habit-quest:db", "sb-x-auth-token"])).toBe(false);
    expect(isLocalImportSettled(["habit-quest:db", LOCAL_IMPORT_MARKER_KEY])).toBe(true);
    // 以前のアカウントごとの印
    expect(isLocalImportSettled(["habit-quest:imported:user-1"])).toBe(true);
  });
});
