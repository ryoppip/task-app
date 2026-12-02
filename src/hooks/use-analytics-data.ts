import {
  goalsQuery,
  habitLogsQuery,
  habitsQuery,
  xpTransactionsQuery,
} from "@/lib/query/queries";
import { useRepositoryQuery } from "./use-repository";
import { useToday } from "./use-today";

/** 分析に使う全データ。目標は終えた・削除したものも含む */
export function useAnalyticsData() {
  const today = useToday();
  const goals = useRepositoryQuery(goalsQuery);
  const habits = useRepositoryQuery(habitsQuery);
  const logs = useRepositoryQuery(habitLogsQuery);
  const transactions = useRepositoryQuery(xpTransactionsQuery);
  const error = goals.error ?? habits.error ?? logs.error ?? transactions.error;
  const data =
    today && goals.data && habits.data && logs.data && transactions.data
      ? {
          today,
          goals: goals.data,
          habits: habits.data,
          logs: logs.data,
          transactions: transactions.data,
        }
      : null;
  return { data, error };
}
