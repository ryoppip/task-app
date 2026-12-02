import { describe, expect, it } from "vitest";
import {
  achievementsByCategory,
  achievementsByGoal,
  countByDay,
  countPlannedBetween,
  dayDetail,
  heatLevel,
  monthGrid,
  monthlyActivity,
  weeklyRates,
  yearGrid,
} from "./stats";

const T = "2026-11-01T00:00:00.000Z";
const log = (logDate: string, habitId = "h1", xpAwarded = 10) => ({
  habitId,
  logDate,
  xpAwarded,
});
const habit = (id: string, goalId: string, overrides = {}) => ({
  id,
  goalId,
  name: id,
  category: "fitness" as const,
  frequency: { type: "daily" } as const,
  createdAt: T,
  archivedAt: null as string | null,
  ...overrides,
});
const goal = (id: string, overrides = {}) => ({
  id,
  name: `目標${id}`,
  pauses: [] as { startDate: string; resumeDate: string | null }[],
  deletedAt: null as string | null,
  ...overrides,
});

describe("ヒートマップ", () => {
  it("日ごとの達成数と濃さ", () => {
    const counts = countByDay([log("2026-11-02"), log("2026-11-02", "h2"), log("2026-11-03")]);
    expect(counts.get("2026-11-02")).toBe(2);
    expect([0, 1, 2, 3, 4, 9].map(heatLevel)).toEqual([0, 1, 2, 3, 4, 4]);
  });

  it("月のカレンダーは月曜始まりで、月の外は null", () => {
    // 2026年12月1日は火曜、31日は木曜
    const weeks = monthGrid("2026-12");
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(weeks[4]?.slice(3)).toEqual(["2026-12-31", null, null, null]);
  });

  it("年間表示は今週を最後の列にした53週", () => {
    const weeks = yearGrid("2026-12-02");
    expect(weeks).toHaveLength(53);
    expect(weeks[52]?.[0]).toBe("2026-11-30");
    expect(weeks[0]?.[0]).toBe("2025-12-01");
  });
});

describe("達成率", () => {
  it("期間の予定と達成。削除した目標と一時停止の日は数えない", () => {
    const goals = [
      goal("g1", { pauses: [{ startDate: "2026-11-04", resumeDate: "2026-11-06" }] }),
      goal("g2", { deletedAt: T }),
    ];
    const habits = [habit("h1", "g1"), habit("h2", "g2")];
    const logs = [log("2026-11-02"), log("2026-11-03"), log("2026-11-02", "h2")];
    // 11/2〜11/7(今日)、停止2日、今日は未達成なので数えない → 予定3回
    expect(
      countPlannedBetween(goals, habits, logs, "2026-11-02", "2026-11-30", "2026-11-07"),
    ).toEqual({ planned: 3, achieved: 2 });
  });

  it("週ごとの達成率は古い順で今週が最後", () => {
    const rates = weeklyRates([goal("g1")], [habit("h1", "g1")], [log("2026-11-30")], "2026-12-01", 2);
    expect(rates.map((r) => r.weekStart)).toEqual(["2026-11-23", "2026-11-30"]);
    expect(rates[1]).toMatchObject({ planned: 1, achieved: 1, rate: 1 });
    expect(rates[0]).toMatchObject({ planned: 7, achieved: 0, rate: 0 });
  });
});

describe("月ごとの活動", () => {
  it("達成回数と、取り消しを差し引いた XP", () => {
    const result = monthlyActivity(
      [log("2026-11-30"), log("2026-12-01"), log("2026-12-02")],
      [
        { logDate: "2026-12-01", amount: 10 },
        { logDate: "2026-12-02", amount: 10 },
        { logDate: "2026-12-02", amount: -10 },
        { logDate: "2026-11-30", amount: 50 },
      ],
      "2026-12-02",
      3,
    );
    expect(result).toEqual([
      { month: "2026-10", achievements: 0, xp: 0 },
      { month: "2026-11", achievements: 1, xp: 50 },
      { month: "2026-12", achievements: 2, xp: 10 },
    ]);
  });
});

describe("内訳", () => {
  const goals = [goal("g1"), goal("g2"), goal("gone", { deletedAt: T }), goal("goal-unsorted")];
  const habits = [
    habit("a", "g1"),
    habit("b", "g2", { category: "reading" }),
    habit("c", "gone"),
    habit("d", "goal-unsorted"),
  ];
  const logs = [log("2026-11-01", "a"), log("2026-11-01", "b"), log("2026-11-02", "b"), log("2026-11-01", "c"), log("2026-11-01", "d")];

  it("目標別は多い順で、削除・移行用・不明は「その他」として最後", () => {
    expect(achievementsByGoal(goals, habits, logs)).toEqual([
      { key: "g2", label: "目標g2", count: 2 },
      { key: "g1", label: "目標g1", count: 1 },
      { key: "other", label: "その他", count: 2 },
    ]);
  });

  it("カテゴリー別", () => {
    expect(achievementsByCategory(habits, logs).map((b) => [b.label, b.count])).toEqual([
      ["筋トレ・健康", 3],
      ["読書", 2],
    ]);
  });
});

describe("dayDetail", () => {
  it("その日に達成した習慣と目標", () => {
    expect(
      dayDetail("2026-11-01", [log("2026-11-01", "a", 30), log("2026-11-02", "a"), log("2026-11-01", "x")], [habit("a", "g1")], [goal("g1")]),
    ).toEqual([
      { habitId: "a", habitName: "a", goalName: "目標g1", xp: 30 },
      { habitId: "x", habitName: "削除した習慣", goalName: null, xp: 10 },
    ]);
  });
});
