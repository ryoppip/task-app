"use client";

import { ArrowDown, ArrowUp, Flame, History, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import type { DateKey } from "@/lib/date/date-key";
import { addDays, eachDay, startOfWeek } from "@/lib/date/date-key";
import { frequencyLabel, targetLabel, timeOfDayLabel } from "@/lib/domain/habit";
import {
  getStreak,
  isAchieved,
  isScheduledWeekday,
} from "@/lib/domain/schedule";
import type { Habit, HabitLog } from "@/lib/domain/types";
import { HabitCheckButton } from "./habit-check-button";
import { HabitHistory } from "./habit-history";
import { HabitIcon } from "./habit-icon";
import { WeekStrip } from "./week-strip";

interface HabitCardProps {
  habit: Habit;
  logs: HabitLog[];
  today: DateKey;
  isPending: (habitId: string, date: DateKey) => boolean;
  onToggle: (habit: Habit, date: DateKey) => void;
  onEdit: (habit: Habit) => void;
  onArchive: (habit: Habit) => void;
  /** 並べ替え。上(-1)・下(+1)へ動かせないときは undefined */
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

const ICON_BUTTON =
  "inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm text-muted hover:bg-background hover:text-foreground";

export function HabitCard({
  habit,
  logs,
  today,
  isPending,
  onToggle,
  onEdit,
  onArchive,
  onMoveUp,
  onMoveDown,
}: HabitCardProps) {
  const [showHistory, setShowHistory] = useState(false);
  const achievedToday = isAchieved(logs, habit.id, today);
  const { frequency } = habit;
  const weekDays = eachDay(startOfWeek(today), addDays(startOfWeek(today), 6));
  const doneThisWeek = weekDays.filter((day) =>
    isAchieved(logs, habit.id, day),
  ).length;
  const plannedThisWeek =
    frequency.type === "weekly"
      ? frequency.times
      : weekDays.filter((day) => isScheduledWeekday(habit, day)).length;
  const streak = getStreak(habit, logs, today);

  return (
    <li className="rounded-card border border-line bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <HabitIcon icon={habit.icon} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{habit.name}</h3>
          <p className="mt-1 flex flex-wrap gap-1.5 text-xs">
            {habit.timeOfDay !== "anytime" && (
              <span className="rounded-full border border-line px-2 py-0.5 font-semibold">
                {timeOfDayLabel(habit.timeOfDay)}
              </span>
            )}
            <span className="rounded-full bg-secondary px-2 py-0.5 font-semibold">
              {frequency.type === "weekdays"
                ? `毎週 ${frequencyLabel(frequency)}`
                : frequencyLabel(frequency)}
            </span>
            {habit.target && (
              <span className="rounded-full bg-background px-2 py-0.5">
                1日 {targetLabel(habit.target)}
              </span>
            )}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-center gap-0.5">
          <HabitCheckButton
            habitName={habit.name}
            achieved={achievedToday}
            disabled={isPending(habit.id, today)}
            onToggle={() => onToggle(habit, today)}
          />
          <span
            className={`text-[0.6875rem] ${achievedToday ? "font-semibold text-primary-strong" : "text-muted"}`}
          >
            {achievedToday ? "できた" : "今日"}
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <WeekStrip habit={habit} logs={logs} today={today} />
        <p className="flex items-center gap-3 text-sm">
          <span>
            <span className="text-muted">今週</span>{" "}
            <b>{doneThisWeek}</b> / {plannedThisWeek}回
          </span>
          {streak.count > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-primary-strong">
              <Flame aria-hidden className="size-4" />
              {streak.count}
              {streak.unit === "day" ? "日" : "週"}連続
            </span>
          )}
        </p>
      </div>

      <div className="mt-2 -mb-2 flex flex-wrap items-center justify-end gap-1 border-t border-line pt-1">
        <div className="mr-auto flex">
          <button
            type="button"
            aria-label={`${habit.name}を上へ`}
            disabled={!onMoveUp}
            onClick={onMoveUp}
            className={`${ICON_BUTTON} px-2 disabled:opacity-30`}
          >
            <ArrowUp aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`${habit.name}を下へ`}
            disabled={!onMoveDown}
            onClick={onMoveDown}
            className={`${ICON_BUTTON} px-2 disabled:opacity-30`}
          >
            <ArrowDown aria-hidden className="size-4" />
          </button>
        </div>
        <button
          type="button"
          aria-expanded={showHistory}
          onClick={() => setShowHistory((current) => !current)}
          className={ICON_BUTTON}
        >
          <History aria-hidden className="size-4" />
          履歴
        </button>
        <button
          type="button"
          onClick={() => onEdit(habit)}
          className={ICON_BUTTON}
        >
          <Pencil aria-hidden className="size-4" />
          編集
        </button>
        <button
          type="button"
          onClick={() => onArchive(habit)}
          className={ICON_BUTTON}
        >
          <Trash2 aria-hidden className="size-4" />
          削除
        </button>
      </div>

      {showHistory && (
        <HabitHistory
          habit={habit}
          logs={logs}
          today={today}
          isPending={isPending}
          onToggle={(date) => onToggle(habit, date)}
        />
      )}
    </li>
  );
}
