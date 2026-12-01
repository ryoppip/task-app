import { useMemo } from "react";
import {
  getLevelProgress,
  sumXp,
  sumXpOn,
  type LevelProgress,
} from "@/lib/domain/xp";
import { xpTransactionsQuery } from "@/lib/query/queries";
import { useRepositoryQuery } from "./use-repository";
import { useToday } from "./use-today";

export interface LevelSummary {
  level: LevelProgress;
  totalXp: number;
  todayXp: number;
}

/** 全体のレベルと XP。キャラクターの成長は目標ごと(getGoalGrowth) */
export function useLevelSummary() {
  const today = useToday();
  const transactions = useRepositoryQuery(xpTransactionsQuery);

  const summary = useMemo<LevelSummary | null>(() => {
    if (!today || !transactions.data) return null;
    const totalXp = sumXp(transactions.data);
    return {
      level: getLevelProgress(totalXp),
      totalXp,
      todayXp: sumXpOn(transactions.data, today),
    };
  }, [today, transactions.data]);

  return { summary, error: transactions.error };
}
