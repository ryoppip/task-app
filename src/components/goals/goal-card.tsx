"use client";

import Link from "next/link";
import { Flag, ListChecks, Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { HabitCard } from "@/components/habits/habit-card";
import { HabitPresets } from "@/components/habits/habit-presets";
import { Button } from "@/components/ui/button";
import type { DateKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import { getChallengeProgress, getOpenPause } from "@/lib/domain/challenge";
import { getGoalGrowth } from "@/lib/domain/goal";
import { ChallengeStats, ChallengeStatusBadge } from "./challenge-stats";
import { getCharacterName } from "@/lib/character/characters";
import { Character } from "@/components/character/character";
import { GrowthStageList } from "@/components/character/growth-stage-list";
import { GrowthInfo } from "./growth-info";
import { HABIT_PRESETS, type HabitInput } from "@/lib/domain/habit";
import type { Goal, Habit, HabitLog } from "@/lib/domain/types";

interface GoalCardProps {
  goal: Goal;
  /** この目標の取り組み中の習慣 */
  habits: Habit[];
  /** この目標の、アーカイブ済みも含む習慣(今週の達成率に使う) */
  allHabits: Habit[];
  logs: HabitLog[];
  today: DateKey;
  isPending: (habitId: string, date: DateKey) => boolean;
  onToggle: (habit: Habit, date: DateKey) => void;
  onAddHabit: (goal: Goal) => void;
  onCreateHabit: (input: HabitInput) => Promise<void>;
  onEditHabit: (habit: Habit) => void;
  onArchiveHabit: (habit: Habit) => void;
  onEdit: (goal: Goal) => void;
  onArchive: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
  onPause: (goal: Goal) => void;
  onResume: (goal: Goal) => void;
  /** 一時停止・再開の処理中 */
  isPausing: boolean;
  /** この目標の未完了タスクの数 */
  openTaskCount: number;
}

const TEXT_BUTTON =
  "inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm text-muted hover:bg-background hover:text-foreground";

export function GoalCard({
  goal,
  habits,
  allHabits,
  logs,
  today,
  isPending,
  onToggle,
  onAddHabit,
  onCreateHabit,
  onEditHabit,
  onArchiveHabit,
  onEdit,
  onArchive,
  onDelete,
  onPause,
  onResume,
  isPausing,
  openTaskCount,
}: GoalCardProps) {
  const progress = getChallengeProgress(goal, allHabits, logs, today);
  const openPause = getOpenPause(goal.pauses);
  const headingId = `goal-${goal.id}`;
  const growth = getGoalGrowth(goal, allHabits, logs);

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-card border border-line bg-card p-5 sm:p-6"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-xs font-semibold text-primary-strong">
            目標
            <ChallengeStatusBadge status={progress.status} />
          </p>
          <h2 id={headingId} className="text-xl font-bold break-words">
            {goal.name}
          </h2>
          {goal.reason && (
            <p className="mt-1 text-sm text-muted break-words">
              {goal.reason}
            </p>
          )}
        </div>
        <div className="-ml-3 flex flex-wrap gap-1 sm:-mr-2 sm:ml-0 sm:shrink-0">
          {progress.status === "active" && (
            <button
              type="button"
              aria-label={`目標「${goal.name}」を一時停止`}
              disabled={isPausing}
              onClick={() => onPause(goal)}
              className={TEXT_BUTTON}
            >
              <Pause aria-hidden className="size-4" />
              一時停止
            </button>
          )}
          {openPause && (
            <button
              type="button"
              aria-label={`目標「${goal.name}」を再開`}
              disabled={isPausing}
              onClick={() => onResume(goal)}
              className={TEXT_BUTTON}
            >
              <Play aria-hidden className="size-4" />
              再開
            </button>
          )}
          <button
            type="button"
            aria-label={`目標「${goal.name}」を編集`}
            onClick={() => onEdit(goal)}
            className={TEXT_BUTTON}
          >
            <Pencil aria-hidden className="size-4" />
            編集
          </button>
          <button
            type="button"
            aria-label={`目標「${goal.name}」を終える`}
            onClick={() => onArchive(goal)}
            className={TEXT_BUTTON}
          >
            <Flag aria-hidden className="size-4" />
            終える
          </button>
          <button
            type="button"
            aria-label={`目標「${goal.name}」を削除`}
            onClick={() => onDelete(goal)}
            className={TEXT_BUTTON}
          >
            <Trash2 aria-hidden className="size-4" />
            削除
          </button>
        </div>
      </div>

      {openPause && (
        <p role="status" className="mt-3 rounded-control bg-line px-3 py-2 text-sm">
          {formatDateLabel(openPause.startDate)}から一時停止しています。停止中の日は予定に含めません。記録した習慣と XP はそのまま残ります。
        </p>
      )}
      {progress.status === "completed" && (
        <p role="status" className="mt-3 rounded-control bg-secondary px-3 py-2 text-sm">
          期間が終わりました。おつかれさまでした。「終える」でチャレンジの履歴に移せます。
        </p>
      )}
      <div className="mt-4">
        <ChallengeStats progress={progress} goalName={goal.name} />
      </div>

      <div className="mt-4 rounded-control bg-background p-3 sm:p-4">
        <div className="grid grid-cols-[6.5rem_1fr] items-center gap-3 sm:grid-cols-[8rem_1fr] sm:gap-5">
          <Character
            characterId={goal.characterId}
            bodyType={goal.bodyType}
            growth={growth}
            className="mx-auto h-32 w-auto max-w-full sm:h-40"
          />
          <GrowthInfo
            growth={growth}
            bodyType={goal.bodyType}
            goalName={goal.name}
          />
        </div>
        <details className="mt-2">
          <summary className="rounded-control py-2 text-sm text-muted">
            成長の段階を見る
          </summary>
          <GrowthStageList
            characterId={goal.characterId}
            bodyType={goal.bodyType}
            period={goal.growthPeriod}
            currentStage={growth.current.stage}
          />
        </details>
      </div>

      <div className="mt-5 space-y-3">
        <div>
          <p className="font-semibold">
            この目標のための習慣
            <span className="ml-1.5 text-sm font-normal text-muted">
              {habits.length}個
            </span>
          </p>
          <p className="text-xs text-muted">
            くり返し続けることです。できた日にチェックすると、
            {getCharacterName(goal.characterId)}が育ちます。
          </p>
        </div>
        {habits.length > 0 ? (
          <ul className="space-y-3">
            {habits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                logs={logs}
                today={today}
                isPending={isPending}
                onToggle={onToggle}
                onEdit={onEditHabit}
                onArchive={onArchiveHabit}
              />
            ))}
          </ul>
        ) : (
          <p className="rounded-control bg-background p-4 text-sm">
            この目標を達成するための習慣を決めましょう。
          </p>
        )}

        <Button
          variant="secondary"
          className="w-full"
          onClick={() => onAddHabit(goal)}
        >
          <Plus aria-hidden className="size-4" />
          この目標に習慣を追加
        </Button>

        {habits.length === 0 ? (
          <HabitPresets goalId={goal.id} habits={habits} onAdd={onCreateHabit} />
        ) : (
          HABIT_PRESETS.some(
            (preset) => !habits.some((habit) => habit.name === preset.name),
          ) && (
          <details>
            <summary className="rounded-control py-2 text-sm text-muted">
              おすすめの習慣から追加
            </summary>
            <div className="pt-2">
              <HabitPresets
                goalId={goal.id}
                habits={habits}
                onAdd={onCreateHabit}
              />
            </div>
          </details>
          )
        )}
      </div>

      <Link
        href={`/tasks?goal=${goal.id}`}
        className="mt-4 flex min-h-11 items-center justify-between gap-2 rounded-control border border-line px-4 text-sm hover:bg-background"
      >
        <span>
          <ListChecks aria-hidden className="mr-1.5 inline size-4 text-muted" />
          この目標のタスク(1回きりのやること)
        </span>
        <span className="font-semibold text-primary-strong">
          {openTaskCount > 0 ? `未完了 ${openTaskCount}件` : "追加・確認"}
        </span>
      </Link>
    </section>
  );
}
