import type { BodyType, CharacterId } from "@/lib/character/characters";
import type { GrowthPeriod } from "@/lib/domain/growth";
import type { DateKey, Weekday } from "@/lib/date/date-key";

/** ISO 8601 の日時文字列 */
export type Timestamp = string;

export interface Entity {
  id: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type Category =
  | "fitness"
  | "learning"
  | "work"
  | "reading"
  | "life"
  | "other";

/** 習慣をやる時間帯 */
export type TimeOfDay = "morning" | "daytime" | "evening" | "anytime";

export type Frequency =
  | { type: "daily" }
  | { type: "weekdays"; days: Weekday[] }
  | { type: "weekly"; times: number };

export interface Target {
  value: number;
  unit: "minutes" | "count";
}

export interface Profile extends Entity {
  displayName: string;
  /** 以下3つは目標ごとのキャラクターの導入前の設定。既存の目標を移行するときの初期値にだけ使う */
  characterId: CharacterId;
  bodyType: BodyType;
  growthPeriod: GrowthPeriod;
}

/** 習慣は必ずどれか1つの目標に属する */
export interface Habit extends Entity {
  goalId: string;
  name: string;
  category: Category;
  xp: number;
  frequency: Frequency;
  target: Target | null;
  /** Lucide のアイコン名 */
  icon: string;
  timeOfDay: TimeOfDay;
  /** 並び順(小さいほど上)。同じ値なら作った順 */
  sortOrder: number;
  archivedAt: Timestamp | null;
}

export interface HabitLog {
  id: string;
  habitId: string;
  logDate: DateKey;
  /** 付与時点の XP。習慣の設定を後で変えても変わらない */
  xpAwarded: number;
  createdAt: Timestamp;
}

export interface XpTransaction {
  id: string;
  habitId: string;
  logDate: DateKey;
  kind: "earn" | "revoke";
  /** earn は0以上、revoke は0以下。合計が累計 XP になる */
  amount: number;
  createdAt: Timestamp;
}

/** 一時停止した期間。startDate から resumeDate の前日までが停止中 */
export interface GoalPause {
  startDate: DateKey;
  /** 再開した日(この日は停止に含まない)。null なら停止中 */
  resumeDate: DateKey | null;
}

/**
 * 達成したいこと。そのための習慣をまとめる。
 * startDate・pauses はチャレンジの計算(challenge.ts)用。チャレンジの表示は今は外している
 */
export interface Goal extends Entity {
  name: string;
  /** なぜ達成したいか(任意) */
  reason: string;
  /** 開始日(1日目) */
  startDate: DateKey;
  /** 一時停止の履歴。停止中の日は予定回数に含めない */
  pauses: GoalPause[];
  /** 期限(任意) */
  dueDate: DateKey | null;
  /** この目標と一緒に育つキャラクター。この目標の習慣を達成した日数で育つ */
  characterId: CharacterId;
  bodyType: BodyType;
  /** キャラクターの成長期間。期間ごとに最終形が決まる(30日: がっちり 〜 180日: ゴリマッチョ) */
  growthPeriod: GrowthPeriod;
  /** 目標を終えた日時。null なら取り組み中 */
  archivedAt: Timestamp | null;
  /** 削除した日時。削除した目標はどこにも表示しない(記録と XP は残す) */
  deletedAt: Timestamp | null;
}

export type TaskPriority = "high" | "medium" | "low";

export interface Task extends Entity {
  name: string;
  description: string;
  dueDate: DateKey | null;
  priority: TaskPriority;
  goalId: string | null;
  completedAt: Timestamp | null;
}
