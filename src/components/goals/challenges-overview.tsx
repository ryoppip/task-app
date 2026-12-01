"use client";

import { Flag } from "lucide-react";
import Link from "next/link";
import { Character } from "@/components/character/character";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useGoals } from "@/hooks/use-goals";
import { useHabitLogs } from "@/hooks/use-habit-logs";
import { useHabits } from "@/hooks/use-habits";
import { useToday } from "@/hooks/use-today";
import { toDateKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import { getChallengeProgress } from "@/lib/domain/challenge";
import { getGoalGrowth } from "@/lib/domain/goal";
import type { Goal } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";
import { ChallengeStats, ChallengeStatusBadge } from "./challenge-stats";

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-control text-sm font-semibold text-primary-strong underline-offset-4 hover:underline";

/** 期間つきの目標を、チャレンジとして進捗と履歴で見る */
export function ChallengesOverview() {
  const today = useToday();
  const { goals, archivedGoals, error } = useGoals();
  const { habits, archivedHabits, error: habitsError } = useHabits();
  const { logs, error: logsError } = useHabitLogs();
  const loadError = error ?? habitsError ?? logsError;

  if (loadError) {
    return (
      <p role="alert" className="text-sm text-danger">
        {toErrorMessage(loadError)}
      </p>
    );
  }
  if (!today || !goals || !archivedGoals || !habits || !archivedHabits || !logs) {
    return <p className="text-sm text-muted">読み込み中…</p>;
  }

  const allHabits = [...habits, ...archivedHabits];
  const progressOf = (goal: Goal) =>
    getChallengeProgress(goal, allHabits, logs, today);
  const current = goals.filter((goal) => goal.dueDate !== null);
  const withoutDue = goals.filter((goal) => goal.dueDate === null);
  // 新しく終えた順
  const history = archivedGoals.toSorted((a, b) =>
    (b.archivedAt ?? "").localeCompare(a.archivedAt ?? ""),
  );

  return (
    <div className="space-y-8">
      <section aria-labelledby="current-challenges" className="space-y-4">
        <h2 id="current-challenges" className="text-lg font-semibold">
          進行中のチャレンジ
        </h2>
        {current.length === 0 ? (
          <EmptyState
            icon={Flag}
            title="期間を決めた目標がありません"
            description="目標に30日・60日・90日などの期間を決めると、習慣化の目標期間として、経過日数や達成率をここで確認できます。"
            action={
              <Link href="/habits" className={LINK_CLASS}>
                目標と習慣へ
              </Link>
            }
          />
        ) : (
          current.map((goal) => (
            <Card key={goal.id}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-semibold">
                  {goal.name}
                  <ChallengeStatusBadge status={progressOf(goal).status} />
                </h3>
                <Link href="/habits" className={LINK_CLASS}>
                  習慣を記録する
                </Link>
              </div>
              <ChallengeStats progress={progressOf(goal)} goalName={goal.name} />
            </Card>
          ))
        )}
        {withoutDue.length > 0 && (
          <p className="text-sm text-muted">
            期限のない目標({withoutDue.map((goal) => goal.name).join("、")}
            )は、期間を決めるとここに表示されます。
          </p>
        )}
      </section>

      <section aria-labelledby="challenge-history" className="space-y-4">
        <h2 id="challenge-history" className="text-lg font-semibold">
          これまでのチャレンジ
        </h2>
        {history.length === 0 ? (
          <p className="rounded-card border border-line bg-card p-6 text-center text-sm text-muted">
            まだ終えたチャレンジはありません。目標の「終える」を押すと、ここに記録が残ります。
          </p>
        ) : (
          <ul className="space-y-3">
            {history.map((goal) => {
              const progress = progressOf(goal);
              const growth = getGoalGrowth(goal, allHabits, logs);
              return (
                <li
                  key={goal.id}
                  className="grid grid-cols-[4.5rem_1fr] items-center gap-3 rounded-card border border-line bg-card p-4"
                >
                  <Character
                    characterId={goal.characterId}
                    bodyType={goal.bodyType}
                    growth={growth}
                    className="h-20 w-auto"
                  />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span className="break-words">{goal.name}</span>
                      <ChallengeStatusBadge status={progress.status} />
                    </p>
                    <p className="text-sm text-muted">
                      {formatDateLabel(goal.startDate)}〜
                      {goal.archivedAt &&
                        formatDateLabel(
                          progress.dueDate !== null &&
                            progress.status === "completed"
                            ? progress.dueDate
                            : toDateKey(new Date(goal.archivedAt)),
                        )}
                      ・{progress.elapsedDays}日間
                    </p>
                    <p className="text-sm">
                      達成日数 <b>{progress.achievedDays}日</b>
                      {progress.rate !== null && (
                        <>
                          ・達成率 <b>{Math.round(progress.rate * 100)}%</b>
                        </>
                      )}
                      ・{growth.current.labels[goal.bodyType]}まで成長
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
