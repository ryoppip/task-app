import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { toDateKey } from "@/lib/date/date-key";
import { closePauses } from "@/lib/domain/challenge";
import { RepositoryError } from "../errors";
import type { Repositories } from "../types";
import {
  toColumns,
  toDailyReview,
  toGoal,
  toHabit,
  toHabitLog,
  toProfile,
  toTask,
  toXpTransaction,
  type DailyReviewRow,
  type GoalRow,
  type HabitLogRow,
  type HabitRow,
  type ProfileRow,
  type TaskRow,
  type XpTransactionRow,
} from "./mappers";

type Result = { data: unknown; error: PostgrestError | null };

/** 関数(RPC)が投げる例外名と、画面に出す文 */
const RAISED_MESSAGES: Record<string, string> = {
  future_date: "未来の日付は達成にできません。",
  archived_habit: "削除した習慣は達成にできません。",
  already_has_data: "すでにデータがあるため、取り込めません。",
  not_found: "対象のデータが見つかりません。",
  mfa_required: "二段階認証のコードを入力してから、もう一度お試しください。",
};

/** Supabase のエラーを、画面に出せる RepositoryError に直す */
export function toRepositoryError(error: PostgrestError | Error): RepositoryError {
  const code = "code" in error ? error.code : "";
  const raised = RAISED_MESSAGES[error.message];
  if (raised) {
    return new RepositoryError(
      error.message === "not_found"
        ? "not_found"
        : error.message === "mfa_required"
          ? "unauthorized"
          : "invalid_input",
      raised,
      { cause: error },
    );
  }
  if (code === "PGRST116" || code === "P0002") {
    return new RepositoryError("not_found", "対象のデータが見つかりません。", { cause: error });
  }
  if (code === "PGRST301" || code === "28000" || /JWT/i.test(error.message)) {
    return new RepositoryError(
      "unauthorized",
      "ログインの有効期限が切れました。もう一度ログインしてください。",
      { cause: error },
    );
  }
  if (code === "42501") {
    return new RepositoryError(
      "invalid_input",
      "保存できませんでした。目標が終わっていないか確認してください。",
      { cause: error },
    );
  }
  if (code.startsWith("23") || code.startsWith("22")) {
    return new RepositoryError("invalid_input", "入力内容を保存できませんでした。", {
      cause: error,
    });
  }
  return new RepositoryError(
    "network",
    "通信できませんでした。インターネット接続を確認して、もう一度お試しください。",
    { cause: error },
  );
}

async function run(query: PromiseLike<Result>): Promise<unknown> {
  let result: Result;
  try {
    result = await query;
  } catch (cause) {
    throw toRepositoryError(cause instanceof Error ? cause : new Error(String(cause)));
  }
  if (result.error) throw toRepositoryError(result.error);
  return result.data;
}

/** 行の配列として受け取る(列の型は migrations の定義どおり) */
async function rows<T>(query: PromiseLike<Result>): Promise<T[]> {
  return ((await run(query)) ?? []) as T[];
}

async function row<T>(query: PromiseLike<Result>): Promise<T> {
  const data = await run(query);
  if (data === null) throw new RepositoryError("not_found", "対象のデータが見つかりません。");
  return data as T;
}

/** RPC が null の複合型を返すと、全部の列が null の行になることがあるため両方を見る */
function isEmptyRow(value: unknown): boolean {
  return value === null || (typeof value === "object" && (value as { id?: unknown }).id == null);
}

/** Supabase(Postgres)に保存する実装。RLS で自分の行だけを読み書きする */
export function createSupabaseRepositories(
  client: SupabaseClient,
  userId: string,
): Repositories {
  const now = () => new Date().toISOString();

  return {
    profile: {
      async get() {
        const found = await run(
          client.from("profiles").select("*").eq("id", userId).maybeSingle(),
        );
        if (found) return toProfile(found as ProfileRow);
        // 登録時のトリガーで作られていなければ、ここで作る
        return toProfile(
          await row<ProfileRow>(
            client.from("profiles").upsert({ id: userId }).select().single(),
          ),
        );
      },
      async update(patch) {
        return toProfile(
          await row<ProfileRow>(
            client
              .from("profiles")
              .upsert({ id: userId, ...toColumns(patch) })
              .select()
              .single(),
          ),
        );
      },
    },

    habits: {
      async list() {
        return (
          await rows<HabitRow>(client.from("habits").select("*").order("created_at"))
        ).map(toHabit);
      },
      async create(input) {
        return toHabit(
          await row<HabitRow>(
            client.from("habits").insert(toColumns(input)).select().single(),
          ),
        );
      },
      async update(id, patch) {
        return toHabit(
          await row<HabitRow>(
            client.from("habits").update(toColumns(patch)).eq("id", id).select().single(),
          ),
        );
      },
      async archive(id) {
        return toHabit(
          await row<HabitRow>(
            client
              .from("habits")
              .update({ archived_at: now() })
              .eq("id", id)
              .select()
              .single(),
          ),
        );
      },
    },

    achievements: {
      async listLogs() {
        return (await rows<HabitLogRow>(client.from("habit_logs").select("*"))).map(
          toHabitLog,
        );
      },
      async listXpTransactions() {
        return (
          await rows<XpTransactionRow>(
            client.from("xp_transactions").select("*").order("created_at"),
          )
        ).map(toXpTransaction);
      },
      async complete({ habitId, logDate }) {
        return toHabitLog(
          await row<HabitLogRow>(
            client.rpc("complete_habit", { p_habit_id: habitId, p_log_date: logDate }),
          ),
        );
      },
      async cancel({ habitId, logDate }) {
        const data = await run(
          client.rpc("cancel_habit", { p_habit_id: habitId, p_log_date: logDate }),
        );
        return isEmptyRow(data) ? null : toHabitLog(data as HabitLogRow);
      },
    },

    goals: {
      async list() {
        return (
          await rows<GoalRow>(client.from("goals").select("*").order("created_at"))
        ).map(toGoal);
      },
      async create(input) {
        return toGoal(
          await row<GoalRow>(
            client.from("goals").insert(toColumns(input)).select().single(),
          ),
        );
      },
      async update(id, patch) {
        return toGoal(
          await row<GoalRow>(
            client.from("goals").update(toColumns(patch)).eq("id", id).select().single(),
          ),
        );
      },
      async archive(id) {
        return toGoal(
          await row<GoalRow>(client.rpc("end_goal", { p_goal_id: id, p_delete: false })),
        );
      },
      async remove(id) {
        return toGoal(
          await row<GoalRow>(client.rpc("end_goal", { p_goal_id: id, p_delete: true })),
        );
      },
      async pause(id) {
        const goal = toGoal(
          await row<GoalRow>(client.from("goals").select("*").eq("id", id).single()),
        );
        if (goal.archivedAt !== null) {
          throw new RepositoryError("invalid_input", "終えた目標は一時停止できません。");
        }
        if (goal.pauses.some((pause) => pause.resumeDate === null)) {
          throw new RepositoryError("invalid_input", "すでに一時停止しています。");
        }
        const pauses = [...goal.pauses, { startDate: toDateKey(new Date()), resumeDate: null }];
        return toGoal(
          await row<GoalRow>(
            client.from("goals").update({ pauses }).eq("id", id).select().single(),
          ),
        );
      },
      async resume(id) {
        const goal = toGoal(
          await row<GoalRow>(client.from("goals").select("*").eq("id", id).single()),
        );
        if (!goal.pauses.some((pause) => pause.resumeDate === null)) {
          throw new RepositoryError("invalid_input", "一時停止していません。");
        }
        const pauses = closePauses(goal.pauses, toDateKey(new Date()));
        return toGoal(
          await row<GoalRow>(
            client.from("goals").update({ pauses }).eq("id", id).select().single(),
          ),
        );
      },
    },

    tasks: {
      async list() {
        return (
          await rows<TaskRow>(client.from("tasks").select("*").order("created_at"))
        ).map(toTask);
      },
      async create(input) {
        return toTask(
          await row<TaskRow>(client.from("tasks").insert(toColumns(input)).select().single()),
        );
      },
      async update(id, patch) {
        return toTask(
          await row<TaskRow>(
            client.from("tasks").update(toColumns(patch)).eq("id", id).select().single(),
          ),
        );
      },
      async remove(id) {
        const deleted = await rows<TaskRow>(
          client.from("tasks").delete().eq("id", id).select(),
        );
        if (deleted.length === 0) {
          throw new RepositoryError("not_found", "対象のデータが見つかりません。");
        }
      },
    },

    dailyReviews: {
      async list() {
        return (await rows<DailyReviewRow>(client.from("daily_reviews").select("*"))).map(
          toDailyReview,
        );
      },
      async save(input) {
        return toDailyReview(
          await row<DailyReviewRow>(
            client
              .from("daily_reviews")
              .upsert({ user_id: userId, ...toColumns(input) }, { onConflict: "user_id,review_date" })
              .select()
              .single(),
          ),
        );
      },
      async remove(id) {
        const deleted = await rows<DailyReviewRow>(
          client.from("daily_reviews").delete().eq("id", id).select(),
        );
        if (deleted.length === 0) {
          throw new RepositoryError("not_found", "対象のデータが見つかりません。");
        }
      },
    },

    /** ほかの端末・タブでの変更は、画面に戻ってきたときに読み直す */
    subscribeExternalChanges(listener) {
      const handleVisible = () => {
        if (document.visibilityState === "visible") listener();
      };
      window.addEventListener("focus", listener);
      document.addEventListener("visibilitychange", handleVisible);
      return () => {
        window.removeEventListener("focus", listener);
        document.removeEventListener("visibilitychange", handleVisible);
      };
    },
  };
}
