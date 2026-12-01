"use client";

import { Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { HabitIcon } from "@/components/habits/habit-icon";
import { frequencyLabel } from "@/lib/domain/habit";
import type { Goal, Habit } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";

interface UnsortedHabitsProps {
  habits: Habit[];
  goals: Goal[];
  onMove: (habitId: string, goalId: string) => Promise<void>;
  onArchive: (habit: Habit) => void;
  onArchiveAll: () => void;
}

/** 目標の導入前に登録した習慣。目標を選んで移してもらう */
export function UnsortedHabits({
  habits,
  goals,
  onMove,
  onArchive,
  onArchiveAll,
}: UnsortedHabitsProps) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [moving, setMoving] = useState<string | null>(null);

  async function move(habitId: string, goalId: string) {
    if (goalId === "") return;
    setError(null);
    setMoving(habitId);
    try {
      await onMove(habitId, goalId);
    } catch (cause) {
      setError(toErrorMessage(cause));
    } finally {
      setMoving(null);
    }
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-card border border-dashed border-primary bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${id}-title`} className="font-semibold">
          目標が決まっていない習慣({habits.length})
        </h2>
        <button
          type="button"
          onClick={onArchiveAll}
          className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm text-muted hover:bg-background hover:text-foreground"
        >
          <Trash2 aria-hidden className="size-4" />
          まとめて削除
        </button>
      </div>
      <p className="mt-1 text-sm text-muted">
        {goals.length > 0
          ? "目標を決める前に登録した習慣です。どの目標のための習慣か選んでください。記録はそのまま引き継がれます。"
          : "目標を決める前に登録した習慣です。目標を決めると、ここから移せます。記録はそのまま引き継がれます。"}
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <ul className="mt-3 divide-y divide-line">
        {habits.map((habit) => (
          <li
            key={habit.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3"
          >
            <HabitIcon icon={habit.icon} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{habit.name}</p>
              <p className="text-xs text-muted">
                {frequencyLabel(habit.frequency)}
              </p>
            </div>
            <div className="flex w-full items-center gap-1 sm:w-auto">
              {goals.length > 0 && (
                <select
                  aria-label={`${habit.name}を移す目標`}
                  value=""
                  disabled={moving !== null}
                  onChange={(event) => void move(habit.id, event.target.value)}
                  className="min-h-11 min-w-0 flex-1 rounded-control border border-muted/40 bg-card px-3 text-sm sm:w-56 sm:flex-none"
                >
                  <option value="">目標を選んで移す</option>
                  {goals.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                aria-label={`${habit.name}を削除`}
                onClick={() => onArchive(habit)}
                className="grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-background hover:text-foreground"
              >
                <Trash2 aria-hidden className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
