import { diffDays, isDateKey, type DateKey } from "@/lib/date/date-key";
import type { CreateInput } from "@/lib/repositories/types";
import type { Goal } from "./types";

export type GoalInput = Omit<CreateInput<Goal>, "archivedAt">;

export const GOAL_NAME_MAX_LENGTH = 40;
export const GOAL_REASON_MAX_LENGTH = 200;

/** フォームの入力値。期限は未入力なら空文字 */
export interface GoalDraft {
  name: string;
  reason: string;
  dueDate: string;
}

export type GoalDraftErrors = Partial<Record<keyof GoalDraft, string>>;

export type GoalDraftResult =
  | { ok: true; value: GoalInput }
  | { ok: false; errors: GoalDraftErrors };

export function createEmptyGoalDraft(): GoalDraft {
  return { name: "", reason: "", dueDate: "" };
}

export function toGoalDraft(goal: GoalInput): GoalDraft {
  return { name: goal.name, reason: goal.reason, dueDate: goal.dueDate ?? "" };
}

/**
 * 期限は today 以降のみ受け付ける。
 * ただし編集で、もともとの期限(allowedDueDate)をそのまま残す場合は過去でもよい。
 */
export function validateGoalDraft(
  draft: GoalDraft,
  { today, allowedDueDate = null }: { today: DateKey; allowedDueDate?: DateKey | null },
): GoalDraftResult {
  const errors: GoalDraftErrors = {};

  const name = draft.name.trim();
  if (name.length === 0) errors.name = "目標を入力してください。";
  else if ([...name].length > GOAL_NAME_MAX_LENGTH) {
    errors.name = `目標は${GOAL_NAME_MAX_LENGTH}文字以内で入力してください。`;
  }

  const reason = draft.reason.trim();
  if ([...reason].length > GOAL_REASON_MAX_LENGTH) {
    errors.reason = `理由は${GOAL_REASON_MAX_LENGTH}文字以内で入力してください。`;
  }

  let dueDate: DateKey | null = null;
  if (draft.dueDate !== "") {
    if (!isDateKey(draft.dueDate)) {
      errors.dueDate = "日付を正しく入力してください。";
    } else if (draft.dueDate < today && draft.dueDate !== allowedDueDate) {
      errors.dueDate = "期限は今日以降の日付にしてください。";
    } else {
      dueDate = draft.dueDate;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, reason, dueDate } };
}

/** 期限までの残り日数の表示。期限がなければ null */
export function dueLabel(dueDate: DateKey | null, today: DateKey): string | null {
  if (dueDate === null) return null;
  const days = diffDays(today, dueDate);
  if (days > 0) return `あと${days}日`;
  if (days === 0) return "今日が期限";
  return `期限を${-days}日過ぎています`;
}

/** 目標を決めるときの例。理由も添えて、そのまま入力欄に入れられる */
export const GOAL_EXAMPLES: readonly { name: string; reason: string }[] = [
  { name: "体を引き締める", reason: "自信を持って好きな服を着たい" },
  { name: "エンジニアとして成長する", reason: "作りたいものを自分で作れるようになりたい" },
  { name: "本を月4冊読む", reason: "知識を増やして考えを深めたい" },
  { name: "早寝早起きで朝の時間を作る", reason: "1日を落ち着いて始めたい" },
];
