import { useCallback, useMemo } from "react";
import type { TaskInput } from "@/lib/domain/task";
import { sortTasks } from "@/lib/domain/task";
import type { Task } from "@/lib/domain/types";
import { tasksQuery } from "@/lib/query/queries";
import { useRepository, useRepositoryQuery } from "./use-repository";

export function useTasks() {
  const { repositories, queryStore } = useRepository();
  const { data, error, isLoading } = useRepositoryQuery(tasksQuery);
  const tasks = useMemo(() => (data ? sortTasks(data) : undefined), [data]);

  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      try {
        await action();
      } finally {
        await queryStore.invalidate([tasksQuery]);
      }
    },
    [queryStore],
  );

  const createTask = useCallback(
    (input: Omit<TaskInput, "completedAt">) =>
      run(() => repositories.tasks.create({ ...input, completedAt: null })),
    [repositories, run],
  );

  const updateTask = useCallback(
    (id: string, input: Omit<TaskInput, "completedAt">) =>
      run(() => repositories.tasks.update(id, input)),
    [repositories, run],
  );

  /** 完了・未完了を切り替える。タスクの完了では XP は付かない */
  const toggleTask = useCallback(
    (task: Task) =>
      run(() =>
        repositories.tasks.update(task.id, {
          completedAt: task.completedAt === null ? new Date().toISOString() : null,
        }),
      ),
    [repositories, run],
  );

  const removeTask = useCallback(
    (id: string) => run(() => repositories.tasks.remove(id)),
    [repositories, run],
  );

  return { tasks, error, isLoading, createTask, updateTask, toggleTask, removeTask };
}
