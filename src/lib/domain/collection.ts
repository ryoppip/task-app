import { CHARACTERS, type CharacterId } from "@/lib/character/characters";
import { getGoalGrowth, UNSORTED_GOAL_ID } from "./goal";
import type { Growth } from "./growth";
import type { Goal, Habit, HabitLog } from "./types";

export interface CollectionEntry {
  goal: Goal;
  growth: Growth;
  /** 取り組み中か、終えた目標か */
  finished: boolean;
}

/**
 * 目標ごとに育てたキャラクター。取り組み中を先に、それぞれ新しい順。
 * 削除した目標と移行用の入れ物は出さない
 */
export function getCollection(
  goals: Goal[],
  habits: Pick<Habit, "id" | "goalId">[],
  logs: Pick<HabitLog, "habitId" | "logDate">[],
): CollectionEntry[] {
  return goals
    .filter((goal) => goal.deletedAt === null && goal.id !== UNSORTED_GOAL_ID)
    .map((goal) => ({
      goal,
      growth: getGoalGrowth(goal, habits, logs),
      finished: goal.archivedAt !== null,
    }))
    .toSorted((a, b) =>
      a.finished !== b.finished
        ? a.finished
          ? 1
          : -1
        : b.goal.createdAt.localeCompare(a.goal.createdAt),
    );
}

export interface BookEntry {
  characterId: CharacterId;
  name: string;
  /** いちばん育った子。まだ育てていなければ null */
  best: CollectionEntry | null;
  /** この動物で育てた目標の数 */
  count: number;
}

/** 動物ごとの図鑑。まだ育てていない動物も含め、決まった順に並べる */
export function getAnimalBook(entries: CollectionEntry[]): BookEntry[] {
  return CHARACTERS.map(({ id, name }) => {
    const raised = entries.filter((entry) => entry.goal.characterId === id);
    const best = raised.reduce<CollectionEntry | null>(
      (top, entry) =>
        top === null || entry.growth.bodyProgress > top.growth.bodyProgress
          ? entry
          : top,
      null,
    );
    return { characterId: id, name, best, count: raised.length };
  });
}
