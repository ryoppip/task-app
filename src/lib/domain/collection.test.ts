import { describe, expect, it } from "vitest";
import { getAnimalBook, getCollection } from "./collection";
import type { Goal } from "./types";

function goal(id: string, overrides: Partial<Goal> = {}): Goal {
  return {
    id,
    createdAt: `2026-11-0${id.length}T00:00:00.000Z`,
    updatedAt: "2026-11-01T00:00:00.000Z",
    name: id,
    reason: "",
    startDate: "2026-11-01",
    dueDate: null,
    pauses: [],
    characterId: "cat",
    bodyType: "slim",
    growthPeriod: 30,
    archivedAt: null,
    deletedAt: null,
    ...overrides,
  };
}

const habits = [
  { id: "h1", goalId: "a" },
  { id: "h2", goalId: "bb" },
  { id: "h3", goalId: "ccc" },
];
const days = (habitId: string, n: number) =>
  Array.from({ length: n }, (_, i) => ({
    habitId,
    logDate: `2026-11-${String(i + 1).padStart(2, "0")}`,
  }));

describe("getCollection", () => {
  it("取り組み中が先で新しい順。削除・移行用は出さない", () => {
    const goals = [
      goal("a"),
      goal("bb", { archivedAt: "2026-11-20T00:00:00.000Z" }),
      goal("ccc"),
      goal("dddd", { deletedAt: "2026-11-20T00:00:00.000Z" }),
      goal("goal-unsorted"),
    ];
    expect(getCollection(goals, habits, []).map((e) => [e.goal.id, e.finished])).toEqual([
      ["ccc", false],
      ["a", false],
      ["bb", true],
    ]);
  });

  it("目標ごとの成長", () => {
    const [entry] = getCollection([goal("a")], habits, days("h1", 30));
    expect(entry?.growth.current.labels.slim).toBe("がっちり");
  });
});

describe("getAnimalBook", () => {
  it("8種類を決まった順で、いちばん育った子と数を出す", () => {
    const entries = getCollection(
      [goal("a"), goal("bb"), goal("ccc", { characterId: "kiwi" })],
      habits,
      [...days("h1", 3), ...days("h2", 20)],
    );
    const book = getAnimalBook(entries);
    expect(book).toHaveLength(8);
    expect(book[0]).toMatchObject({ characterId: "shimaenaga", best: null, count: 0 });
    const cat = book.find((b) => b.characterId === "cat");
    expect(cat?.count).toBe(2);
    expect(cat?.best?.goal.id).toBe("bb");
    expect(book.find((b) => b.characterId === "kiwi")?.count).toBe(1);
  });
});
