"use client";

import { History, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import type { DateKey } from "@/lib/date/date-key";
import {
  categoryLabel,
  frequencyLabel,
  targetLabel,
} from "@/lib/domain/habit";
import { isAchieved } from "@/lib/domain/schedule";
import type { Habit, HabitLog } from "@/lib/domain/types";
import { HabitCheckButton } from "./habit-check-button";
import { HabitHistory } from "./habit-history";
import { HabitIcon } from "./habit-icon";

interface HabitCardProps {
  habit: Habit;
  logs: HabitLog[];
  today: DateKey;
  isPending: (habitId: string, date: DateKey) => boolean;
  onToggle: (habit: Habit, date: DateKey) => void;
  onEdit: (habit: Habit) => void;
  onArchive: (habit: Habit) => void;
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
}: HabitCardProps) {
  const [showHistory, setShowHistory] = useState(false);
  const meta = [
    categoryLabel(habit.category),
    frequencyLabel(habit.frequency),
    habit.target && targetLabel(habit.target),
  ].filter(Boolean);

  return (
    <li className="rounded-card border border-line bg-card p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <HabitIcon icon={habit.icon} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{habit.name}</h3>
          <p className="text-sm text-muted">
            {meta.join(" ・ ")} ・ {habit.xp} XP
          </p>
        </div>
        <HabitCheckButton
          habitName={habit.name}
          achieved={isAchieved(logs, habit.id, today)}
          disabled={isPending(habit.id, today)}
          onToggle={() => onToggle(habit, today)}
        />
      </div>

      <div className="mt-2 flex flex-wrap justify-end gap-1">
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
