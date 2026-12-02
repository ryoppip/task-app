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

/** アーカイブ済みも含む、作成順の習慣 */
export const habitsQuery = defineQuery("habits", async (repositories) =>
  (await repositories.habits.list()).toSorted((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  ),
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

export const dailyReviewsQuery = defineQuery("dailyReviews", (repositories) =>
  repositories.dailyReviews.list(),
);
