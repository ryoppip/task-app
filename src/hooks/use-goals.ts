import { useCallback, useMemo } from "react";
import type { GoalInput } from "@/lib/domain/goal";
import type { Goal } from "@/lib/domain/types";
import { goalsQuery, habitsQuery } from "@/lib/query/queries";
import { useRepository, useRepositoryQuery } from "./use-repository";

export function useGoals() {
  const { repositories, queryStore } = useRepository();
  const { data, error, isLoading } = useRepositoryQuery(goalsQuery);

  const { active, archived } = useMemo(
    () => ({
      active: data?.filter((goal) => goal.archivedAt === null),
      archived: data?.filter((goal) => goal.archivedAt !== null),
    }),
    [data],
  );

  const createGoal = useCallback(
    async (input: GoalInput): Promise<Goal> => {
      const goal = await repositories.goals.create(input);
      await queryStore.invalidate([goalsQuery]);
      return goal;
    },
    [repositories, queryStore],
  );

  const updateGoal = useCallback(
    async (id: string, input: GoalInput) => {
      await repositories.goals.update(id, input);
      await queryStore.invalidate([goalsQuery]);
    },
    [repositories, queryStore],
  );

  /** 目標の習慣も一緒にアーカイブされるので、習慣も取り直す */
  const archiveGoal = useCallback(
    async (id: string) => {
      try {
        await repositories.goals.archive(id);
      } finally {
        await queryStore.invalidate([goalsQuery, habitsQuery]);
      }
    },
    [repositories, queryStore],
  );

  return {
    goals: active,
    archivedGoals: archived,
    error,
    isLoading,
    createGoal,
    updateGoal,
    archiveGoal,
  };
}
