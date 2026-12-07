"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useRecords } from "@/hooks/use-records";
import { toMonthKey, type DateKey, type MonthKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import { countByDay, dayDetail } from "@/lib/domain/stack";
import { toErrorMessage } from "@/lib/repositories/errors";
import { Heatmap, type HeatmapMode } from "./heatmap";

const MODE_OPTIONS = [
  { value: "month" as const, label: "月" },
  { value: "year" as const, label: "1年" },
];

/** 毎日の記録を、できた日ほど濃くなるカレンダーで見せる */
export function StackOverview() {
  const { data, error } = useRecords();
  const [mode, setMode] = useState<HeatmapMode>("month");
  const [month, setMonth] = useState<MonthKey | null>(null);
  const [selected, setSelected] = useState<DateKey | null>(null);

  if (error) {
    return (
      <p role="alert" className="text-sm text-danger">
        {toErrorMessage(error)}
      </p>
    );
  }
  if (!data) return <p className="text-sm text-muted">読み込み中…</p>;

  const { today, logs, habits, goals } = data;
  const detail = selected ? dayDetail(selected, logs, habits, goals) : [];

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted">習慣を1つでもできた日に、〇が付いて溜まっていきます。</p>
        <div className="w-40">
          <SegmentedControl legend="表示" options={MODE_OPTIONS} value={mode} onChange={setMode} />
        </div>
      </div>

      {logs.length === 0 ? (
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
  );
}
