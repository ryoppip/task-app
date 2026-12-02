import { describe, expect, it } from "vitest";
import {
  createEmptyTaskDraft,
  getUpcomingTasks,
  sortTasks,
  taskDueLabel,
  toTaskDraft,
  validateTaskDraft,
  type TaskDraft,
} from "./task";
import type { Task } from "./types";

const TODAY = "2026-12-02";
const draft = (overrides: Partial<TaskDraft> = {}): TaskDraft => ({
  ...createEmptyTaskDraft(),
  name: "ジムに入会する",
  ...overrides,
});

let seq = 0;
function task(overrides: Partial<Task> = {}): Task {
  seq += 1;
  return {
    id: `t${seq}`,
    createdAt: `2026-11-01T00:00:${String(seq).padStart(2, "0")}.000Z`,
    updatedAt: "2026-11-01T00:00:00.000Z",
    name: `タスク${seq}`,
    description: "",
    dueDate: null,
    priority: "medium",
    goalId: null,
    completedAt: null,
    ...overrides,
  };
}

describe("validateTaskDraft", () => {
  it("空白を除き、期限・目標が空なら null", () => {
    expect(
      validateTaskDraft(draft({ name: "  ジムに入会する ", description: " 駅前 " })),
    ).toEqual({
      ok: true,
      value: {
        name: "ジムに入会する",
        description: "駅前",
        dueDate: null,
        priority: "medium",
        goalId: null,
      },
    });
  });

  it("名前は必須で、長すぎる入力や不正な日付はエラー", () => {
    expect(validateTaskDraft(draft({ name: " " }))).toMatchObject({
      ok: false,
      errors: { name: "タスク名を入力してください。" },
    });
    expect(validateTaskDraft(draft({ name: "あ".repeat(61) }))).toMatchObject({
      ok: false,
      errors: { name: expect.any(String) },
    });
    expect(
      validateTaskDraft(draft({ description: "あ".repeat(501) })),
    ).toMatchObject({ ok: false, errors: { description: expect.any(String) } });
    expect(validateTaskDraft(draft({ dueDate: "2026-02-30" }))).toMatchObject({
      ok: false,
      errors: { dueDate: expect.any(String) },
    });
  });

  it("保存した値をフォームに戻しても同じになる", () => {
    const value = {
      name: "体組成計を買う",
      description: "",
      dueDate: "2026-12-10",
      priority: "high" as const,
      goalId: "g1",
    };
    expect(
      validateTaskDraft(toTaskDraft({ ...value, completedAt: null })),
    ).toEqual({ ok: true, value });
  });
});

describe("sortTasks", () => {
  it("未完了→期限の近い順(期限なしは後)→優先度→作った順。完了は新しい順で最後", () => {
    const noDue = task({ name: "期限なし" });
    const later = task({ name: "後", dueDate: "2026-12-20" });
    const soonLow = task({ name: "近い低", dueDate: "2026-12-03", priority: "low" });
    const soonHigh = task({ name: "近い高", dueDate: "2026-12-03", priority: "high" });
    const doneOld = task({ name: "完了古", completedAt: "2026-11-02T00:00:00.000Z" });
    const doneNew = task({ name: "完了新", completedAt: "2026-11-05T00:00:00.000Z" });
    expect(
      sortTasks([doneOld, noDue, later, doneNew, soonLow, soonHigh]).map((t) => t.name),
    ).toEqual(["近い高", "近い低", "後", "期限なし", "完了新", "完了古"]);
  });
});

describe("taskDueLabel", () => {
  it("期限切れ・今日・明日・それ以降", () => {
    expect(taskDueLabel(task(), TODAY)).toBeNull();
    expect(taskDueLabel(task({ dueDate: "2026-11-30" }), TODAY)).toEqual({
      label: "期限切れ(11月30日(月))",
      tone: "overdue",
    });
    expect(taskDueLabel(task({ dueDate: TODAY }), TODAY)?.tone).toBe("today");
    expect(taskDueLabel(task({ dueDate: "2026-12-03" }), TODAY)?.label).toBe("明日まで");
    expect(taskDueLabel(task({ dueDate: "2026-12-05" }), TODAY)?.tone).toBe("soon");
    expect(taskDueLabel(task({ dueDate: "2026-12-06" }), TODAY)).toEqual({
      label: "12月6日(日)まで",
      tone: "later",
    });
  });

  it("完了したタスクは期限切れにしない", () => {
    expect(
      taskDueLabel(
        task({ dueDate: "2026-11-30", completedAt: "2026-11-29T00:00:00.000Z" }),
        TODAY,
      )?.tone,
    ).toBe("later");
  });
});

describe("getUpcomingTasks", () => {
  it("未完了で、期限切れか3日以内のもの", () => {
    const tasks = [
      task({ name: "切れ", dueDate: "2026-11-20" }),
      task({ name: "3日後", dueDate: "2026-12-05" }),
      task({ name: "4日後", dueDate: "2026-12-06" }),
      task({ name: "なし" }),
      task({ name: "完了", dueDate: TODAY, completedAt: "2026-12-01T00:00:00.000Z" }),
    ];
    expect(getUpcomingTasks(tasks, TODAY).map((t) => t.name)).toEqual(["切れ", "3日後"]);
  });
});
