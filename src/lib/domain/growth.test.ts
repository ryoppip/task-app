import { describe, expect, it } from "vitest";
import {
  countAchievedDays,
  getFinalStage,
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
    [30, [0, 30], "がっちり"],
    [60, [0, 30, 60], "細マッチョ"],
    [90, [0, 30, 60, 90], "マッチョ"],
    [180, [0, 45, 90, 135, 180], "ゴリマッチョ"],
  ] as const)("%i日なら節目は %o で、最終形は%s", (period, minDays, final) => {
    const stages = getGrowthStages(period);
    expect(stages.map((stage) => stage.minDays)).toEqual(minDays);
    expect(getFinalStage(period).labels).toEqual({ slim: final, chubby: final });
  });

  it("段階の並びはどの期間でも同じ", () => {
    expect(getGrowthStages(180).map((stage) => stage.labels.slim)).toEqual([
      "ガリガリ",
      "がっちり",
      "細マッチョ",
      "マッチョ",
      "ゴリマッチョ",
    ]);
    expect(getGrowthStages(30)[0]?.labels.chubby).toBe("ぽってり");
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
    [29, 1],
    [30, 2],
    [100, 2],
  ])("30日設定で累計%i日は第%i段階(がっちりで止まる)", (days, stage) => {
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
    expect(getGrowth(117, 180)).toMatchObject({
      daysToNext: 18,
      stageProgress: 0.6,
    });
  });

  it.each([
    [30, 2, 0.25],
    [60, 3, 0.5],
    [90, 4, 0.75],
    [180, 5, 1],
  ] as const)(
    "%i日設定では、その日数で第%i段階(体型 %f)になり、それ以上は変わらない",
    (period, stage, bodyProgress) => {
      expect(getGrowth(period - 1, period).current.stage).toBe(stage - 1);
      for (const days of [period, period * 3]) {
        expect(getGrowth(days, period)).toMatchObject({
          current: { stage, bodyProgress },
          next: null,
          final: { stage },
          daysToNext: 0,
          stageProgress: 1,
          bodyProgress,
        });
      }
    },
  );

  it.each(GROWTH_PERIODS)(
    "%i日設定でも、体型は1日ごとに変わり、節目では段階の体型と一致する",
    (period) => {
      for (let days = 1; days <= period; days += 1) {
        expect(getGrowth(days, period).bodyProgress).toBeGreaterThan(
          getGrowth(days - 1, period).bodyProgress,
        );
      }
      for (const stage of getGrowthStages(period)) {
        expect(getGrowth(stage.minDays, period).bodyProgress).toBeCloseTo(
          stage.bodyProgress,
        );
      }
    },
  );
});
