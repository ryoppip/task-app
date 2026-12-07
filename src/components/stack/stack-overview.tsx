"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useRecords } from "@/hooks/use-records";
import { addMonths, toMonthKey, type MonthKey } from "@/lib/date/date-key";
import { UNSORTED_GOAL_ID } from "@/lib/domain/goal";
import { sortHabits } from "@/lib/domain/habit";
import { habitStampCard } from "@/lib/domain/stack";
import { toErrorMessage } from "@/lib/repositories/errors";
import { HabitStampCard } from "./habit-stamp-card";

function monthLabel(month: MonthKey): string {
  const [year, mon] = month.split("-").map(Number);
  return `${year}年${mon}月`;
}

/** 習慣ごとのスタンプカード。できた日に〇が付いて溜まっていく */
export function StackOverview() {
  const { data, error } = useRecords();
  const [month, setMonth] = useState<MonthKey | null>(null);

  if (error) {
    return (
      <p role="alert" className="text-sm text-danger">
        {toErrorMessage(error)}
      </p>
    );
  }
  if (!data) return <p className="text-sm text-muted">読み込み中…</p>;

  const { today, logs, goals } = data;
  const current = month ?? toMonthKey(today);
  const isThisMonth = current === toMonthKey(today);
  // 取り組み中の目標の習慣を、目標の順→習慣の並び順で
  const activeGoals = goals.filter(
    (goal) => goal.archivedAt === null && goal.deletedAt === null,
  );
  const goalRank = (goalId: string) => activeGoals.findIndex((goal) => goal.id === goalId);
  const habits = sortHabits(
    data.habits.filter((habit) => habit.archivedAt === null && goalRank(habit.goalId) !== -1),
  ).toSorted((a, b) => goalRank(a.goalId) - goalRank(b.goalId));

  if (habits.length === 0) {
    return (
      <p className="rounded-card border border-line bg-card p-6 text-center text-sm text-muted">
        習慣を登録すると、習慣ごとに、できた日に〇が溜まっていくカードがここに並びます。{" "}
        <Link href="/habits" className="font-semibold text-primary-strong underline-offset-4 hover:underline">
          目標と習慣へ
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-card border border-line bg-card px-2 py-1">
        <button
          type="button"
          aria-label="前の月"
          onClick={() => setMonth(addMonths(current, -1))}
          className="grid size-11 place-items-center rounded-control hover:bg-background"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <p className="font-semibold" aria-live="polite">
          {monthLabel(current)}
        </p>
        <button
          type="button"
          aria-label="次の月"
          disabled={isThisMonth}
          onClick={() => setMonth(addMonths(current, 1))}
          className="grid size-11 place-items-center rounded-control hover:bg-background disabled:opacity-30"
        >
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-muted">
        <span className="inline-flex items-center gap-1">
          <span aria-hidden className="size-3.5 rounded-full bg-primary" />
          できた
        </span>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden className="size-3.5 rounded-full border-2 border-line bg-card" />
          まだ
        </span>
        <span>- やらない日</span>
      </div>

      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {habits.map((habit) => (
          <HabitStampCard
            key={habit.id}
            habit={habit}
            goalName={
              habit.goalId === UNSORTED_GOAL_ID
                ? null
                : (goals.find((goal) => goal.id === habit.goalId)?.name ?? null)
            }
            card={habitStampCard(habit, logs, current, today)}
            today={today}
          />
        ))}
      </ul>

    </div>
  );
}
