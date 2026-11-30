import { habitLogsQuery, xpTransactionsQuery } from "@/lib/query/queries";
import { useRepositoryQuery } from "./use-repository";

export function useHabitLogs() {
  const logs = useRepositoryQuery(habitLogsQuery);
  const transactions = useRepositoryQuery(xpTransactionsQuery);
  return {
    logs: logs.data,
    transactions: transactions.data,
    error: logs.error ?? transactions.error,
  };
}
