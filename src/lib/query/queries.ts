import { sortHabits } from "@/lib/domain/habit";
import { defineQuery } from "./query-store";

export const profileQuery = defineQuery("profile", (repositories) =>
  repositories.profile.get(),
);

export const habitLogsQuery = defineQuery("habitLogs", (repositories) =>
  repositories.achievements.listLogs(),
);

export const xpTransactionsQuery = defineQuery(
  "xpTransactions",
  (repositories) => repositories.achievements.listXpTransactions(),
);

/** アーカイブ済みも含む、並び順(sortOrder)→作った順の習慣 */
export const habitsQuery = defineQuery("habits", async (repositories) =>
  sortHabits(await repositories.habits.list()),
);

/** 終えた目標も含む、作成順の目標 */
export const goalsQuery = defineQuery("goals", async (repositories) =>
  (await repositories.goals.list()).toSorted((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  ),
);

export const tasksQuery = defineQuery("tasks", (repositories) =>
  repositories.tasks.list(),
);

