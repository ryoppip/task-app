import { describe, expect, it } from "vitest";
import { habitStampCard, monthGrid } from "./stack";
import type { Frequency } from "./types";

describe("monthGrid", () => {
  it("月曜始まりで、月の外は null", () => {
    // 2026年12月1日は火曜、31日は木曜
    const weeks = monthGrid("2026-12");
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(weeks[4]?.slice(3)).toEqual(["2026-12-31", null, null, null]);
  });
});

describe("habitStampCard", () => {
  const habit = (frequency: Frequency, createdAt = "2026-11-01T00:00:00.000Z") => ({ id: "h", frequency, createdAt });
  const log = (logDate: string, habitId = "h") => ({ habitId, logDate });
  const stateOn = (card: ReturnType<typeof habitStampCard>, date: string) =>
    card.weeks.flat().find((stamp) => stamp?.date === date)?.state;

  it("できた・まだ・これから。ほかの習慣の記録は数えない", () => {
    const card = habitStampCard(
      habit({ type: "daily" }),
      [log("2026-12-01"), log("2026-12-03"), log("2026-12-02", "other")],
      "2026-12",
      "2026-12-07",
    );
    expect(stateOn(card, "2026-12-01")).toBe("done");
    expect(stateOn(card, "2026-12-02")).toBe("missed");
    expect(stateOn(card, "2026-12-08")).toBe("future");
    expect(card.doneDays).toBe(2);
  });

  it("曜日指定の休みの日と、習慣を作る前は「やらない日」", () => {
    // 月・水・金。12月2日(水)に作った
    const card = habitStampCard(
      habit({ type: "weekdays", days: [1, 3, 5] }, "2026-12-02T03:00:00.000Z"),
      [],
      "2026-12",
      "2026-12-07",
    );
    expect(stateOn(card, "2026-12-01")).toBe("off"); // 作る前
    expect(stateOn(card, "2026-12-02")).toBe("missed"); // 水
    expect(stateOn(card, "2026-12-03")).toBe("off"); // 木
    expect(stateOn(card, "2026-12-07")).toBe("missed"); // 月
  });

  it("休みの日や作る前でも、記録があれば「できた」", () => {
    const card = habitStampCard(
      habit({ type: "weekdays", days: [1] }, "2026-12-05T00:00:00.000Z"),
      [log("2026-12-02")],
      "2026-12",
      "2026-12-07",
    );
    expect(stateOn(card, "2026-12-02")).toBe("done");
  });
});
