"use client";

import Link from "next/link";
import { useState } from "react";
import { TaskItem } from "@/components/tasks/task-item";
import { Card } from "@/components/ui/card";
import { useGoals } from "@/hooks/use-goals";
import { useTasks } from "@/hooks/use-tasks";
import { useToday } from "@/hooks/use-today";
import { getUpcomingTasks } from "@/lib/domain/task";
import type { Task } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";

/** 期限切れ・3日以内のタスク。なければ何も出さない */
export function UpcomingTasks() {
  const today = useToday();
  const { tasks, toggleTask } = useTasks();
  const { goals, archivedGoals } = useGoals();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  // 今チェックしたタスクは、完了しても一覧に残して取り消せるようにする
  const [justDone, setJustDone] = useState<ReadonlySet<string>>(new Set());

  if (!today || !tasks || !goals || !archivedGoals) return null;
  const upcoming = getUpcomingTasks(
    tasks.map((task) =>
      justDone.has(task.id) ? { ...task, completedAt: null } : task,
    ),
    today,
  ).map((task) => tasks.find((item) => item.id === task.id) ?? task);
  if (upcoming.length === 0) return null;

  const knownGoals = [...goals, ...archivedGoals];

  async function toggle(task: Task) {
    setError(null);
    setPending(task.id);
    try {
      await toggleTask(task);
      setJustDone((current) => new Set(current).add(task.id));
    } catch (cause) {
      setError(toErrorMessage(cause));
    } finally {
      setPending(null);
    }
  }

  return (
    <Card>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-semibold">期限が近いタスク</h2>
        <Link
          href="/tasks"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-strong underline-offset-4 hover:underline"
        >
          すべて見る
        </Link>
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <ul className="divide-y divide-line">
        {upcoming.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            today={today}
            goalName={knownGoals.find((goal) => goal.id === task.goalId)?.name ?? null}
            disabled={pending !== null}
            onToggle={(target) => void toggle(target)}
          />
        ))}
      </ul>
    </Card>
  );
}
