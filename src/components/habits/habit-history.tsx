"use client";

import { addDays, startOfWeek, type DateKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import { WEEKDAYS } from "@/lib/domain/habit";
import { isAchieved, isScheduledWeekday } from "@/lib/domain/schedule";
import type { Habit, HabitLog } from "@/lib/domain/types";

const WEEKS = 5;

interface HabitHistoryProps {
  habit: Habit;
  logs: HabitLog[];
  today: DateKey;
  isPending: (habitId: string, date: DateKey) => boolean;
  onToggle: (date: DateKey) => void;
}

/** 直近5週間の達成履歴。過去の日を押すと、記録の付け忘れを直せる */
export function HabitHistory({
  habit,
  logs,
  today,
  isPending,
  onToggle,
}: HabitHistoryProps) {
  const firstDay = addDays(startOfWeek(today), -7 * (WEEKS - 1));
  const habitLogs = logs.filter((log) => log.habitId === habit.id);
  const days = Array.from({ length: WEEKS * 7 }, (_, index) =>
    addDays(firstDay, index),
  );
  const monthPrefix = today.slice(0, 7);

  return (
    <div className="mt-4 border-t border-line pt-4">
      <dl className="mb-3 flex gap-6 text-sm">
        <div>
          <dt className="text-muted">これまで</dt>
          <dd className="font-semibold">{habitLogs.length}回</dd>
        </div>
        <div>
          <dt className="text-muted">今月</dt>
          <dd className="font-semibold">
            {habitLogs.filter((log) => log.logDate.startsWith(monthPrefix)).length}
            回
          </dd>
        </div>
      </dl>

      <div className="grid max-w-sm grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map(({ id, label }) => (
          <span key={id} aria-hidden className="text-xs text-muted">
            {label}
          </span>
        ))}
        {days.map((day) => {
          const achieved = isAchieved(habitLogs, habit.id, day);
          const isFuture = day > today;
          const isOffDay = !isScheduledWeekday(habit, day);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={achieved}
              aria-label={`${formatDateLabel(day)} ${achieved ? "達成" : "未達成"}`}
              disabled={isFuture || isPending(habit.id, day)}
              onClick={() => onToggle(day)}
              className={`aspect-square min-h-9 rounded-control text-xs transition-colors disabled:cursor-default ${
                achieved
                  ? "bg-primary font-semibold text-card"
                  : isFuture
                    ? "text-muted/50"
                    : isOffDay
                      ? "border border-dashed border-line text-muted"
                      : "bg-line text-muted hover:bg-secondary"
              } ${day === today ? "ring-2 ring-primary-strong ring-offset-1" : ""}`}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">
        日付を押すと、達成と未達成を切り替えられます。点線は予定のない曜日です。
      </p>
    </div>
  );
}
