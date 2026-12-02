"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useAnalyticsData } from "@/hooks/use-analytics-data";
import {
  endOfMonth,
  startOfMonth,
  startOfWeek,
  addDays,
  toMonthKey,
  type DateKey,
  type MonthKey,
} from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import { UNSORTED_GOAL_ID } from "@/lib/domain/goal";
import {
  achievementsByCategory,
  achievementsByGoal,
  countByDay,
  countPlannedBetween,
  dayDetail,
  monthlyActivity,
  toRate,
  weeklyRates,
} from "@/lib/domain/stats";
import { sumXp } from "@/lib/domain/xp";
import { toErrorMessage } from "@/lib/repositories/errors";
import { BreakdownChart, ColumnChart, RateLineChart } from "./charts";
import { Heatmap, type HeatmapMode } from "./heatmap";

const MODE_OPTIONS = [
  { value: "month" as const, label: "月間" },
  { value: "year" as const, label: "年間" },
];

const BREAKDOWN_OPTIONS = [
  { value: "goal" as const, label: "目標別" },
  { value: "category" as const, label: "カテゴリー別" },
];

const percent = (rate: number | null) =>
  rate === null ? "-" : `${Math.round(rate * 100)}%`;

export function AnalyticsOverview() {
  const { data, error } = useAnalyticsData();
  const [goalFilter, setGoalFilter] = useState("");
  const [mode, setMode] = useState<HeatmapMode>("month");
  const [month, setMonth] = useState<MonthKey | null>(null);
  const [selected, setSelected] = useState<DateKey | null>(null);
  const [breakdown, setBreakdown] = useState<"goal" | "category">("goal");

  const filtered = useMemo(() => {
    if (!data) return null;
    const habits =
      goalFilter === ""
        ? data.habits
        : data.habits.filter((habit) => habit.goalId === goalFilter);
    const habitIds = new Set(habits.map((habit) => habit.id));
    return {
      habits,
      logs: data.logs.filter((log) => habitIds.has(log.habitId)),
      transactions: data.transactions.filter((transaction) =>
        habitIds.has(transaction.habitId),
      ),
    };
  }, [data, goalFilter]);

  if (error) {
    return (
      <p role="alert" className="text-sm text-danger">
        {toErrorMessage(error)}
      </p>
    );
  }
  if (!data || !filtered) {
    return <p className="text-sm text-muted">読み込み中…</p>;
  }

  const { today, goals } = data;
  const { habits, logs, transactions } = filtered;
  const visibleGoals = goals.filter(
    (goal) => goal.deletedAt === null && goal.id !== UNSORTED_GOAL_ID,
  );
  const currentMonth = month ?? toMonthKey(today);
  const counts = countByDay(logs);
  const thisMonth = toRate(
    countPlannedBetween(
      goals,
      habits,
      logs,
      startOfMonth(toMonthKey(today)),
      endOfMonth(toMonthKey(today)),
      today,
    ),
  );
  const thisWeek = toRate(
    countPlannedBetween(
      goals,
      habits,
      logs,
      startOfWeek(today),
      addDays(startOfWeek(today), 6),
      today,
    ),
  );
  const weeks = weeklyRates(goals, habits, logs, today);
  const months = monthlyActivity(logs, transactions, today);
  const breakdownData =
    breakdown === "goal"
      ? achievementsByGoal(goals, data.habits, data.logs)
      : achievementsByCategory(data.habits, data.logs);
  const detail = selected
    ? dayDetail(selected, data.logs, data.habits, goals).filter(
        (item) => goalFilter === "" || habits.some((habit) => habit.id === item.habitId),
      )
    : [];

  return (
    <div className="space-y-5">
      <div className="sm:max-w-xs">
        <label htmlFor="analytics-goal" className="mb-1.5 block text-sm text-muted">
          目標で絞り込む
        </label>
        <select
          id="analytics-goal"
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

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="累計 XP" value={sumXp(transactions).toLocaleString("ja-JP")} unit="XP" />
        <Tile label="累計の達成回数" value={logs.length.toLocaleString("ja-JP")} unit="回" />
        <Tile label="今月の達成率" value={percent(thisMonth)} />
        <Tile label="今週の達成率" value={percent(thisWeek)} />
      </dl>
      <p className="-mt-2 text-xs text-muted">
        達成率は、習慣の頻度から出した予定回数に対する達成回数です。一時停止中の日と、まだ記録していない今日は予定に含めません。
      </p>

      <Card>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-semibold">積み上げカレンダー</h2>
          <div className="w-44">
            <SegmentedControl
              legend="表示"
              options={MODE_OPTIONS}
              value={mode}
              onChange={setMode}
            />
          </div>
        </div>
        <Heatmap
          mode={mode}
          month={currentMonth}
          onMonthChange={setMonth}
          counts={counts}
          today={today}
          selected={selected}
          onSelect={setSelected}
        />
        <div aria-live="polite" className="mt-4 border-t border-line pt-4">
          {selected === null ? (
            <p className="text-sm text-muted">日付を押すと、その日に達成した習慣を表示します。</p>
          ) : (
            <div>
              <p className="font-semibold">
                {formatDateLabel(selected)}{" "}
                <span className="ml-2 text-sm font-normal text-muted">
                  {detail.length}件達成
                </span>
              </p>
              {detail.length === 0 ? (
                <p className="mt-1 text-sm text-muted">この日の記録はありません。</p>
              ) : (
                <ul className="mt-2 divide-y divide-line text-sm">
                  {detail.map((item) => (
                    <li key={item.habitId} className="flex justify-between gap-3 py-2">
                      <span>
                        {item.habitName}{" "}
                        {item.goalName && (
                          <span className="ml-2 text-xs text-muted">{item.goalName}</span>
                        )}
                      </span>
                      <span className="text-muted">+{item.xp} XP</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="週ごとの達成率(直近8週)">
          <RateLineChart
            title="週ごとの達成率"
            data={weeks.map((week) => ({
              label: `${Number(week.weekStart.slice(5, 7))}/${Number(week.weekStart.slice(8))}週`,
              value: week.rate === null ? null : Math.round(week.rate * 100),
            }))}
          />
        </Card>
        <Card title="月ごとの達成回数(直近12か月)">
          <ColumnChart
            title="月ごとの達成回数"
            unit="回"
            data={months.map((item) => ({
              label: `${Number(item.month.slice(5))}月`,
              value: item.achievements,
            }))}
          />
        </Card>
        <Card title="月ごとの獲得 XP(直近12か月)">
          <ColumnChart
            title="月ごとの獲得 XP"
            unit=" XP"
            data={months.map((item) => ({
              label: `${Number(item.month.slice(5))}月`,
              value: item.xp,
            }))}
          />
        </Card>
        <Card>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-semibold">内訳(累計の達成回数)</h2>
            <div className="w-56">
              <SegmentedControl
                legend="分け方"
                options={BREAKDOWN_OPTIONS}
                value={breakdown}
                onChange={setBreakdown}
              />
            </div>
          </div>
          {breakdownData.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">まだ記録がありません。</p>
          ) : (
            <BreakdownChart
              title={breakdown === "goal" ? "目標別の達成回数" : "カテゴリー別の達成回数"}
              data={breakdownData.map((item) => ({ label: item.label, value: item.count }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}

function Tile({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-card border border-line bg-card px-4 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums">
        {value}
        {unit && value !== "-" && " "}
        {unit && value !== "-" && (
          <span className="ml-1 text-sm font-normal text-muted">{unit}</span>
        )}
      </dd>
    </div>
  );
}
