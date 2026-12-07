"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import {
  addMonths,
  toMonthKey,
  type DateKey,
  type MonthKey,
} from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import { WEEKDAYS } from "@/lib/domain/habit";
import { monthGrid, yearGrid } from "@/lib/domain/stack";

export type HeatmapMode = "month" | "year";

interface HeatmapProps {
  mode: HeatmapMode;
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  /** 日ごとの達成数(1つ以上なら「できた日」) */
  counts: Map<DateKey, number>;
  today: DateKey;
  selected: DateKey | null;
  onSelect: (date: DateKey) => void;
}

function monthLabel(month: MonthKey): string {
  const [year, mon] = month.split("-").map(Number);
  return `${year}年${mon}月`;
}

/**
 * スタンプカードのようなカレンダー。習慣を1つでもできた日に〇が付いて溜まっていく
 * (段階は「できた」「まだ」の2つだけ)。日付を押すとその日の詳細を出す
 */
export function Heatmap(props: HeatmapProps) {
  return (
    <div className="space-y-3">
      {props.mode === "month" ? <MonthView {...props} /> : <YearView {...props} />}
      <Legend />
    </div>
  );
}

function Stamp({
  date,
  count,
  today,
  selected,
  onSelect,
  className,
  compact = false,
  children,
}: {
  date: DateKey;
  count: number;
  today: DateKey;
  selected: boolean;
  onSelect: (date: DateKey) => void;
  className: string;
  /** 1年表示の小さな〇(枠を細くする) */
  compact?: boolean;
  children?: ReactNode;
}) {
  const isFuture = date > today;
  const done = count > 0;
  return (
    <button
      type="button"
      title={`${formatDateLabel(date)} ${done ? `${count}件できた` : "まだ"}`}
      aria-label={`${formatDateLabel(date)} ${count}件達成`}
      aria-pressed={selected}
      disabled={isFuture}
      onClick={() => onSelect(date)}
      className={`${className} rounded-full transition-colors ${
        done
          ? "bg-primary text-card"
          : isFuture
            ? "text-muted/50"
            : `${compact ? "border" : "border-2"} border-line bg-card text-muted`
      } ${
        selected
          ? "ring-2 ring-foreground ring-offset-1"
          : date === today
            ? "ring-2 ring-primary-strong ring-offset-1"
            : ""
      } disabled:cursor-default`}
    >
      {children}
    </button>
  );
}

function MonthView({
  month,
  onMonthChange,
  counts,
  today,
  selected,
  onSelect,
}: HeatmapProps) {
  const isCurrent = month === toMonthKey(today);
  const days = monthGrid(month).flat();
  const doneDays = days.filter((day) => day !== null && (counts.get(day) ?? 0) > 0).length;
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          aria-label="前の月"
          onClick={() => onMonthChange(addMonths(month, -1))}
          className="grid size-11 place-items-center rounded-control hover:bg-background"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <div className="text-center" aria-live="polite">
          <p className="font-semibold">{monthLabel(month)}</p>
          <p className="text-sm text-muted">
            <b className="text-lg text-primary-strong">{doneDays}</b> 日できた
          </p>
        </div>
        <button
          type="button"
          aria-label="次の月"
          disabled={isCurrent}
          onClick={() => onMonthChange(addMonths(month, 1))}
          className="grid size-11 place-items-center rounded-control hover:bg-background disabled:opacity-30"
        >
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
      <div className="mx-auto grid max-w-md grid-cols-7 gap-2 text-center">
        {WEEKDAYS.map(({ id, label }) => (
          <span key={id} aria-hidden className="text-xs text-muted">
            {label}
          </span>
        ))}
        {days.map((date, index) =>
          date === null ? (
            <span key={`empty-${index}`} />
          ) : (
            <Stamp
              key={date}
              date={date}
              count={counts.get(date) ?? 0}
              today={today}
              selected={date === selected}
              onSelect={onSelect}
              className="grid aspect-square min-h-9 place-items-center text-xs font-semibold"
            >
              {(counts.get(date) ?? 0) > 0 ? (
                <span className="flex flex-col items-center leading-none">
                  <Check aria-hidden className="size-4" strokeWidth={3} />
                  <span className="text-[0.625rem] font-normal">{Number(date.slice(8))}</span>
                </span>
              ) : (
                Number(date.slice(8))
              )}
            </Stamp>
          ),
        )}
      </div>
    </div>
  );
}

function YearView({ counts, today, selected, onSelect }: HeatmapProps) {
  const weeks = yearGrid(today);
  const doneDays = weeks.flat().filter((day) => (counts.get(day) ?? 0) > 0).length;
  // 画面が狭いと横にスクロールするため、最初は最近(右端)を見せる
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollLeft = element.scrollWidth;
  }, []);
  return (
    <div>
      <p className="mb-2 text-center text-sm text-muted">
        この1年で <b className="text-lg text-primary-strong">{doneDays}</b> 日できた
      </p>
      <div ref={scrollRef} className="overflow-x-auto pb-2">
        <div className="mx-auto inline-grid grid-flow-col grid-rows-[auto_repeat(7,0.875rem)] gap-[3px]">
          {/* 月の見出し行と曜日の列 */}
          <span />
          {WEEKDAYS.map(({ id, label }, index) => (
            <span
              key={id}
              aria-hidden
              className="pr-1 text-[0.625rem] leading-[0.875rem] text-muted"
            >
              {index % 2 === 0 ? label : ""}
            </span>
          ))}
          {weeks.map((days) => {
            const first = days[0] ?? "";
            // 月が変わった週と最初の週に月を出す
            const showMonth =
              days.some((day) => day.endsWith("-01")) || first === weeks[0]?.[0];
            const labelDay = days.find((day) => day.endsWith("-01")) ?? first;
            return [
              <span
                key={`${first}-label`}
                aria-hidden
                className="h-4 w-3.5 overflow-visible text-[0.625rem] whitespace-nowrap text-muted"
              >
                {showMonth ? `${Number(labelDay.slice(5, 7))}月` : ""}
              </span>,
              ...days.map((date) => (
                <Stamp
                  key={date}
                  date={date}
                  count={counts.get(date) ?? 0}
                  today={today}
                  selected={date === selected}
                  onSelect={onSelect}
                  className="size-3.5"
                  compact
                />
              )),
            ];
          })}
        </div>
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 text-xs text-muted">
      <span className="inline-flex items-center gap-1">
        <span aria-hidden className="size-3.5 rounded-full bg-primary" />
        できた日
      </span>
      <span className="inline-flex items-center gap-1">
        <span aria-hidden className="size-3.5 rounded-full border-2 border-line bg-card" />
        まだ
      </span>
    </div>
  );
}
