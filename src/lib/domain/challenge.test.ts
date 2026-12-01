import { describe, expect, it } from "vitest";
import {
  countPlanned,
  getChallengeProgress,
  getChallengeStatus,
  isPausedOn,
} from "./challenge";
import type { Frequency, GoalPause } from "./types";

// 2026-11-02 は月曜
const START = "2026-11-02";
const T = "2026-11-01T00:00:00.000Z";

function goal(overrides: Partial<{
  startDate: string;
  dueDate: string | null;
  pauses: GoalPause[];
  archivedAt: string | null;
}> = {}) {
  return {
    id: "g",
    startDate: START,
    dueDate: "2026-12-01" as string | null, // 30日間
    pauses: [] as GoalPause[],
    archivedAt: null as string | null,
    ...overrides,
  };
}

function habit(frequency: Frequency, overrides = {}) {
  return {
    id: "h",
    goalId: "g",
    frequency,
    createdAt: T,
    archivedAt: null as string | null,
    ...overrides,
  };
}

const log = (logDate: string, habitId = "h") => ({ habitId, logDate });
/** from から n 日分の記録 */
const streak = (from: string, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(`${from}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return log(d.toISOString().slice(0, 10));
  });

describe("getChallengeStatus", () => {
  it("開始前・進行中・一時停止中・完了・終了", () => {
    expect(getChallengeStatus(goal(), "2026-11-01")).toBe("upcoming");
    expect(getChallengeStatus(goal(), START)).toBe("active");
    expect(
      getChallengeStatus(
        goal({ pauses: [{ startDate: "2026-11-05", resumeDate: null }] }),
        "2026-11-06",
      ),
    ).toBe("paused");
    expect(getChallengeStatus(goal(), "2026-12-02")).toBe("completed");
    // 期限前に終えた
    expect(
      getChallengeStatus(goal({ archivedAt: "2026-11-10T03:00:00.000Z" }), "2026-11-20"),
    ).toBe("ended");
    // 期限後に終えた
    expect(
      getChallengeStatus(goal({ archivedAt: "2026-12-05T03:00:00.000Z" }), "2026-12-06"),
    ).toBe("completed");
    // 期限なしは完了にならない
    expect(getChallengeStatus(goal({ dueDate: null }), "2027-06-01")).toBe("active");
  });
});

describe("isPausedOn", () => {
  it("開始日から再開日の前日までが停止中", () => {
    const pauses = [{ startDate: "2026-11-05", resumeDate: "2026-11-08" }];
    expect(isPausedOn(pauses, "2026-11-04")).toBe(false);
    expect(isPausedOn(pauses, "2026-11-05")).toBe(true);
    expect(isPausedOn(pauses, "2026-11-07")).toBe(true);
    expect(isPausedOn(pauses, "2026-11-08")).toBe(false);
  });
});

describe("countPlanned", () => {
  const days = (n: number) => streak(START, n).map((l) => l.logDate);

  it("週3回の90日なら予定はおよそ39回", () => {
    expect(
      countPlanned([habit({ type: "weekly", times: 3 })], [], days(90), []).planned,
    ).toBe(39);
  });

  it("毎日は日数、曜日指定は予定の曜日だけ", () => {
    expect(countPlanned([habit({ type: "daily" })], [], days(14), []).planned).toBe(14);
    expect(
      countPlanned([habit({ type: "weekdays", days: [1, 3, 5] })], [], days(14), [])
        .planned,
    ).toBe(6);
  });

  it("停止中の日は予定にも達成にも数えない", () => {
    const result = countPlanned(
      [habit({ type: "daily" })],
      streak(START, 10),
      days(10),
      [{ startDate: "2026-11-05", resumeDate: "2026-11-08" }],
    );
    expect(result).toEqual({ planned: 7, achieved: 7 });
  });

  it("週N回は回数を超えて達成しても予定回数が上限", () => {
    expect(
      countPlanned([habit({ type: "weekly", times: 2 })], streak(START, 7), days(7), []),
    ).toEqual({ planned: 2, achieved: 2 });
  });

  it("今日の予定は達成するまで数えない", () => {
    expect(
      countPlanned([habit({ type: "daily" })], [], days(3), [], "2026-11-04"),
    ).toEqual({ planned: 2, achieved: 0 });
    expect(
      countPlanned([habit({ type: "daily" })], [log("2026-11-04")], days(3), [], "2026-11-04"),
    ).toEqual({ planned: 3, achieved: 1 });
  });

  it("あとから作った習慣は作成日から数える", () => {
    expect(
      countPlanned(
        [habit({ type: "daily" }, { createdAt: "2026-11-06T00:00:00.000Z" })],
        [],
        days(10),
        [],
      ).planned,
    ).toBe(6);
  });
});

describe("getChallengeProgress", () => {
  it("経過日数・残り日数・達成日数・達成率を分けて出す", () => {
    const habits = [habit({ type: "daily" })];
    // 10日経過、そのうち7日達成
    const logs = [...streak(START, 5), ...streak("2026-11-09", 2)];
    const progress = getChallengeProgress(goal(), habits, logs, "2026-11-11");
    expect(progress).toMatchObject({
      status: "active",
      totalDays: 30,
      elapsedDays: 10,
      remainingDays: 21,
      achievedDays: 7,
      // 今日(11日)はまだ記録がないので、予定は昨日までの9回
      soFar: { planned: 9, achieved: 7 },
      rate: 7 / 9,
      totalPlanned: 30,
      pausedDays: 0,
    });
  });

  it("ほかの目標の習慣は数えない", () => {
    const habits = [habit({ type: "daily" }), habit({ type: "daily" }, { id: "x", goalId: "other" })];
    const progress = getChallengeProgress(goal(), habits, streak(START, 3).map((l) => ({ ...l, habitId: "x" })), "2026-11-04");
    expect(progress.achievedDays).toBe(0);
    expect(progress.soFar.planned).toBe(2);
  });

  it("一時停止中の日は予定回数から除き、期間全体の予定も今日まで除く", () => {
    const progress = getChallengeProgress(
      goal({ pauses: [{ startDate: "2026-11-05", resumeDate: null }] }),
      [habit({ type: "daily" })],
      streak(START, 3),
      "2026-11-06",
    );
    expect(progress).toMatchObject({
      status: "paused",
      elapsedDays: 5,
      pausedDays: 2,
      soFar: { planned: 3, achieved: 3 },
      rate: 1,
      totalPlanned: 28,
    });
  });

  it("期間が終わったら最終日までで数え、残り日数は出さない", () => {
    const progress = getChallengeProgress(goal(), [habit({ type: "daily" })], [], "2026-12-10");
    expect(progress).toMatchObject({
      status: "completed",
      elapsedDays: 30,
      remainingDays: null,
      soFar: { planned: 30, achieved: 0 },
      rate: 0,
    });
  });

  it("開始前は経過0日・予定なし", () => {
    const progress = getChallengeProgress(goal(), [habit({ type: "daily" })], [], "2026-10-30");
    expect(progress).toMatchObject({
      status: "upcoming",
      elapsedDays: 0,
      remainingDays: 30,
      rate: null,
    });
  });

  it("期限なしなら期間・残り・全体の予定は null", () => {
    const progress = getChallengeProgress(goal({ dueDate: null }), [habit({ type: "daily" })], [], "2026-11-03");
    expect(progress).toMatchObject({
      totalDays: null,
      remainingDays: null,
      totalPlanned: null,
      elapsedDays: 2,
    });
  });
});

describe("終えた目標の進捗", () => {
  it("目標と一緒にアーカイブした習慣は、終えた日まで予定に数える", () => {
    const archivedAt = "2026-11-11T03:00:00.000Z"; // 東京では11月11日
    const progress = getChallengeProgress(
      goal({ archivedAt }),
      [habit({ type: "daily" }, { archivedAt })],
      streak(START, 5),
      "2026-11-20",
    );
    expect(progress).toMatchObject({
      status: "ended",
      elapsedDays: 10,
      soFar: { planned: 10, achieved: 5 },
    });
  });

  it("目標より前に削除した習慣は、削除した日の前日まで", () => {
    const progress = getChallengeProgress(
      goal({ archivedAt: "2026-11-11T03:00:00.000Z" }),
      [habit({ type: "daily" }, { archivedAt: "2026-11-06T03:00:00.000Z" })],
      [],
      "2026-11-20",
    );
    expect(progress.soFar.planned).toBe(4);
  });
});
