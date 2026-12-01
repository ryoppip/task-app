import { describe, expect, it } from "vitest";
import { getStreak, getWeekProgress, isDueOn } from "./schedule";
import type { Frequency } from "./types";

// 2026-11-23 は月曜日
const MONDAY = "2026-11-23";

function habit(frequency: Frequency, overrides = {}) {
  return {
    id: "h",
    frequency,
    createdAt: "2026-11-01T00:00:00.000Z",
    archivedAt: null,
    ...overrides,
  };
}

const log = (logDate: string, habitId = "h") => ({ habitId, logDate });

describe("isDueOn", () => {
  it("毎日の習慣は毎日対象", () => {
    expect(isDueOn(habit({ type: "daily" }), MONDAY, [])).toBe(true);
  });

  it("曜日指定は、その曜日だけ対象", () => {
    const monWed = habit({ type: "weekdays", days: [1, 3] });
    expect(isDueOn(monWed, "2026-11-23", [])).toBe(true);
    expect(isDueOn(monWed, "2026-11-24", [])).toBe(false);
    expect(isDueOn(monWed, "2026-11-25", [])).toBe(true);
  });

  it("週N回は、その週の回数に届くまで対象", () => {
    const twice = habit({ type: "weekly", times: 2 });
    const logs = [log("2026-11-23"), log("2026-11-24")];
    expect(isDueOn(twice, "2026-11-24", logs)).toBe(true);
    expect(isDueOn(twice, "2026-11-25", logs)).toBe(false);
    // 週が変われば、また対象になる
    expect(isDueOn(twice, "2026-11-30", logs)).toBe(true);
  });

  it("削除した習慣は対象外", () => {
    const archived = habit(
      { type: "daily" },
      { archivedAt: "2026-11-20T00:00:00.000Z" },
    );
    expect(isDueOn(archived, MONDAY, [])).toBe(false);
  });
});

describe("getWeekProgress", () => {
  it("頻度ごとに予定回数を数える", () => {
    const habits = [
      habit({ type: "daily" }, { id: "a" }),
      habit({ type: "weekdays", days: [1, 3, 5] }, { id: "b" }),
      habit({ type: "weekly", times: 3 }, { id: "c" }),
    ];
    expect(getWeekProgress(habits, [], MONDAY)).toEqual({
      planned: 7 + 3 + 3,
      achieved: 0,
      rate: 0,
    });
  });

  it("予定より多く達成しても、上限は予定回数", () => {
    const twice = habit({ type: "weekly", times: 2 });
    const logs = ["23", "24", "25"].map((day) => log(`2026-11-${day}`));
    expect(getWeekProgress([twice], logs, MONDAY)).toMatchObject({
      planned: 2,
      achieved: 2,
      rate: 1,
    });
  });

  it("週の途中で作った習慣は、作った日から数える", () => {
    // 日本時間の 11/26(木) に作成
    const created = habit(
      { type: "daily" },
      { createdAt: "2026-11-25T15:30:00.000Z" },
    );
    expect(getWeekProgress([created], [], MONDAY).planned).toBe(4);
  });

  it("作る前の日を後から記録したら、その日から数える", () => {
    const created = habit(
      { type: "daily" },
      { createdAt: "2026-11-27T00:00:00.000Z" },
    );
    const logs = [log("2026-11-24")];
    expect(getWeekProgress([created], logs, MONDAY)).toMatchObject({
      planned: 6,
      achieved: 1,
    });
  });

  it("削除した日からは数えない", () => {
    const archived = habit(
      { type: "daily" },
      { archivedAt: "2026-11-25T03:00:00.000Z" },
    );
    expect(getWeekProgress([archived], [], MONDAY).planned).toBe(2);
  });

  it("予定がなければ達成率は null", () => {
    expect(getWeekProgress([], [], MONDAY).rate).toBeNull();
  });
});

describe("getStreak", () => {
  // 2026-11-23 は月曜
  const daily = { id: "h", frequency: { type: "daily" } as const };
  const days = (...dates: string[]) => dates.map((date) => log(date));

  it("毎日: 今日から途切れずに達成した日数", () => {
    expect(getStreak(daily, [], "2026-11-25")).toEqual({ count: 0, unit: "day" });
    expect(
      getStreak(daily, days("2026-11-23", "2026-11-24", "2026-11-25"), "2026-11-25"),
    ).toEqual({ count: 3, unit: "day" });
  });

  it("今日まだでも、昨日まで続いていれば途切れない。昨日抜けたら0", () => {
    expect(getStreak(daily, days("2026-11-23", "2026-11-24"), "2026-11-25").count).toBe(2);
    expect(getStreak(daily, days("2026-11-23"), "2026-11-25").count).toBe(0);
  });

  it("ほかの習慣の記録は数えない", () => {
    expect(getStreak(daily, [log("2026-11-25", "other")], "2026-11-25").count).toBe(0);
  });

  it("曜日指定: 予定のない曜日は飛ばす", () => {
    const mwf = { id: "h", frequency: { type: "weekdays", days: [1, 3, 5] } as Frequency };
    // 月・水・金 と達成し、土曜(予定なし)に見る
    expect(
      getStreak(mwf, days("2026-11-23", "2026-11-25", "2026-11-27"), "2026-11-28"),
    ).toEqual({ count: 3, unit: "day" });
    // 水曜が抜けている
    expect(getStreak(mwf, days("2026-11-23", "2026-11-27"), "2026-11-28").count).toBe(1);
  });

  it("週N回: 回数に届いた週の数。今週がまだでも先週までで数える", () => {
    const weekly = { id: "h", frequency: { type: "weekly", times: 2 } as Frequency };
    const logs = days(
      "2026-11-09", "2026-11-11", // 2週前: 2回
      "2026-11-17", "2026-11-20", // 先週: 2回
      "2026-11-23", // 今週: 1回
    );
    expect(getStreak(weekly, logs, "2026-11-24")).toEqual({ count: 2, unit: "week" });
    expect(getStreak(weekly, [...logs, log("2026-11-24")], "2026-11-24").count).toBe(3);
  });
});
