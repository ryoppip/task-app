import type { DateKey } from "@/lib/date/date-key";
import type { DailyReview, Goal, Habit, HabitLog } from "./types";

/** 振り返りの4つの欄 */
export const REVIEW_FIELDS = [
  { key: "accomplishments", label: "今日できたこと", placeholder: "例: 朝に腕立てをした" },
  { key: "impression", label: "今日の感想", placeholder: "例: 少し眠かったけど続けられた" },
  { key: "tomorrow", label: "明日取り組むこと", placeholder: "例: 寝る前にストレッチ" },
  { key: "memo", label: "自由メモ", placeholder: "" },
] as const;

export type ReviewFieldKey = (typeof REVIEW_FIELDS)[number]["key"];
export type ReviewDraft = Record<ReviewFieldKey, string>;

export const REVIEW_FIELD_MAX_LENGTH = 1000;

export function createEmptyReviewDraft(): ReviewDraft {
  return { accomplishments: "", impression: "", tomorrow: "", memo: "" };
}

export function toReviewDraft(review: Pick<DailyReview, ReviewFieldKey> | null): ReviewDraft {
  if (!review) return createEmptyReviewDraft();
  return {
    accomplishments: review.accomplishments,
    impression: review.impression,
    tomorrow: review.tomorrow,
    memo: review.memo,
  };
}

export type ReviewDraftResult =
  | { ok: true; value: ReviewDraft }
  | { ok: false; errors: Partial<Record<ReviewFieldKey, string>> };

/** 前後の空白を除く。全部空なら保存しない */
export function validateReviewDraft(draft: ReviewDraft): ReviewDraftResult {
  const value = createEmptyReviewDraft();
  const errors: Partial<Record<ReviewFieldKey, string>> = {};
  for (const { key, label } of REVIEW_FIELDS) {
    value[key] = draft[key].trim();
    if ([...value[key]].length > REVIEW_FIELD_MAX_LENGTH) {
      errors[key] = `${label}は${REVIEW_FIELD_MAX_LENGTH}文字以内で入力してください。`;
    }
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  if (isReviewEmpty(value)) {
    return { ok: false, errors: { accomplishments: "どれか1つは書いてください。" } };
  }
  return { ok: true, value };
}

export function isReviewEmpty(review: ReviewDraft): boolean {
  return REVIEW_FIELDS.every(({ key }) => review[key].trim() === "");
}

export function isSameReview(a: ReviewDraft, b: ReviewDraft): boolean {
  return REVIEW_FIELDS.every(({ key }) => a[key].trim() === b[key].trim());
}

/** 一覧用の短い要約。最初に書かれている欄の1行目 */
export function reviewPreview(review: ReviewDraft, maxLength = 40): string {
  const field = REVIEW_FIELDS.find(({ key }) => review[key].trim() !== "");
  if (!field) return "";
  const line = review[field.key].trim().split("\n")[0] ?? "";
  const chars = [...line];
  return chars.length > maxLength ? `${chars.slice(0, maxLength).join("")}…` : line;
}

/** 「できたこと」に、その日の記録を箇条書きで足す(すでに書いてある行は足さない) */
export function appendRecords(text: string, records: string[]): string {
  const lines = text.split("\n").map((line) => line.trim());
  const additions = records
    .map((record) => `・${record}`)
    .filter((line) => !lines.includes(line));
  if (additions.length === 0) return text;
  return [text.trimEnd(), ...additions].filter((line) => line !== "").join("\n");
}

export interface DayDetail {
  habitId: string;
  habitName: string;
  goalName: string | null;
  xp: number;
}

/** その日に達成した習慣 */
export function dayDetail(
  date: DateKey,
  logs: Pick<HabitLog, "habitId" | "logDate" | "xpAwarded">[],
  habits: Pick<Habit, "id" | "name" | "goalId">[],
  goals: Pick<Goal, "id" | "name" | "deletedAt">[],
): DayDetail[] {
  return logs
    .filter((log) => log.logDate === date)
    .map((log) => {
      const habit = habits.find((item) => item.id === log.habitId);
      const goal = goals.find(
        (item) => item.id === habit?.goalId && item.deletedAt === null,
      );
      return {
        habitId: log.habitId,
        habitName: habit?.name ?? "削除した習慣",
        goalName: goal?.name ?? null,
        xp: log.xpAwarded,
      };
    });
}
