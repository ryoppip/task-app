import { diffDays, isDateKey, type DateKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import type { CreateInput } from "@/lib/repositories/types";
import type { Task, TaskPriority } from "./types";

/** タスクは1回きりのやること。完了しても XP は付かない(習慣の達成とは別物) */
export type TaskInput = CreateInput<Task>;

export const TASK_NAME_MAX_LENGTH = 60;
export const TASK_DESCRIPTION_MAX_LENGTH = 500;

export const TASK_PRIORITIES: readonly { id: TaskPriority; label: string }[] = [
  { id: "high", label: "高" },
  { id: "medium", label: "中" },
  { id: "low", label: "低" },
];

export function priorityLabel(priority: TaskPriority): string {
  return TASK_PRIORITIES.find(({ id }) => id === priority)?.label ?? "";
}

const PRIORITY_ORDER: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/** フォームの入力値。期限・目標は未選択なら空文字 */
export interface TaskDraft {
  name: string;
  description: string;
  dueDate: string;
  priority: TaskPriority;
  goalId: string;
}

export type TaskDraftErrors = Partial<
  Record<"name" | "description" | "dueDate", string>
>;

export type TaskDraftResult =
  | { ok: true; value: Omit<TaskInput, "completedAt"> }
  | { ok: false; errors: TaskDraftErrors };

export function createEmptyTaskDraft(goalId = ""): TaskDraft {
  return { name: "", description: "", dueDate: "", priority: "medium", goalId };
}

export function toTaskDraft(task: TaskInput): TaskDraft {
  return {
    name: task.name,
    description: task.description,
    dueDate: task.dueDate ?? "",
    priority: task.priority,
    goalId: task.goalId ?? "",
  };
}

export function validateTaskDraft(draft: TaskDraft): TaskDraftResult {
  const errors: TaskDraftErrors = {};

  const name = draft.name.trim();
  if (name.length === 0) errors.name = "タスク名を入力してください。";
  else if ([...name].length > TASK_NAME_MAX_LENGTH) {
    errors.name = `タスク名は${TASK_NAME_MAX_LENGTH}文字以内で入力してください。`;
  }

  const description = draft.description.trim();
  if ([...description].length > TASK_DESCRIPTION_MAX_LENGTH) {
    errors.description = `詳細は${TASK_DESCRIPTION_MAX_LENGTH}文字以内で入力してください。`;
  }

  if (draft.dueDate !== "" && !isDateKey(draft.dueDate)) {
    errors.dueDate = "日付を正しく入力してください。";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name,
      description,
      dueDate: draft.dueDate === "" ? null : draft.dueDate,
      priority: draft.priority,
      goalId: draft.goalId === "" ? null : draft.goalId,
    },
  };
}

/**
 * 並び順: 未完了が先。未完了は期限の近い順(期限なしは後)→優先度→作った順。
 * 完了は新しく完了した順
 */
export function sortTasks<T extends Task>(tasks: T[]): T[] {
  return tasks.toSorted((a, b) => {
    if ((a.completedAt === null) !== (b.completedAt === null)) {
      return a.completedAt === null ? -1 : 1;
    }
    if (a.completedAt !== null && b.completedAt !== null) {
      return b.completedAt.localeCompare(a.completedAt);
    }
    if (a.dueDate !== b.dueDate) {
      if (a.dueDate === null) return 1;
      if (b.dueDate === null) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    const priority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (priority !== 0) return priority;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export type DueTone = "overdue" | "today" | "soon" | "later";

/** 期限の表示。期限がなければ null。未完了のときだけ「期限切れ」にする */
export function taskDueLabel(
  task: Pick<Task, "dueDate" | "completedAt">,
  today: DateKey,
): { label: string; tone: DueTone } | null {
  if (task.dueDate === null) return null;
  const days = diffDays(today, task.dueDate);
  if (task.completedAt === null && days < 0) {
    return { label: `期限切れ(${formatDateLabel(task.dueDate)})`, tone: "overdue" };
  }
  if (days === 0) return { label: "今日まで", tone: "today" };
  if (days === 1) return { label: "明日まで", tone: "soon" };
  return {
    label: `${formatDateLabel(task.dueDate)}まで`,
    tone: days > 0 && days <= 3 ? "soon" : "later",
  };
}

/** 期限切れ・今日まで・3日以内の未完了タスク(ホームに出す) */
export function getUpcomingTasks<T extends Task>(tasks: T[], today: DateKey): T[] {
  return sortTasks(
    tasks.filter(
      (task) =>
        task.completedAt === null &&
        task.dueDate !== null &&
        diffDays(today, task.dueDate) <= 3,
    ),
  );
}
