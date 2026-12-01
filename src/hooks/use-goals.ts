import { useCallback, useMemo } from "react";
import { UNSORTED_GOAL_ID, type GoalInput } from "@/lib/domain/goal";
import type { Goal } from "@/lib/domain/types";
import { goalsQuery, habitsQuery } from "@/lib/query/queries";
import { useRepository, useRepositoryQuery } from "./use-repository";

export function useGoals() {
  const { repositories, queryStore } = useRepository();
  const { data, error, isLoading } = useRepositoryQuery(goalsQuery);

  // 移行用の入れ物(UNSORTED_GOAL_ID)は目標として見せない
  const { active, archived } = useMemo(() => {
    const goals = data?.filter(
      (goal) => goal.id !== UNSORTED_GOAL_ID && goal.deletedAt === null,
    );
    return {
      active: goals?.filter((goal) => goal.archivedAt === null),
      archived: goals?.filter((goal) => goal.archivedAt !== null),
    };
  }, [data]);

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

  const removeGoal = useCallback(
    async (id: string) => {
      try {
        await repositories.goals.remove(id);
      } finally {
        await queryStore.invalidate([goalsQuery, habitsQuery]);
      }
    },
    [repositories, queryStore],
  );

  const pauseGoal = useCallback(
    async (id: string) => {
      try {
        await repositories.goals.pause(id);
      } finally {
        await queryStore.invalidate([goalsQuery]);
      }
    },
    [repositories, queryStore],
  );

  const resumeGoal = useCallback(
    async (id: string) => {
      try {
        await repositories.goals.resume(id);
      } finally {
        await queryStore.invalidate([goalsQuery]);
      }
    },
    [repositories, queryStore],
  );

  return {
    pauseGoal,
    resumeGoal,
    removeGoal,
    goals: active,
    archivedGoals: archived,
    error,
    isLoading,
    createGoal,
    updateGoal,
    archiveGoal,
  };
}
