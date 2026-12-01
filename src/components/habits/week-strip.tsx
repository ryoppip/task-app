import { Check } from "lucide-react";
import { addDays, startOfWeek, type DateKey } from "@/lib/date/date-key";
import { WEEKDAYS } from "@/lib/domain/habit";
import { isAchieved, isScheduledWeekday } from "@/lib/domain/schedule";
import type { Habit, HabitLog } from "@/lib/domain/types";

interface WeekStripProps {
  habit: Pick<Habit, "id" | "frequency">;
  logs: HabitLog[];
  today: DateKey;
}

/** 今週(月〜日)の記録を、曜日ごとの丸で並べる */
export function WeekStrip({ habit, logs, today }: WeekStripProps) {
  const weekStart = startOfWeek(today);
  const days = WEEKDAYS.map(({ label }, index) => {
    const date = addDays(weekStart, index);
    return {
      date,
      label,
      done: isAchieved(logs, habit.id, date),
      // 週N回は、どの曜日にやってもよい
      scheduled:
        habit.frequency.type === "weekly" || isScheduledWeekday(habit, date),
    };
  });
  const summary = days
    .map(({ label, date, done, scheduled }) =>
      date > today
        ? `${label} これから`
        : done
          ? `${label} できた`
          : scheduled
            ? `${label} まだ`
            : `${label} 休み`,
    )
    .join("、");

  return (
    <div
      role="img"
      aria-label={`今週の記録: ${summary}`}
      className="flex gap-1.5"
    >
      {days.map(({ date, label, done, scheduled }) => {
        const isToday = date === today;
        const isFuture = date > today;
        return (
          <div key={date} className="flex w-7 flex-col items-center gap-0.5">
            <span
              className={`text-[0.6875rem] ${isToday ? "font-bold text-primary-strong" : "text-muted"}`}
            >
              {label}
            </span>
            <span
              className={`grid size-7 place-items-center rounded-full ${
                done
                  ? "bg-primary text-card"
                  : !scheduled
                    ? "text-muted"
                    : isFuture
                      ? "border border-dashed border-muted/40"
                      : "border-2 border-line bg-card"
              } ${isToday ? "ring-2 ring-primary-strong ring-offset-1" : ""}`}
            >
              {done ? (
                <Check aria-hidden className="size-4" strokeWidth={3} />
              ) : (
                !scheduled && <span aria-hidden>-</span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
