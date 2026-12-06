import {
  DEFAULT_BODY_TYPE,
  DEFAULT_CHARACTER_ID,
  isBodyType,
  isCharacterId,
} from "@/lib/character/characters";
import {
  DEFAULT_GROWTH_PERIOD,
  isGrowthPeriod,
} from "@/lib/domain/growth";
import { matchGoalPeriod, UNSORTED_GOAL_ID } from "@/lib/domain/goal";
import { isTimeOfDay } from "@/lib/domain/habit";
import { toDateKey } from "@/lib/date/date-key";
import type {
  Goal,
  Habit,
  HabitLog,
  Profile,
  Task,
  XpTransaction,
} from "@/lib/domain/types";
import { RepositoryError } from "../errors";

export const LOCAL_STORAGE_KEY = "habit-quest:db";
export { UNSORTED_GOAL_ID } from "@/lib/domain/goal";
const SCHEMA_VERSION = 1;

export interface LocalDatabaseState {
  profile: Profile | null;
  habits: Habit[];
  habitLogs: HabitLog[];
  xpTransactions: XpTransaction[];
  goals: Goal[];
  tasks: Task[];
}

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

function createEmptyState(): LocalDatabaseState {
  return {
    profile: null,
    habits: [],
    habitLogs: [],
    xpTransactions: [],
    goals: [],
    tasks: [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseState(raw: string): LocalDatabaseState {
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed) || parsed.version !== SCHEMA_VERSION) {
    throw new Error("対応していないデータ形式です");
  }
  const stored = parsed.state;
  if (!isRecord(stored)) throw new Error("データ本体がありません");

  const state = createEmptyState();
  for (const [key, initial] of Object.entries(state)) {
    const value = stored[key];
    if (value === undefined) continue;
    const valid = Array.isArray(initial)
      ? Array.isArray(value)
      : value === null || isRecord(value);
    if (!valid) throw new Error(`${key} の形式が不正です`);
  }
  const merged: LocalDatabaseState = { ...state, ...stored };
  // 設定の導入前に保存されたデータには、キャラクター・体型・期間がない
  if (merged.profile) {
    const { characterId, bodyType, growthPeriod } = merged.profile;
    merged.profile = {
      ...merged.profile,
      characterId: isCharacterId(characterId)
        ? characterId
        : DEFAULT_CHARACTER_ID,
      bodyType: isBodyType(bodyType) ? bodyType : DEFAULT_BODY_TYPE,
      growthPeriod: isGrowthPeriod(growthPeriod)
        ? growthPeriod
        : DEFAULT_GROWTH_PERIOD,
    };
  }
  const defaults: GoalCharacter = {
    characterId: merged.profile?.characterId ?? DEFAULT_CHARACTER_ID,
    bodyType: merged.profile?.bodyType ?? DEFAULT_BODY_TYPE,
    growthPeriod: merged.profile?.growthPeriod ?? DEFAULT_GROWTH_PERIOD,
  };
  merged.goals = merged.goals.map((goal) => normalizeGoal(goal, defaults));
  // 時間帯・並び順の導入前の習慣は「いつでも」・作った順にする
  const byCreated = merged.habits.toSorted((a, b) => a.createdAt.localeCompare(b.createdAt));
  merged.habits = merged.habits.map((habit) => ({
    ...habit,
    timeOfDay: isTimeOfDay(habit.timeOfDay) ? habit.timeOfDay : "anytime",
    sortOrder:
      typeof habit.sortOrder === "number" ? habit.sortOrder : byCreated.indexOf(habit),
  }));
  assignUnsortedHabits(merged);
  return merged;
}

type GoalCharacter = Pick<Goal, "characterId" | "bodyType" | "growthPeriod">;

/**
 * 目標の形式を変える前に保存された目標(description・category など)を今の形にする。
 * キャラクターがない目標は、それまでの全体設定(defaults)を引き継ぐ。
 * 成長期間は、期限が30〜180日の期間にちょうど当たればその日数にする
 */
function normalizeGoal(goal: Goal, defaults: GoalCharacter): Goal {
  const dueDate = typeof goal.dueDate === "string" ? goal.dueDate : null;
  const startDate =
    typeof goal.startDate === "string"
      ? goal.startDate
      : toDateKey(new Date(goal.createdAt));
  const periodFromDue = matchGoalPeriod(startDate, dueDate);
  const legacy: Partial<Record<string, unknown>> = { ...goal };
  const reason = typeof goal.reason === "string" ? goal.reason : legacy.description;
  return {
    id: goal.id,
    createdAt: goal.createdAt,
    updatedAt: goal.updatedAt,
    name: goal.name,
    reason: typeof reason === "string" ? reason : "",
    startDate,
    dueDate,
    pauses: Array.isArray(goal.pauses) ? goal.pauses : [],
    characterId: isCharacterId(goal.characterId)
      ? goal.characterId
      : defaults.characterId,
    bodyType: isBodyType(goal.bodyType) ? goal.bodyType : defaults.bodyType,
    growthPeriod: isGrowthPeriod(goal.growthPeriod)
      ? goal.growthPeriod
      : isGrowthPeriod(periodFromDue)
        ? periodFromDue
        : defaults.growthPeriod,
    archivedAt: typeof goal.archivedAt === "string" ? goal.archivedAt : null,
    deletedAt: typeof goal.deletedAt === "string" ? goal.deletedAt : null,
  };
}

/** 目標の導入前に作った習慣は、「これまでの習慣」という目標にまとめる */
function assignUnsortedHabits(state: LocalDatabaseState): void {
  const orphans = state.habits.filter(
    (habit) => typeof habit.goalId !== "string",
  );
  if (orphans.length === 0) return;
  if (!state.goals.some((goal) => goal.id === UNSORTED_GOAL_ID)) {
    const createdAt =
      orphans.map((habit) => habit.createdAt).toSorted()[0] ??
      new Date().toISOString();
    state.goals.push({
      id: UNSORTED_GOAL_ID,
      createdAt,
      updatedAt: createdAt,
      name: "これまでの習慣",
      reason: "",
      startDate: toDateKey(new Date(createdAt)),
      dueDate: null,
      pauses: [],
      characterId: DEFAULT_CHARACTER_ID,
      bodyType: DEFAULT_BODY_TYPE,
      growthPeriod: DEFAULT_GROWTH_PERIOD,
      archivedAt: null,
      deletedAt: null,
    });
  }
  state.habits = state.habits.map((habit) =>
    typeof habit.goalId === "string"
      ? habit
      : { ...habit, goalId: UNSORTED_GOAL_ID },
  );
}

/**
 * 全データを1つのキーに保存する。
 * 読み込みから保存までを同期的に行うため、1回の write が1トランザクションになる。
 * 壊れたデータは読み込みで必ずエラーにし、上書きで失わないようにする。
 */
export class LocalDatabase {
  constructor(private readonly getStorage: () => StorageLike) {}

  read(): LocalDatabaseState {
    let raw: string | null;
    try {
      raw = this.getStorage().getItem(LOCAL_STORAGE_KEY);
    } catch (cause) {
      throw new RepositoryError(
        "storage_unavailable",
        "ブラウザの保存領域を利用できません。Cookie やサイトデータの設定を確認してください。",
        { cause },
      );
    }
    if (raw === null) return createEmptyState();
    try {
      return parseState(raw);
    } catch (cause) {
      throw new RepositoryError(
        "corrupted_data",
        "保存データを読み込めませんでした。データは上書きせずに残しています。",
        { cause },
      );
    }
  }

  /** mutate が例外を投げた場合は何も保存しない */
  write<T>(mutate: (state: LocalDatabaseState) => T): T {
    const state = this.read();
    const result = mutate(state);
    try {
      this.getStorage().setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify({ version: SCHEMA_VERSION, state }),
      );
    } catch (cause) {
      throw new RepositoryError(
        "storage_full",
        "保存できませんでした。ブラウザの空き容量を確認してください。",
        { cause },
      );
    }
    return result;
  }
}
