import { beforeEach, describe, expect, it } from "vitest";
import type { Repositories } from "../types";
import {
  LOCAL_STORAGE_KEY,
  UNSORTED_GOAL_ID,
  type StorageLike,
} from "./database";
import { createLocalRepositories } from "./local-repositories";

const TODAY = "2026-11-25";

function createMemoryStorage() {
  const data = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
  return { data, storage };
}

let data: Map<string, string>;
let storage: StorageLike;
let repos: Repositories;

function open(): Repositories {
  return createLocalRepositories({
    getStorage: () => storage,
    now: () => new Date("2026-11-25T03:00:00.000Z"),
  });
}

async function totalXp(): Promise<number> {
  const transactions = await repos.achievements.listXpTransactions();
  return transactions.reduce((sum, item) => sum + item.amount, 0);
}

function createGoal(name = "体を引き締める") {
  return repos.goals.create({
    name,
    reason: "",
    startDate: TODAY,
    dueDate: null,
    characterId: "kiwi",
    bodyType: "slim",
    growthPeriod: 90,
  });
}

async function createHabit(xp = 50, goalId?: string) {
  return repos.habits.create({
    goalId: goalId ?? (await createGoal()).id,
    name: "筋トレ",
    category: "fitness",
    xp,
    frequency: { type: "daily" },
    target: null,
    icon: "dumbbell",
    timeOfDay: "anytime",
  });
}

beforeEach(() => {
  ({ data, storage } = createMemoryStorage());
  repos = open();
});

describe("保存", () => {
  it("開き直してもデータが残る", async () => {
    await repos.profile.update({ displayName: "テスト" });
    const habit = await createHabit();
    repos = open();
    expect((await repos.profile.get()).displayName).toBe("テスト");
    expect(await repos.habits.list()).toEqual([habit]);
  });

  it("選んだキャラクターと体型が残る", async () => {
    expect((await repos.profile.get()).characterId).toBe("shimaenaga");
    await repos.profile.update({
      characterId: "kiwi",
      bodyType: "chubby",
      growthPeriod: 180,
    });
    repos = open();
    expect(await repos.profile.get()).toMatchObject({
      characterId: "kiwi",
      bodyType: "chubby",
      growthPeriod: 180,
    });
  });

  it.each([undefined, "unknown", 45])(
    "キャラクター・体型・期間が %s の古いデータは、初期値になる",
    async (value) => {
      const profile = {
        id: "a",
        displayName: "旧データ",
        characterId: value,
        bodyType: value,
        growthPeriod: value,
      };
      data.set(
        LOCAL_STORAGE_KEY,
        JSON.stringify({ version: 1, state: { profile } }),
      );
      expect(await repos.profile.get()).toMatchObject({
        displayName: "旧データ",
        characterId: "shimaenaga",
        bodyType: "slim",
        growthPeriod: 90,
      });
    },
  );

  it("壊れたデータを上書きしない", async () => {
    data.set(LOCAL_STORAGE_KEY, "{broken");
    await expect(repos.profile.get()).rejects.toMatchObject({
      code: "corrupted_data",
    });
    await expect(createHabit()).rejects.toMatchObject({
      code: "corrupted_data",
    });
    expect(data.get(LOCAL_STORAGE_KEY)).toBe("{broken");
  });

  it("書き込みに失敗したらエラーにする", async () => {
    storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    await expect(createHabit()).rejects.toMatchObject({ code: "storage_full" });
  });

  it("存在しないデータの更新・削除はエラーにする", async () => {
    await expect(repos.goals.archive("none")).rejects.toMatchObject({
      code: "not_found",
    });
    await expect(
      repos.tasks.update("none", { name: "x" }),
    ).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("達成と XP", () => {
  it("同じ日に2回達成しても XP は1回分", async () => {
    const { id } = await createHabit();
    const key = { habitId: id, logDate: TODAY };
    const first = await repos.achievements.complete(key);
    const second = await repos.achievements.complete(key);
    expect(second).toEqual(first);
    expect(await repos.achievements.listLogs()).toHaveLength(1);
    expect(await totalXp()).toBe(50);
  });

  it("取り消すと XP も戻り、二重に取り消しても減らない", async () => {
    const { id } = await createHabit();
    const key = { habitId: id, logDate: TODAY };
    await repos.achievements.complete(key);
    await repos.achievements.cancel(key);
    expect(await repos.achievements.cancel(key)).toBeNull();
    expect(await totalXp()).toBe(0);
    const transactions = await repos.achievements.listXpTransactions();
    expect(transactions.map((item) => item.kind)).toEqual(["earn", "revoke"]);
  });

  it("XP 設定を変えても、過去の獲得分と取消額は変わらない", async () => {
    const { id } = await createHabit(50);
    const key = { habitId: id, logDate: TODAY };
    await repos.achievements.complete(key);
    await repos.habits.update(id, { xp: 999 });
    expect(await totalXp()).toBe(50);
    await repos.achievements.cancel(key);
    expect(await totalXp()).toBe(0);
  });

  it("未来日・不正な日付・アーカイブ済みの習慣は達成できない", async () => {
    const { id } = await createHabit();
    const complete = (logDate: string) =>
      repos.achievements.complete({ habitId: id, logDate });
    await expect(complete("2026-11-26")).rejects.toMatchObject({
      code: "invalid_input",
    });
    await expect(complete("2026-02-30")).rejects.toMatchObject({
      code: "invalid_input",
    });
    await repos.habits.archive(id);
    await expect(complete(TODAY)).rejects.toMatchObject({
      code: "invalid_input",
    });
    expect(await totalXp()).toBe(0);
  });

  it("アーカイブしても過去の記録と XP は残る", async () => {
    const { id } = await createHabit();
    await repos.achievements.complete({ habitId: id, logDate: TODAY });
    await repos.habits.archive(id);
    expect(await repos.achievements.listLogs()).toHaveLength(1);
    expect(await totalXp()).toBe(50);
  });
});

describe("関連データ", () => {
  it("習慣は取り組み中の目標にしか入れられない", async () => {
    await expect(createHabit(50, "none")).rejects.toMatchObject({
      code: "invalid_input",
    });
    const goal = await createGoal();
    await repos.goals.archive(goal.id);
    await expect(createHabit(50, goal.id)).rejects.toMatchObject({
      code: "invalid_input",
    });
  });

  it("新しい習慣はいちばん後ろに並び、並べ替えられる", async () => {
    const goal = await createGoal();
    const a = await createHabit(10, goal.id);
    const b = await createHabit(10, goal.id);
    expect([a.sortOrder, b.sortOrder]).toEqual([0, 1]);
    await repos.habits.reorder([b.id, a.id]);
    const habits = await repos.habits.list();
    expect(habits.find((x) => x.id === b.id)?.sortOrder).toBe(0);
    expect(habits.find((x) => x.id === a.id)?.sortOrder).toBe(1);
  });

  it("時間帯・並び順のない以前の習慣は「いつでも」・作った順", async () => {
    const base = { goalId: UNSORTED_GOAL_ID, category: "life", xp: 10, frequency: { type: "daily" }, target: null, icon: "pen-line", archivedAt: null };
    data.set(LOCAL_STORAGE_KEY, JSON.stringify({ version: 1, state: { habits: [
      { ...base, id: "late", name: "後", createdAt: "2026-11-02T00:00:00.000Z", updatedAt: "2026-11-02T00:00:00.000Z" },
      { ...base, id: "early", name: "先", createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-01T00:00:00.000Z" },
    ] } }));
    const habits = await repos.habits.list();
    expect(habits.map((x) => [x.id, x.timeOfDay, x.sortOrder])).toEqual([
      ["late", "anytime", 1],
      ["early", "anytime", 0],
    ]);
  });

  it("習慣を別の目標に移せる。終えた目標には移せない", async () => {
    const habit = await createHabit();
    const other = await createGoal("別の目標");
    expect((await repos.habits.update(habit.id, { goalId: other.id })).goalId).toBe(other.id);
    await repos.goals.archive(other.id);
    const third = await createGoal("3つ目");
    await repos.goals.archive(third.id);
    await expect(
      repos.habits.update(habit.id, { goalId: third.id }),
    ).rejects.toMatchObject({ code: "invalid_input" });
  });

  it("目標を終えると、その目標の習慣もアーカイブされ、記録と XP は残る", async () => {
    const goal = await createGoal();
    const habit = await createHabit(50, goal.id);
    const other = await createHabit(30);
    await repos.achievements.complete({ habitId: habit.id, logDate: TODAY });

    const archived = await repos.goals.archive(goal.id);
    expect(archived.archivedAt).not.toBeNull();
    const habits = await repos.habits.list();
    expect(habits.find((item) => item.id === habit.id)?.archivedAt).toBe(
      archived.archivedAt,
    );
    expect(habits.find((item) => item.id === other.id)?.archivedAt).toBeNull();
    expect(await repos.achievements.listLogs()).toHaveLength(1);
    expect(await totalXp()).toBe(50);
  });

  it("目標を削除すると習慣もアーカイブされ、記録と XP は残る。削除した目標には習慣を入れられない", async () => {
    const goal = await createGoal();
    const habit = await createHabit(50, goal.id);
    await repos.achievements.complete({ habitId: habit.id, logDate: TODAY });

    const removed = await repos.goals.remove(goal.id);
    expect(removed.deletedAt).not.toBeNull();
    expect(removed.archivedAt).not.toBeNull();
    expect((await repos.habits.list())[0]?.archivedAt).not.toBeNull();
    expect(await totalXp()).toBe(50);
    await expect(createHabit(10, goal.id)).rejects.toMatchObject({
      code: "invalid_input",
    });
  });

  it("一時停止と再開。停止中の二重停止・停止していない再開はエラー", async () => {
    const goal = await createGoal();
    const paused = await repos.goals.pause(goal.id);
    expect(paused.pauses).toEqual([{ startDate: TODAY, resumeDate: null }]);
    await expect(repos.goals.pause(goal.id)).rejects.toMatchObject({
      code: "invalid_input",
    });
    // 同じ日に再開すると、停止の記録は残さない
    expect((await repos.goals.resume(goal.id)).pauses).toEqual([]);
    await expect(repos.goals.resume(goal.id)).rejects.toMatchObject({
      code: "invalid_input",
    });
  });

  it("翌日に再開すると停止期間が残り、停止中に終えると停止も閉じる", async () => {
    const goal = await createGoal();
    await repos.goals.pause(goal.id);
    let day = "2026-11-27T03:00:00.000Z";
    repos = createLocalRepositories({
      getStorage: () => storage,
      now: () => new Date(day),
    });
    expect((await repos.goals.resume(goal.id)).pauses).toEqual([
      { startDate: TODAY, resumeDate: "2026-11-27" },
    ]);
    await repos.goals.pause(goal.id);
    day = "2026-11-29T03:00:00.000Z";
    const archived = await repos.goals.archive(goal.id);
    expect(archived.pauses.at(-1)).toEqual({
      startDate: "2026-11-27",
      resumeDate: "2026-11-29",
    });
    await expect(repos.goals.pause(goal.id)).rejects.toMatchObject({
      code: "invalid_input",
    });
  });

  it("終えた目標も削除でき、終えた日は変わらない", async () => {
    const goal = await createGoal();
    const archived = await repos.goals.archive(goal.id);
    const removed = await repos.goals.remove(goal.id);
    expect(removed.archivedAt).toBe(archived.archivedAt);
    expect(removed.deletedAt).not.toBeNull();
  });

  it("キャラクターのない目標は、全体設定と期限から引き継ぐ", async () => {
    const t = "2026-11-01T00:00:00.000Z";
    const base = { createdAt: t, updatedAt: t, reason: "", archivedAt: null };
    data.set(
      LOCAL_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          profile: {
            id: "p",
            createdAt: t,
            updatedAt: t,
            displayName: "",
            characterId: "panda",
            bodyType: "chubby",
            growthPeriod: 180,
          },
          goals: [
            { ...base, id: "a", name: "期限なし", dueDate: null },
            // 11月1日を1日目として60日間
            { ...base, id: "b", name: "60日", dueDate: "2026-12-30" },
          ],
        },
      }),
    );
    const goals = await repos.goals.list();
    expect(goals[0]).toMatchObject({
      characterId: "panda",
      bodyType: "chubby",
      growthPeriod: 180,
    });
    expect(goals[1]).toMatchObject({ characterId: "panda", growthPeriod: 60 });
  });

  it("目標の導入前の習慣は「これまでの習慣」にまとめる", async () => {
    data.set(
      LOCAL_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          habits: [
            {
              id: "h1",
              createdAt: "2026-11-01T00:00:00.000Z",
              updatedAt: "2026-11-01T00:00:00.000Z",
              name: "読書",
              category: "reading",
              xp: 10,
              frequency: { type: "daily" },
              target: null,
              icon: "book-open",
              archivedAt: null,
            },
          ],
          goals: [
            {
              id: "g-old",
              createdAt: "2026-11-01T00:00:00.000Z",
              updatedAt: "2026-11-01T00:00:00.000Z",
              name: "古い目標",
              description: "理由",
              category: "work",
              startDate: "2026-11-01",
              dueDate: null,
              manualProgress: 0,
            },
          ],
        },
      }),
    );
    expect((await repos.habits.list())[0]?.goalId).toBe(UNSORTED_GOAL_ID);
    const goals = await repos.goals.list();
    expect(goals).toContainEqual({
      id: "g-old",
      createdAt: "2026-11-01T00:00:00.000Z",
      updatedAt: "2026-11-01T00:00:00.000Z",
      name: "古い目標",
      reason: "理由",
      startDate: "2026-11-01",
      dueDate: null,
      pauses: [],
      characterId: "shimaenaga",
      bodyType: "slim",
      growthPeriod: 90,
      archivedAt: null,
      deletedAt: null,
    });
    expect(goals.find((goal) => goal.id === UNSORTED_GOAL_ID)).toMatchObject({
      name: "これまでの習慣",
      archivedAt: null,
    });
    // 書き込むと移行後の形で保存され、続けて習慣を追加できる
    await createHabit(10, UNSORTED_GOAL_ID);
    expect(await repos.habits.list()).toHaveLength(2);
  });

  it("タスクの作成・完了・削除。完了しても XP は増えない", async () => {
    const goal = await createGoal();
    const task = await repos.tasks.create({
      name: "ジムの見学を予約する",
      description: "",
      dueDate: TODAY,
      priority: "high",
      goalId: goal.id,
      completedAt: null,
    });
    const done = await repos.tasks.update(task.id, {
      completedAt: "2026-11-25T03:00:00.000Z",
    });
    expect(done.completedAt).not.toBeNull();
    expect(await totalXp()).toBe(0);
    repos = open();
    expect((await repos.tasks.list())[0]?.completedAt).toBe(done.completedAt);
    await repos.tasks.remove(task.id);
    expect(await repos.tasks.list()).toEqual([]);
  });
});
