import { useCallback, useMemo } from "react";
import { sortHabits, type HabitInput } from "@/lib/domain/habit";
import { habitsQuery } from "@/lib/query/queries";
import { useRepository, useRepositoryQuery } from "./use-repository";

export function useHabits() {
  const { repositories, queryStore } = useRepository();
  const { data, error, isLoading } = useRepositoryQuery(habitsQuery);

  const { active, archived } = useMemo(
    () => ({
      active: data?.filter((habit) => habit.archivedAt === null),
      archived: data?.filter((habit) => habit.archivedAt !== null),
    }),
    [data],
  );

  const refresh = useCallback(
    () => queryStore.invalidate([habitsQuery]),
    [queryStore],
  );

  const createHabit = useCallback(
    async (input: HabitInput) => {
      await repositories.habits.create(input);
      await refresh();
    },
    [repositories, refresh],
  );

  const updateHabit = useCallback(
    async (id: string, input: HabitInput) => {
      await repositories.habits.update(id, input);
      await refresh();
    },
    [repositories, refresh],
  );

  const moveHabit = useCallback(
    async (id: string, goalId: string) => {
      try {
        await repositories.habits.update(id, { goalId });
      } finally {
        await refresh();
      }
    },
    [repositories, refresh],
  );

  /** 並べ替え。押した瞬間に画面へ反映し、保存後に読み直す */
  const reorderHabits = useCallback(
    async (ids: string[]) => {
      const current = queryStore.getSnapshot(habitsQuery).data;
      if (current) {
        const order = new Map(ids.map((id, index) => [id, index]));
        queryStore.setData(
          habitsQuery,
          sortHabits(
            current.map((habit) => {
              const index = order.get(habit.id);
              return index === undefined ? habit : { ...habit, sortOrder: index };
            }),
          ),
        );
      }
      try {
        await repositories.habits.reorder(ids);
      } finally {
        await refresh();
      }
    },
    [repositories, queryStore, refresh],
  );

  const archiveHabit = useCallback(
    async (id: string) => {
      await repositories.habits.archive(id);
      await refresh();
    },
    [repositories, refresh],
  );

  return {
    habits: active,
    archivedHabits: archived,
    error,
    isLoading,
    createHabit,
    updateHabit,
    moveHabit,
    reorderHabits,
    archiveHabit,
  };
}
