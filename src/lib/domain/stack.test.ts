import { describe, expect, it } from "vitest";
import {
  countByDay,
  dayDetail,
  heatLevel,
  monthGrid,
  summarize,
  yearGrid,
} from "./stack";

const log = (logDate: string, habitId = "h1", xpAwarded = 10) => ({ habitId, logDate, xpAwarded });

describe("カレンダー", () => {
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

describe("summarize", () => {
  const TODAY = "2026-12-07";

  it("合計・できた日数・連続日数", () => {
    const logs = [
      log("2026-11-01"), log("2026-11-02"), log("2026-11-03"), log("2026-11-04"), // 4日連続
      log("2026-12-05"), log("2026-12-06"), log("2026-12-06", "h2"), log("2026-12-07"),
    ];
    expect(summarize(logs, TODAY)).toEqual({
      total: 8,
      activeDays: 7,
      currentStreak: 3,
      longestStreak: 4,
    });
  });

  it("今日まだでも、昨日まで続いていれば連続のまま。昨日も抜けたら0", () => {
    expect(summarize([log("2026-12-05"), log("2026-12-06")], TODAY).currentStreak).toBe(2);
    expect(summarize([log("2026-12-05")], TODAY).currentStreak).toBe(0);
  });

  it("記録がなければすべて0", () => {
    expect(summarize([], TODAY)).toEqual({ total: 0, activeDays: 0, currentStreak: 0, longestStreak: 0 });
  });
});

describe("dayDetail", () => {
  it("その日に達成した習慣と目標", () => {
    expect(
      dayDetail(
        "2026-11-01",
        [log("2026-11-01", "a", 30), log("2026-11-02", "a"), log("2026-11-01", "x")],
        [{ id: "a", name: "腕立て", goalId: "g1" }],
        [{ id: "g1", name: "体", deletedAt: null }],
      ),
    ).toEqual([
      { habitId: "a", habitName: "腕立て", goalName: "体", xp: 30 },
      { habitId: "x", habitName: "削除した習慣", goalName: null, xp: 10 },
    ]);
  });
});
