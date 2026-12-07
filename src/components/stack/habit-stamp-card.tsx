import { Check } from "lucide-react";
import { HabitIcon } from "@/components/habits/habit-icon";
import type { DateKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import { frequencyLabel, WEEKDAYS } from "@/lib/domain/habit";
import type { HabitStampCard as Card, StampState } from "@/lib/domain/stack";
import type { Habit } from "@/lib/domain/types";

const STATE_LABEL: Record<StampState, string> = {
  done: "できた",
  missed: "まだ",
  off: "やらない日",
  future: "これから",
};

const STATE_CLASS: Record<StampState, string> = {
  done: "bg-primary text-card",
  missed: "border-2 border-line bg-card text-muted",
  off: "text-muted/60",
  future: "text-muted/50",
};

/** 1つの習慣の、その月のスタンプカード。できた日に〇が付いて溜まっていく */
export function HabitStampCard({
  habit,
  goalName,
  card,
  today,
}: {
  habit: Pick<Habit, "name" | "icon" | "frequency">;
  goalName: string | null;
  card: Card;
  today: DateKey;
}) {
  return (
    <li className="rounded-card border border-line bg-card p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-3">
        <HabitIcon icon={habit.icon} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{habit.name}</h2>
          <p className="truncate text-xs text-muted">
            {[goalName, frequencyLabel(habit.frequency)].filter(Boolean).join(" ・ ")}
          </p>
        </div>
        <p className="shrink-0 text-sm text-muted">
          <b className="text-xl text-primary-strong">{card.doneDays}</b> 日できた
        </p>
      </div>
      <div className="mx-auto grid max-w-sm grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map(({ id, label }) => (
          <span key={id} aria-hidden className="text-[0.6875rem] text-muted">
            {label}
          </span>
        ))}
        {card.weeks.flat().map((stamp, index) =>
          stamp === null ? (
            <span key={`empty-${index}`} />
          ) : (
            <span
              key={stamp.date}
              role="img"
              aria-label={`${formatDateLabel(stamp.date)} ${STATE_LABEL[stamp.state]}`}
              title={`${formatDateLabel(stamp.date)} ${STATE_LABEL[stamp.state]}`}
              className={`mx-auto grid aspect-square w-full max-w-9 place-items-center rounded-full text-[0.6875rem] ${STATE_CLASS[stamp.state]} ${
                stamp.date === today ? "ring-2 ring-primary-strong ring-offset-1" : ""
              }`}
            >
              {stamp.state === "done" ? (
                <Check aria-hidden className="size-4" strokeWidth={3} />
              ) : stamp.state === "off" ? (
                "-"
              ) : (
                Number(stamp.date.slice(8))
              )}
            </span>
          ),
        )}
      </div>
    </li>
  );
}
