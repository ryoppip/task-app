import {
  addDays,
  diffDays,
  isDateKey,
  type DateKey,
} from "@/lib/date/date-key";
import {
  CHARACTERS,
  DEFAULT_BODY_TYPE,
  DEFAULT_CHARACTER_ID,
  type BodyType,
  type CharacterId,
} from "@/lib/character/characters";
import type { CreateInput } from "@/lib/repositories/types";
import {
  countAchievedDays,
  DEFAULT_GROWTH_PERIOD,
  getGrowth,
  type Growth,
  GROWTH_PERIODS,
  type GrowthPeriod,
} from "./growth";
import type { Goal, Habit, HabitLog } from "./types";

export type GoalInput = Omit<CreateInput<Goal>, "archivedAt" | "deletedAt">;

/**
 * 目標の導入前に作った習慣を、移行のために入れておく目標の ID。
 * 画面では目標として扱わず、「目標が決まっていない習慣」として目標へ移してもらう
 */
export const UNSORTED_GOAL_ID = "goal-unsorted";

export const GOAL_NAME_MAX_LENGTH = 40;
export const GOAL_REASON_MAX_LENGTH = 200;

/** フォームの入力値。期限は未入力なら空文字 */
export interface GoalDraft {
  name: string;
  reason: string;
  dueDate: string;
  characterId: CharacterId;
  bodyType: BodyType;
  growthPeriod: GrowthPeriod;
}

export type GoalDraftErrors = Partial<
  Record<"name" | "reason" | "dueDate", string>
>;

export type GoalDraftResult =
  | { ok: true; value: GoalInput }
  | { ok: false; errors: GoalDraftErrors };

export function createEmptyGoalDraft(
  characterId: CharacterId = DEFAULT_CHARACTER_ID,
): GoalDraft {
  return {
    name: "",
    reason: "",
    dueDate: "",
    characterId,
    bodyType: DEFAULT_BODY_TYPE,
    growthPeriod: DEFAULT_GROWTH_PERIOD,
  };
}

export function toGoalDraft(goal: GoalInput): GoalDraft {
  return {
    name: goal.name,
    reason: goal.reason,
    dueDate: goal.dueDate ?? "",
    characterId: goal.characterId,
    bodyType: goal.bodyType,
    growthPeriod: goal.growthPeriod,
  };
}

/** 新しい目標のキャラクター。ほかの目標とかぶらない子を選ぶ(全員使っていれば最初の子) */
export function pickNewCharacter(goals: Pick<Goal, "characterId">[]): CharacterId {
  return (
    CHARACTERS.find(({ id }) => !goals.some((goal) => goal.characterId === id))
      ?.id ?? DEFAULT_CHARACTER_ID
  );
}

/** 目標のキャラクターの成長 */
export function getGoalGrowth(
  goal: Pick<Goal, "id" | "growthPeriod">,
  habits: Pick<Habit, "id" | "goalId">[],
  logs: Pick<HabitLog, "habitId" | "logDate">[],
): Growth {
  return getGrowth(
    countGoalAchievedDays(goal.id, habits, logs),
    goal.growthPeriod,
  );
}

/** 目標のキャラクターが育つ日数。この目標の習慣(削除済みも含む)を1つ以上達成した日の数 */
export function countGoalAchievedDays(
  goalId: string,
  habits: Pick<Habit, "id" | "goalId">[],
  logs: Pick<HabitLog, "habitId" | "logDate">[],
): number {
  const habitIds = new Set(
    habits.filter((habit) => habit.goalId === goalId).map((habit) => habit.id),
  );
  return countAchievedDays(logs.filter((log) => habitIds.has(log.habitId)));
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
  const { characterId, bodyType, growthPeriod } = draft;
  return {
    ok: true,
    value: { name, reason, dueDate, characterId, bodyType, growthPeriod },
  };
}

/** 目標の期間の選択肢(日)。キャラクターの成長期間と同じで、選ぶと成長期間もそろう */
export const GOAL_PERIODS = GROWTH_PERIODS;

/** 開始日を1日目として、days 日間の最終日(期限) */
export function dueDateForPeriod(startDate: DateKey, days: number): DateKey {
  return addDays(startDate, days - 1);
}

/** 期限が選択肢の期間のどれかにちょうど当たれば、その日数 */
export function matchGoalPeriod(
  startDate: DateKey,
  dueDate: DateKey | null,
): number | null {
  if (dueDate === null) return null;
  const days = diffDays(startDate, dueDate) + 1;
  return GOAL_PERIODS.find((period) => period === days) ?? null;
}

/** 期限までの残り日数の表示(今日を含む)。期限がなければ null */
export function dueLabel(dueDate: DateKey | null, today: DateKey): string | null {
  if (dueDate === null) return null;
  const days = diffDays(today, dueDate) + 1;
  if (days > 1) return `残り${days}日`;
  if (days === 1) return "今日が期限";
  return `期限を${1 - days}日過ぎています`;
}

/** 期間の何日目か(例: 「12日目 / 30日」)。期限がない・期限を過ぎたなら null */
export function goalDayLabel(
  startDate: DateKey,
  dueDate: DateKey | null,
  today: DateKey,
): string | null {
  if (dueDate === null || today > dueDate || today < startDate) return null;
  const total = diffDays(startDate, dueDate) + 1;
  return `${diffDays(startDate, today) + 1}日目 / ${total}日`;
}

/** 目標を決めるときの例。理由も添えて、そのまま入力欄に入れられる */
export const GOAL_EXAMPLES: readonly { name: string; reason: string }[] = [
  { name: "体を引き締める", reason: "自信を持って好きな服を着たい" },
  { name: "エンジニアとして成長する", reason: "作りたいものを自分で作れるようになりたい" },
  { name: "本を月4冊読む", reason: "知識を増やして考えを深めたい" },
  { name: "早寝早起きで朝の時間を作る", reason: "1日を落ち着いて始めたい" },
];
