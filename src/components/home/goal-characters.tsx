"use client";

import Link from "next/link";
import { Character } from "@/components/character/character";
import { CharacterFigure } from "@/components/character/character-figure";
import { GrowthInfo } from "@/components/goals/growth-info";
import { Card } from "@/components/ui/card";
import { useGoals } from "@/hooks/use-goals";
import { useHabitLogs } from "@/hooks/use-habit-logs";
import { useHabits } from "@/hooks/use-habits";
import { DEFAULT_CHARACTER_ID } from "@/lib/character/characters";
import { getGoalGrowth } from "@/lib/domain/goal";
import { getChallengeProgress } from "@/lib/domain/challenge";
import { ChallengeStatusBadge } from "@/components/goals/challenge-stats";
import { useToday } from "@/hooks/use-today";
import { toErrorMessage } from "@/lib/repositories/errors";

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-control text-sm font-semibold text-primary-strong underline-offset-4 hover:underline";

/** 取り組み中の目標ごとのキャラクターを並べる */
export function GoalCharacters() {
  const today = useToday();
  const { goals, error } = useGoals();
  const { habits, archivedHabits, error: habitsError } = useHabits();
  const { logs, error: logsError } = useHabitLogs();
  const loadError = error ?? habitsError ?? logsError;

  if (loadError) {
    return (
      <Card title="目標ごとのキャラクター">
        <p role="alert" className="text-sm text-danger">
          {toErrorMessage(loadError)}
        </p>
      </Card>
    );
  }
  if (!today || !goals || !habits || !archivedHabits || !logs) {
    return (
      <Card title="目標ごとのキャラクター">
        <p className="grid min-h-72 place-items-center text-sm text-muted">
          読み込み中…
        </p>
      </Card>
    );
  }

  if (goals.length === 0) {
    return (
      <Card title="目標ごとのキャラクター">
        <div className="grid items-center gap-4 sm:grid-cols-[10rem_1fr]">
          <CharacterFigure
            characterId={DEFAULT_CHARACTER_ID}
            bodyType="slim"
            bodyProgress={0}
            className="mx-auto h-40 w-auto"
          />
          <div>
            <p className="text-sm">
              目標を決めると、目標ごとにキャラクターが1体ずつ一緒に育ちます。その目標の習慣を達成するほど、たくましくなります。
            </p>
            <Link href="/habits" className={LINK_CLASS}>
              目標を決める
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  const allHabits = [...habits, ...archivedHabits];

  return (
    <Card title="目標ごとのキャラクター">
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {goals.map((goal) => {
          const growth = getGoalGrowth(goal, allHabits, logs);
          const challenge = getChallengeProgress(goal, allHabits, logs, today);
          return (
            <li
              key={goal.id}
              className="grid grid-cols-[7rem_1fr] items-center gap-3 rounded-control bg-background p-3 sm:grid-cols-1 sm:gap-2 sm:p-4"
            >
              <Character
                characterId={goal.characterId}
                bodyType={goal.bodyType}
                growth={growth}
                className="mx-auto h-36 w-auto max-w-full sm:h-56"
              />
              <div className="min-w-0 space-y-2">
                <Link
                  href="/habits"
                  className="block truncate text-sm font-semibold text-primary-strong underline-offset-4 hover:underline"
                >
                  {goal.name}
                </Link>
                <Link
                  href="/challenges"
                  className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted hover:text-foreground"
                >
                  <ChallengeStatusBadge status={challenge.status} />
                  {challenge.remainingDays !== null && (
                    <span>
                      残り <b className="text-foreground">{challenge.remainingDays}</b> 日
                    </span>
                  )}
                  {challenge.rate !== null && (
                    <span>
                      達成率{" "}
                      <b className="text-foreground">
                        {Math.round(challenge.rate * 100)}%
                      </b>
                    </span>
                  )}
                </Link>
                <GrowthInfo
                  growth={growth}
                  bodyType={goal.bodyType}
                  goalName={goal.name}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
