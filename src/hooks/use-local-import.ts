import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useState } from "react";
import { useAuth } from "@/components/providers/auth-gate";
import { LocalDatabase } from "@/lib/repositories/local/database";
import {
  buildImportPayload,
  isLocalImportSettled,
  LOCAL_IMPORT_MARKER_KEY,
  summarizeLocalData,
  type LocalDataSummary,
} from "@/lib/repositories/supabase/local-import";
import { toRepositoryError } from "@/lib/repositories/supabase/supabase-repositories";
import { getSupabase } from "@/lib/supabase/client";
import {
  dailyReviewsQuery,
  goalsQuery,
  habitsQuery,
  tasksQuery,
} from "@/lib/query/queries";
import { useRepository, useRepositoryQuery } from "./use-repository";

function readLocal() {
  try {
    return new LocalDatabase(() => window.localStorage).read();
  } catch {
    return null;
  }
}

async function callImport(client: SupabaseClient, payload: unknown) {
  const { error } = await client.rpc("import_local_data", { p_data: payload });
  if (error) throw toRepositoryError(error);
}

/**
 * ログイン前にこのブラウザへ保存していたデータを、ログインしたアカウントへ取り込む。
 * 案内するのは、まだ何も記録していないアカウントで、このブラウザのデータをまだ扱っていないときだけ
 */
export function useLocalImport() {
  const { userId } = useAuth();
  const { queryStore } = useRepository();
  // ログイン後の画面はブラウザでだけ描画されるため、初期化時に localStorage を読める
  const [state] = useState(() => {
    if (typeof window === "undefined" || userId === null) return null;
    const local = readLocal();
    const summary = local ? summarizeLocalData(local) : null;
    const done = isLocalImportSettled(Object.keys(window.localStorage));
    return summary && !done ? { local, summary } : null;
  });
  const [status, setStatus] = useState<"idle" | "done" | "dismissed">("idle");
  // 取り込めるのは、何も記録していないアカウントだけ(サーバー側でも確かめる)
  const goals = useRepositoryQuery(goalsQuery).data;
  const habits = useRepositoryQuery(habitsQuery).data;
  const tasks = useRepositoryQuery(tasksQuery).data;
  const reviews = useRepositoryQuery(dailyReviewsQuery).data;
  const accountIsEmpty =
    goals !== undefined &&
    habits !== undefined &&
    tasks !== undefined &&
    reviews !== undefined &&
    goals.length + habits.length + tasks.length + reviews.length === 0;

  const importData = useCallback(async () => {
    if (!state?.local || userId === null) return;
    await callImport(getSupabase(), buildImportPayload(state.local));
    window.localStorage.setItem(
      LOCAL_IMPORT_MARKER_KEY,
      JSON.stringify({ userId, action: "imported", at: new Date().toISOString() }),
    );
    setStatus("done");
    await queryStore.invalidate();
  }, [state, userId, queryStore]);

  const dismiss = useCallback(() => {
    if (userId === null) return;
    window.localStorage.setItem(
      LOCAL_IMPORT_MARKER_KEY,
      JSON.stringify({ userId, action: "dismissed", at: new Date().toISOString() }),
    );
    setStatus("dismissed");
  }, [userId]);

  return {
    // 取り込んだ直後はアカウントにデータが入るため、完了の表示は status で出す
    summary: (accountIsEmpty || status !== "idle" ? (state?.summary ?? null) : null) as LocalDataSummary | null,
    status,
    importData,
    dismiss,
  };
}
