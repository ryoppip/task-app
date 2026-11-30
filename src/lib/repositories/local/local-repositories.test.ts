import { beforeEach, describe, expect, it } from "vitest";
import type { Repositories } from "../types";
import { LOCAL_STORAGE_KEY, type StorageLike } from "./database";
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

function createHabit(xp = 50) {
  return repos.habits.create({
    name: "筋トレ",
    category: "fitness",
    xp,
    frequency: { type: "daily" },
    target: null,
    icon: "dumbbell",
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
    await expect(repos.goals.remove("none")).rejects.toMatchObject({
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
  it("目標を削除するとタスクの紐づけだけ外れる", async () => {
    const goal = await repos.goals.create({
      name: "目標",
      description: "",
      category: "work",
      startDate: TODAY,
      dueDate: null,
      manualProgress: 0,
    });
    await repos.tasks.create({
      name: "タスク",
      description: "",
      dueDate: null,
      priority: "medium",
      goalId: goal.id,
      completedAt: null,
    });
    await repos.goals.remove(goal.id);
    expect((await repos.tasks.list())[0]?.goalId).toBeNull();
  });

  it("振り返りは1日1件で上書きされる", async () => {
    const base = {
      reviewDate: TODAY,
      accomplishments: "",
      impression: "",
      tomorrow: "",
      memo: "",
    };
    const first = await repos.dailyReviews.save({ ...base, memo: "1回目" });
    const second = await repos.dailyReviews.save({ ...base, memo: "2回目" });
    expect(second.id).toBe(first.id);
    expect(await repos.dailyReviews.list()).toEqual([second]);
  });
});
