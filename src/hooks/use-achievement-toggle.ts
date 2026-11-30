import { useCallback, useRef, useState } from "react";
import type { DateKey } from "@/lib/date/date-key";
import type { Habit, HabitLog, XpTransaction } from "@/lib/domain/types";
import { habitLogsQuery, xpTransactionsQuery } from "@/lib/query/queries";
import { toErrorMessage } from "@/lib/repositories/errors";
import { useRepository } from "./use-repository";

const pendingKey = (habitId: string, date: DateKey) => `${habitId}:${date}`;

/**
 * 達成チェックの切り替え。押した瞬間に画面へ反映し(楽観的更新)、
 * 保存に失敗したら保存済みの状態を読み直して元に戻す。
 */
export function useAchievementToggle() {
  const { repositories, queryStore } = useRepository();
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  // 再描画を待たずに連打を防ぐため、処理中の判定は ref で行う
  const pendingRef = useRef(new Set<string>());

  const toggle = useCallback(
    async (habit: Habit, date: DateKey) => {
      const key = pendingKey(habit.id, date);
      const logs = queryStore.getSnapshot(habitLogsQuery).data;
      const transactions = queryStore.getSnapshot(xpTransactionsQuery).data;
      if (!logs || !transactions || pendingRef.current.has(key)) return;

      pendingRef.current.add(key);
      setError(null);
      setPending((current) => new Set(current).add(key));

      const existing = logs.find(
        (log) => log.habitId === habit.id && log.logDate === date,
      );
      const now = new Date().toISOString();
      const optimisticId = `optimistic-${key}`;

      if (existing) {
        queryStore.setData(habitLogsQuery, logs.filter((log) => log !== existing));
        queryStore.setData(xpTransactionsQuery, [
          ...transactions,
          optimisticTransaction(optimisticId, habit.id, date, -existing.xpAwarded, now),
        ]);
      } else {
        const log: HabitLog = {
          id: optimisticId,
          habitId: habit.id,
          logDate: date,
          xpAwarded: habit.xp,
          createdAt: now,
        };
        queryStore.setData(habitLogsQuery, [...logs, log]);
        queryStore.setData(xpTransactionsQuery, [
          ...transactions,
          optimisticTransaction(optimisticId, habit.id, date, habit.xp, now),
        ]);
      }

      try {
        const input = { habitId: habit.id, logDate: date };
        if (existing) await repositories.achievements.cancel(input);
        else await repositories.achievements.complete(input);
      } catch (cause) {
        setError(toErrorMessage(cause));
      } finally {
        // 成功しても失敗しても、保存されている状態を正として読み直す
        await queryStore.invalidate([habitLogsQuery, xpTransactionsQuery]);
        pendingRef.current.delete(key);
        setPending((current) => {
          const next = new Set(current);
          next.delete(key);
          return next;
        });
      }
    },
    [repositories, queryStore],
  );

  const isPending = useCallback(
    (habitId: string, date: DateKey) => pending.has(pendingKey(habitId, date)),
    [pending],
  );

  return { toggle, isPending, error, clearError: () => setError(null) };
}

function optimisticTransaction(
  id: string,
  habitId: string,
  logDate: DateKey,
  amount: number,
  createdAt: string,
): XpTransaction {
  return {
    id,
    habitId,
    logDate,
    kind: amount >= 0 ? "earn" : "revoke",
    amount,
    createdAt,
  };
}
