import { getWeekday, type DateKey } from "./date-key";

const WEEKDAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"] as const;

export function weekdayLabel(key: DateKey): string {
  return WEEKDAY_LABELS[getWeekday(key)] ?? "";
}

/** 例: 11月25日(水) */
export function formatDateLabel(key: DateKey): string {
  const [, month, day] = key.split("-").map(Number);
  return `${month}月${day}日(${weekdayLabel(key)})`;
}
