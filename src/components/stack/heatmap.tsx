"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  addMonths,
  toMonthKey,
  type DateKey,
  type MonthKey,
} from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import { WEEKDAYS } from "@/lib/domain/habit";
import {
  heatLevel,
  monthGrid,
  yearGrid,
  type HeatLevel,
} from "@/lib/domain/stack";

export type HeatmapMode = "month" | "year";

const LEVEL_CLASS: Record<HeatLevel, string> = {
  0: "bg-line",
  1: "bg-heat-1",
  2: "bg-heat-2",
  3: "bg-heat-3",
  4: "bg-heat-4",
};

const LEVEL_LABELS = ["なし", "1", "2", "3", "4以上"];

interface HeatmapProps {
  mode: HeatmapMode;
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  counts: Map<DateKey, number>;
  today: DateKey;
  selected: DateKey | null;
  onSelect: (date: DateKey) => void;
}

function monthLabel(month: MonthKey): string {
  const [year, mon] = month.split("-").map(Number);
  return `${year}年${mon}月`;
}

/** 達成数で色の濃さを変えるカレンダー。日付を押すとその日の詳細を出す */
export function Heatmap(props: HeatmapProps) {
  return (
    <div className="space-y-3">
      {props.mode === "month" ? <MonthView {...props} /> : <YearView {...props} />}
      <Legend />
    </div>
  );
}

function Cell({
  date,
  count,
  today,
  selected,
  onSelect,
  className,
  children,
}: {
  date: DateKey;
  count: number;
  today: DateKey;
  selected: boolean;
  onSelect: (date: DateKey) => void;
  className: string;
  children?: ReactNode;
}) {
  const isFuture = date > today;
  const level = heatLevel(count);
  return (
    <button
      type="button"
      title={`${formatDateLabel(date)} ${count}件`}
      aria-label={`${formatDateLabel(date)} ${count}件達成`}
      aria-pressed={selected}
      disabled={isFuture}
      onClick={() => onSelect(date)}
      className={`${className} ${isFuture ? "bg-background" : LEVEL_CLASS[level]} ${
        level >= 3 ? "text-card" : "text-foreground"
      } ${selected ? "ring-2 ring-foreground ring-offset-1" : date === today ? "ring-2 ring-primary-strong ring-offset-1" : ""} disabled:cursor-default`}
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
        <p className="font-semibold" aria-live="polite">
          {monthLabel(month)}
        </p>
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
      <div className="mx-auto grid max-w-md grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map(({ id, label }) => (
          <span key={id} aria-hidden className="text-xs text-muted">
            {label}
          </span>
        ))}
        {monthGrid(month)
          .flat()
          .map((date, index) =>
            date === null ? (
              <span key={`empty-${index}`} />
            ) : (
              <Cell
                key={date}
                date={date}
                count={counts.get(date) ?? 0}
                today={today}
                selected={date === selected}
                onSelect={onSelect}
                className="aspect-square min-h-9 rounded-control text-xs"
              >
                {Number(date.slice(8))}
              </Cell>
            ),
          )}
      </div>
    </div>
  );
}

function YearView({ counts, today, selected, onSelect }: HeatmapProps) {
  const weeks = yearGrid(today);
  // 画面が狭いと横にスクロールするため、最初は最近(右端)を見せる
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollLeft = element.scrollWidth;
  }, []);
  return (
    <div ref={scrollRef} className="overflow-x-auto pb-2">
      <div className="inline-grid grid-flow-col grid-rows-[auto_repeat(7,0.875rem)] gap-[3px]">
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
          // 月が変わった最初の週に月を出す
          const showMonth = days.some((day) => day.endsWith("-01")) || first === weeks[0]?.[0];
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
              <Cell
                key={date}
                date={date}
                count={counts.get(date) ?? 0}
                today={today}
                selected={date === selected}
                onSelect={onSelect}
                className="size-3.5 rounded-[3px]"
              />
            )),
          ];
        })}
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5 text-xs text-muted">
      <span>少ない</span>
      {([0, 1, 2, 3, 4] as const).map((level) => (
        <span key={level} className="inline-flex items-center gap-1">
          <span aria-hidden className={`size-3.5 rounded-[3px] ${LEVEL_CLASS[level]}`} />
          <span className="sr-only">{LEVEL_LABELS[level]}件</span>
        </span>
      ))}
      <span>多い(1日の達成数)</span>
    </div>
  );
}
