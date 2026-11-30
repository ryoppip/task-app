import { useMemo } from "react";
import {
  countAchievedDays,
  DEFAULT_GROWTH_PERIOD,
  getGrowth,
  type Growth,
} from "@/lib/domain/growth";
import {
  getLevelProgress,
  sumXp,
  sumXpOn,
  type LevelProgress,
} from "@/lib/domain/xp";
import {
  habitLogsQuery,
  profileQuery,
  xpTransactionsQuery,
} from "@/lib/query/queries";
import { useRepositoryQuery } from "./use-repository";
import { useToday } from "./use-today";

export interface GrowthSummary {
  growth: Growth;
  level: LevelProgress;
  totalXp: number;
  todayXp: number;
}

export function useGrowthSummary() {
  const today = useToday();
  const profile = useRepositoryQuery(profileQuery);
  const logs = useRepositoryQuery(habitLogsQuery);
  const transactions = useRepositoryQuery(xpTransactionsQuery);
  const period = profile.data?.growthPeriod ?? DEFAULT_GROWTH_PERIOD;

  const summary = useMemo<GrowthSummary | null>(() => {
    if (!today || !profile.data || !logs.data || !transactions.data) {
      return null;
    }
    const totalXp = sumXp(transactions.data);
    return {
      growth: getGrowth(countAchievedDays(logs.data), period),
      level: getLevelProgress(totalXp),
      totalXp,
      todayXp: sumXpOn(transactions.data, today),
    };
  }, [today, profile.data, period, logs.data, transactions.data]);

  return {
    summary,
    error: profile.error ?? logs.error ?? transactions.error,
  };
}
