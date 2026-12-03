"use client";

import { ListChecks, Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useGoals } from "@/hooks/use-goals";
import { useTasks } from "@/hooks/use-tasks";
import { useToday } from "@/hooks/use-today";
import type { Task } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";
import { TaskForm } from "./task-form";
import { TaskItem } from "./task-item";

type StatusFilter = "open" | "done" | "all";
/** 目標で絞り込む。"" はすべて、NO_GOAL は目標なし */
const NO_GOAL = "none";

const STATUS_OPTIONS = [
  { value: "open" as const, label: "未完了" },
  { value: "done" as const, label: "完了" },
  { value: "all" as const, label: "すべて" },
];

type DialogState =
  | { type: "closed" }
  | { type: "create" }
  | { type: "edit"; task: Task }
  | { type: "delete"; task: Task };

/** 1回きりのタスク。完了しても XP は付かない */
export function TasksManager() {
  const searchParams = useSearchParams();
  const today = useToday();
  const { goals, archivedGoals, error: goalsError } = useGoals();
  const { tasks, error, createTask, updateTask, toggleTask, removeTask } =
    useTasks();
  const [status, setStatus] = useState<StatusFilter>("open");
  const [goalFilter, setGoalFilter] = useState(
    () => searchParams.get("goal") ?? "",
  );
  const [dialog, setDialog] = useState<DialogState>({ type: "closed" });
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [actionError, setActionError] = useState<string | null>(null);
  const close = () => setDialog({ type: "closed" });

  const loadError = error ?? goalsError;
  if (loadError) {
    return (
      <p role="alert" className="text-sm text-danger">
        {toErrorMessage(loadError)}
      </p>
    );
  }
  if (!today || !tasks || !goals || !archivedGoals) {
    return <p className="text-sm text-muted">読み込み中…</p>;
  }

  const knownGoals = [...goals, ...archivedGoals];
  const goalName = (goalId: string | null) =>
    knownGoals.find((goal) => goal.id === goalId)?.name ?? null;
  const filtered = tasks.filter((task) => {
    if (status === "open" && task.completedAt !== null) return false;
    if (status === "done" && task.completedAt === null) return false;
    if (goalFilter === NO_GOAL) return goalName(task.goalId) === null;
    return goalFilter === "" || task.goalId === goalFilter;
  });
  const openCount = tasks.filter((task) => task.completedAt === null).length;

  async function run(action: () => Promise<void>) {
    setActionError(null);
    try {
      await action();
    } catch (cause) {
      setActionError(toErrorMessage(cause));
    }
  }

  async function toggle(task: Task) {
    if (pending.has(task.id)) return;
    setPending((current) => new Set(current).add(task.id));
    await run(() => toggleTask(task));
    setPending((current) => {
      const next = new Set(current);
      next.delete(task.id);
      return next;
    });
  }

  const editing = dialog.type === "edit" ? dialog.task : null;
  const editingGoal = editing
    ? (archivedGoals.find((goal) => goal.id === editing.goalId) ?? null)
    : null;

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={() => setDialog({ type: "create" })}>
          <Plus aria-hidden className="size-4" />
          タスクを追加
        </Button>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="まだタスクがありません"
          description="「ジムの見学を予約する」のように、目標のために1回やれば終わることを登録します。完了しても XP は付きません。"
        />
      ) : (
        <Card>
          <div className="mb-2 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-end">
            <SegmentedControl
              legend={`表示(未完了 ${openCount}件)`}
              options={STATUS_OPTIONS}
              value={status}
              onChange={setStatus}
            />
            <div>
              <label htmlFor="task-goal-filter" className="mb-1.5 block text-sm text-muted">
                目標で絞り込む
              </label>
              <select
                id="task-goal-filter"
                value={goalFilter}
                onChange={(event) => setGoalFilter(event.target.value)}
                className="min-h-11 w-full rounded-control border border-muted/40 bg-card px-3 text-sm"
              >
                <option value="">すべての目標</option>
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.name}
                  </option>
                ))}
                {archivedGoals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.name}(終えた目標)
                  </option>
                ))}
                <option value={NO_GOAL}>目標なし</option>
              </select>
            </div>
          </div>

          {actionError && (
            <p role="alert" className="my-2 text-sm text-danger">
              {actionError}
            </p>
          )}

          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              {status === "open" ? "未完了のタスクはありません。" : "該当するタスクはありません。"}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {filtered.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  today={today}
                  goalName={goalName(task.goalId)}
                  disabled={pending.has(task.id)}
                  onToggle={(target) => void toggle(target)}
                  onEdit={(target) => setDialog({ type: "edit", task: target })}
                  onDelete={(target) => {
                    setActionError(null);
                    setDialog({ type: "delete", task: target });
                  }}
                />
              ))}
            </ul>
          )}
        </Card>
      )}

      <Dialog
        open={dialog.type === "create" || dialog.type === "edit"}
        title={editing ? "タスクを編集" : "タスクを追加"}
        onClose={close}
      >
        {(dialog.type === "create" || dialog.type === "edit") && (
          <TaskForm
            key={editing?.id ?? "new"}
            initial={editing}
            goals={goals}
            currentGoal={editingGoal}
            defaultGoalId={
              goals.some((goal) => goal.id === goalFilter) ? goalFilter : ""
            }
            submitLabel={editing ? "保存" : "追加"}
            onCancel={close}
            onSubmit={async (input) => {
              if (editing) await updateTask(editing.id, input);
              else await createTask(input);
              close();
            }}
          />
        )}
      </Dialog>

      <Dialog open={dialog.type === "delete"} title="タスクを削除" onClose={close}>
        {dialog.type === "delete" && (
          <div className="space-y-4">
            <p>「{dialog.task.name}」を削除しますか?</p>
            <p className="text-sm text-muted">削除すると元に戻せません。</p>
            {actionError && (
              <p role="alert" className="text-sm text-danger">
                {actionError}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={close}>
                キャンセル
              </Button>
              <Button
                className="bg-danger hover:bg-danger/90"
                onClick={() =>
                  void run(async () => {
                    await removeTask(dialog.task.id);
                    close();
                  })
                }
              >
                削除する
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
