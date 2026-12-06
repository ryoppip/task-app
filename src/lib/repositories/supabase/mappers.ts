import { isBodyType, isCharacterId } from "@/lib/character/characters";
import { DEFAULT_GROWTH_PERIOD, isGrowthPeriod } from "@/lib/domain/growth";
import { isTimeOfDay } from "@/lib/domain/habit";
import type {
  Category,
  Frequency,
  Goal,
  GoalPause,
  Habit,
  HabitLog,
  Profile,
  Target,
  Task,
  TaskPriority,
  XpTransaction,
} from "@/lib/domain/types";

/** Supabase の行(snake_case)。型は列の定義どおり */
export interface ProfileRow {
  id: string;
  display_name: string;
  character_id: string;
  body_type: string;
  growth_period: number;
  created_at: string;
  updated_at: string;
}

export interface GoalRow {
  id: string;
  name: string;
  reason: string;
  start_date: string;
  due_date: string | null;
  pauses: GoalPause[];
  character_id: string;
  body_type: string;
  growth_period: number;
  archived_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface HabitRow {
  id: string;
  goal_id: string;
  name: string;
  category: Category;
  xp: number;
  frequency: Frequency;
  target: Target | null;
  icon: string;
  time_of_day: string;
  sort_order: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface HabitLogRow {
  id: string;
  habit_id: string;
  log_date: string;
  xp_awarded: number;
  created_at: string;
}

export interface XpTransactionRow {
  id: string;
  habit_id: string;
  log_date: string;
  kind: "earn" | "revoke";
  amount: number;
  created_at: string;
}

export interface TaskRow {
  id: string;
  name: string;
  description: string;
  due_date: string | null;
  priority: TaskPriority;
  goal_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Postgres の timestamptz("+00:00")を、アプリの ISO 形式("Z")にそろえる */
export function toTimestamp(value: string): string;
export function toTimestamp(value: string | null): string | null;
export function toTimestamp(value: string | null): string | null {
  return value === null ? null : new Date(value).toISOString();
}

const growthPeriod = (value: number) =>
  isGrowthPeriod(value) ? value : DEFAULT_GROWTH_PERIOD;

export function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    createdAt: toTimestamp(row.created_at),
    updatedAt: toTimestamp(row.updated_at),
    displayName: row.display_name,
    characterId: isCharacterId(row.character_id) ? row.character_id : "shimaenaga",
    bodyType: isBodyType(row.body_type) ? row.body_type : "slim",
    growthPeriod: growthPeriod(row.growth_period),
  };
}

export function toGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    createdAt: toTimestamp(row.created_at),
    updatedAt: toTimestamp(row.updated_at),
    name: row.name,
    reason: row.reason,
    startDate: row.start_date,
    dueDate: row.due_date,
    pauses: row.pauses,
    characterId: isCharacterId(row.character_id) ? row.character_id : "shimaenaga",
    bodyType: isBodyType(row.body_type) ? row.body_type : "slim",
    growthPeriod: growthPeriod(row.growth_period),
    archivedAt: toTimestamp(row.archived_at),
    deletedAt: toTimestamp(row.deleted_at),
  };
}

export function toHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    createdAt: toTimestamp(row.created_at),
    updatedAt: toTimestamp(row.updated_at),
    goalId: row.goal_id,
    name: row.name,
    category: row.category,
    xp: row.xp,
    frequency: row.frequency,
    target: row.target,
    icon: row.icon,
    timeOfDay: isTimeOfDay(row.time_of_day) ? row.time_of_day : "anytime",
    sortOrder: row.sort_order,
    archivedAt: toTimestamp(row.archived_at),
  };
}

export function toHabitLog(row: HabitLogRow): HabitLog {
  return {
    id: row.id,
    habitId: row.habit_id,
    logDate: row.log_date,
    xpAwarded: row.xp_awarded,
    createdAt: toTimestamp(row.created_at),
  };
}

export function toXpTransaction(row: XpTransactionRow): XpTransaction {
  return {
    id: row.id,
    habitId: row.habit_id,
    logDate: row.log_date,
    kind: row.kind,
    amount: row.amount,
    createdAt: toTimestamp(row.created_at),
  };
}

export function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    createdAt: toTimestamp(row.created_at),
    updatedAt: toTimestamp(row.updated_at),
    name: row.name,
    description: row.description,
    dueDate: row.due_date,
    priority: row.priority,
    goalId: row.goal_id,
    completedAt: toTimestamp(row.completed_at),
  };
}

/** camelCase の変更内容を、列名(snake_case)に直す。undefined の項目は送らない */
export function toColumns(patch: object): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    columns[key.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`)] = value;
  }
  return columns;
}
