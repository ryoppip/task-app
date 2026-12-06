"use client";

import Link from "next/link";
import { HabitCheckButton } from "@/components/habits/habit-check-button";
import { HabitIcon } from "@/components/habits/habit-icon";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useAchievementToggle } from "@/hooks/use-achievement-toggle";
import { useGoals } from "@/hooks/use-goals";
import { useHabitLogs } from "@/hooks/use-habit-logs";
import { useHabits } from "@/hooks/use-habits";
import { useToday } from "@/hooks/use-today";
import { formatDateLabel } from "@/lib/date/format";
import { groupByTimeOfDay, targetLabel } from "@/lib/domain/habit";
import { isAchieved, isDueOn } from "@/lib/domain/schedule";
import { toErrorMessage } from "@/lib/repositories/errors";

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-control text-sm font-semibold text-primary-strong underline-offset-4 hover:underline";

export function TodayHabits() {
  const today = useToday();
  const { habits, error } = useHabits();
  const { goals, error: goalsError } = useGoals();
  const { logs, error: logsError } = useHabitLogs();
  const achievement = useAchievementToggle();
  const loadError = error ?? goalsError ?? logsError;

  if (loadError) {
    return (
      <Card title="今日の習慣">
        <p role="alert" className="text-sm text-danger">
          {toErrorMessage(loadError)}
        </p>
      </Card>
    );
  }
  if (!habits || !goals || !logs || !today) {
    return (
      <Card title="今日の習慣">
        <p className="text-sm text-muted">読み込み中…</p>
      </Card>
    );
  }

  const due = habits.filter((habit) => isDueOn(habit, today, logs));
  // 時間帯(朝・昼・夜・いつでも)ごとに、目標の順→並び順で並べる
  const groups = groupByTimeOfDay(
    due,
    goals.map((goal) => goal.id),
  );
  // 「いつでも」だけなら見出しは出さない
  const showGroupLabels = groups.some((group) => group.timeOfDay !== "anytime");
  const done = due.filter((habit) => isAchieved(logs, habit.id, today));
  const goalName = (goalId: string) =>
    goals.find((goal) => goal.id === goalId)?.name;

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">今日の習慣</h2>
        <p className="text-sm text-muted">{formatDateLabel(today)}</p>
      </div>

      {habits.length === 0 ? (
        <div>
          <p className="text-sm">
            {goals.length === 0
              ? "まず目標を決めて、そのための習慣を設定しましょう。"
              : "目標を達成するための習慣を設定しましょう。"}
          </p>
          <Link href="/habits" className={LINK_CLASS}>
            {goals.length === 0 ? "目標を決める" : "習慣を設定する"}
          </Link>
        </div>
      ) : due.length === 0 ? (
        <p className="text-sm text-muted">
          今日の予定はありません。ゆっくり休みましょう。
        </p>
      ) : (
        <>
          <div className="mb-4 space-y-2">
            <p className="text-sm">
              {done.length === due.length ? (
                <b>今日の予定をすべて達成しました</b>
              ) : (
                <>
                  <b>{done.length}</b> / {due.length} 達成
                </>
              )}
              <span className="ml-2 text-muted">
                ({Math.round((done.length / due.length) * 100)}%)
              </span>
            </p>
            <ProgressBar
              value={done.length / due.length}
              label="今日の達成率"
            />
          </div>

          {achievement.error && (
            <p role="alert" className="mb-3 text-sm text-danger">
              {achievement.error}
            </p>
          )}

          {groups.map((group) => (
          <section key={group.timeOfDay} aria-label={group.label}>
          {showGroupLabels && (
            <h3 className="mt-2 border-b border-line pb-1 text-xs font-semibold text-muted">
              {group.label}
            </h3>
          )}
          <ul className="divide-y divide-line">
            {group.habits.map((habit) => {
              const achieved = isAchieved(logs, habit.id, today);
              return (
                <li key={habit.id} className="flex items-center gap-3 py-3">
                  <HabitIcon icon={habit.icon} />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate font-medium ${achieved ? "text-muted line-through decoration-muted/60" : ""}`}
                    >
                      {habit.name}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {[
                        goalName(habit.goalId),
                        habit.target && targetLabel(habit.target),
                      ]
                        .filter(Boolean)
                        .join(" ・ ")}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-semibold ${achieved ? "text-primary-strong" : "text-muted"}`}
                  >
                    +{habit.xp} XP
                  </span>
                  <HabitCheckButton
                    habitName={habit.name}
                    achieved={achieved}
                    disabled={achievement.isPending(habit.id, today)}
                    onToggle={() => void achievement.toggle(habit, today)}
                  />
                </li>
              );
            })}
          </ul>
          </section>
          ))}
        </>
      )}
    </Card>
  );
}
