"use client";

import { CalendarCheck, Flame, Sparkles, Trophy } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useRecords } from "@/hooks/use-records";
import { toMonthKey, type DateKey, type MonthKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import { UNSORTED_GOAL_ID } from "@/lib/domain/goal";
import { countByDay, dayDetail, summarize } from "@/lib/domain/stack";
import { toErrorMessage } from "@/lib/repositories/errors";
import { Heatmap, type HeatmapMode } from "./heatmap";

const MODE_OPTIONS = [
  { value: "month" as const, label: "月" },
  { value: "year" as const, label: "1年" },
];

/** 毎日の記録を、数字とカレンダーで見える化する */
export function StackOverview() {
  const { data, error } = useRecords();
  const [goalFilter, setGoalFilter] = useState("");
  const [mode, setMode] = useState<HeatmapMode>("month");
  const [month, setMonth] = useState<MonthKey | null>(null);
  const [selected, setSelected] = useState<DateKey | null>(null);

  const filtered = useMemo(() => {
    if (!data) return null;
    const habits =
      goalFilter === ""
        ? data.habits
        : data.habits.filter((habit) => habit.goalId === goalFilter);
    const habitIds = new Set(habits.map((habit) => habit.id));
    return { habits, logs: data.logs.filter((log) => habitIds.has(log.habitId)) };
  }, [data, goalFilter]);

  if (error) {
    return (
      <p role="alert" className="text-sm text-danger">
        {toErrorMessage(error)}
      </p>
    );
  }
  if (!data || !filtered) return <p className="text-sm text-muted">読み込み中…</p>;

  const { today, goals } = data;
  const { logs } = filtered;
  const visibleGoals = goals.filter(
    (goal) => goal.deletedAt === null && goal.id !== UNSORTED_GOAL_ID,
  );
  const summary = summarize(logs, today);
  const detail = selected ? dayDetail(selected, logs, data.habits, goals) : [];

  return (
    <div className="space-y-5">
      {visibleGoals.length > 1 && (
        <div className="sm:max-w-xs">
          <label htmlFor="stack-goal" className="mb-1.5 block text-sm text-muted">
            目標で絞り込む
          </label>
          <select
            id="stack-goal"
            value={goalFilter}
            onChange={(event) => {
              setGoalFilter(event.target.value);
              setSelected(null);
            }}
            className="min-h-11 w-full rounded-control border border-muted/40 bg-card px-3 text-sm"
          >
            <option value="">すべての目標</option>
            {visibleGoals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.name}
                {goal.archivedAt ? "(終えた目標)" : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={<Flame aria-hidden className="size-4" />} label="今の連続" value={summary.currentStreak} unit="日" />
        <Tile icon={<Trophy aria-hidden className="size-4" />} label="最長の連続" value={summary.longestStreak} unit="日" />
        <Tile icon={<CalendarCheck aria-hidden className="size-4" />} label="習慣ができた日" value={summary.activeDays} unit="日" />
        <Tile icon={<Sparkles aria-hidden className="size-4" />} label="達成の合計" value={summary.total} unit="回" />
      </dl>

      <Card>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-semibold">積み上げカレンダー</h2>
            <p className="text-xs text-muted">習慣ができた日ほど、濃い緑になります。</p>
          </div>
          <div className="w-40">
            <SegmentedControl legend="表示" options={MODE_OPTIONS} value={mode} onChange={setMode} />
          </div>
        </div>
        {summary.total === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            習慣をチェックすると、ここに毎日の記録が積み上がっていきます。
          </p>
        ) : (
          <>
            <Heatmap
              mode={mode}
              month={month ?? toMonthKey(today)}
              onMonthChange={setMonth}
              counts={countByDay(logs)}
              today={today}
              selected={selected}
              onSelect={setSelected}
            />
            <div aria-live="polite" className="mt-4 border-t border-line pt-4">
              {selected === null ? (
                <p className="text-sm text-muted">日付を押すと、その日にできた習慣を表示します。</p>
              ) : (
                <div>
                  <p className="font-semibold">
                    {formatDateLabel(selected)}{" "}
                    <span className="text-sm font-normal text-muted">{detail.length}件</span>
                  </p>
                  {detail.length === 0 ? (
                    <p className="mt-1 text-sm text-muted">この日の記録はありません。</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-line text-sm">
                      {detail.map((item) => (
                        <li key={item.habitId} className="flex justify-between gap-3 py-2">
                          <span className="min-w-0">
                            {item.habitName}{" "}
                            {item.goalName && (
                              <span className="text-xs text-muted">{item.goalName}</span>
                            )}
                          </span>
                          <span className="shrink-0 text-muted">+{item.xp} XP</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

function Tile({
  icon,
  label,
  value,
  unit,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  unit: string;
}) {
  return (
    <div className="rounded-card border border-line bg-card px-4 py-3">
      <dt className="flex items-center gap-1.5 text-xs text-muted">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums">
        {value.toLocaleString("ja-JP")}{" "}
        <span className="text-sm font-normal text-muted">{unit}</span>
      </dd>
    </div>
  );
}
