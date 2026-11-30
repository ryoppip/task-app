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
