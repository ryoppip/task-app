import { describe, expect, it } from "vitest";
import {
  countAchievedDays,
  getGrowth,
  getGrowthStages,
  GROWTH_PERIODS,
} from "./growth";

describe("countAchievedDays", () => {
  it("同じ日に複数達成しても1日と数える", () => {
    expect(countAchievedDays([])).toBe(0);
    expect(
      countAchievedDays([
        { logDate: "2026-11-24" },
        { logDate: "2026-11-25" },
        { logDate: "2026-11-25" },
      ]),
    ).toBe(2);
  });

  it("間が空いても日数は減らない", () => {
    expect(
      countAchievedDays([{ logDate: "2026-01-01" }, { logDate: "2026-11-25" }]),
    ).toBe(2);
  });
});

describe("getGrowthStages", () => {
  it.each([
    [30, [0, 10, 20, 30]],
    [60, [0, 20, 40, 60]],
    [90, [0, 30, 60, 90]],
    [180, [0, 60, 120, 180]],
  ] as const)("%i日なら節目は %o", (period, minDays) => {
    expect(getGrowthStages(period).map((stage) => stage.minDays)).toEqual(
      minDays,
    );
  });
});

describe("getGrowth", () => {
  it.each([
    [0, 1],
    [29, 1],
    [30, 2],
    [59, 2],
    [60, 3],
    [89, 3],
    [90, 4],
    [500, 4],
  ])("90日設定で累計%i日は第%i段階", (days, stage) => {
    expect(getGrowth(days, 90).current.stage).toBe(stage);
  });

  it.each([
    [9, 1],
    [10, 2],
    [20, 3],
    [30, 4],
  ])("30日設定で累計%i日は第%i段階", (days, stage) => {
    expect(getGrowth(days, 30).current.stage).toBe(stage);
  });

  it("次の段階までの日数と進み具合を返す", () => {
    expect(getGrowth(0, 90)).toMatchObject({
      daysToNext: 30,
      stageProgress: 0,
    });
    expect(getGrowth(45, 90)).toMatchObject({
      daysToNext: 15,
      stageProgress: 0.5,
    });
    expect(getGrowth(150, 180)).toMatchObject({
      daysToNext: 30,
      stageProgress: 0.5,
    });
  });

  it.each(GROWTH_PERIODS)("%i日設定では、その日数で最終段階になる", (period) => {
    expect(getGrowth(period - 1, period).current.stage).toBe(3);
    expect(getGrowth(period, period)).toMatchObject({
      current: { stage: 4 },
      next: null,
      daysToNext: 0,
      stageProgress: 1,
      bodyProgress: 1,
    });
  });

  it.each(GROWTH_PERIODS)(
    "%i日設定でも、体型は1日ごとに変わり0〜1に収まる",
    (period) => {
      for (let days = 1; days <= period; days += 1) {
        expect(getGrowth(days, period).bodyProgress).toBeGreaterThan(
          getGrowth(days - 1, period).bodyProgress,
        );
      }
      expect(getGrowth(0, period).bodyProgress).toBe(0);
      expect(getGrowth(period * 3, period).bodyProgress).toBe(1);
    },
  );
});
