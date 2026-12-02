import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useState } from "react";
import { useAuth } from "@/components/providers/auth-gate";
import { LocalDatabase } from "@/lib/repositories/local/database";
import {
  buildImportPayload,
  importMarkerKey,
  summarizeLocalData,
  type LocalDataSummary,
} from "@/lib/repositories/supabase/local-import";
import { toRepositoryError } from "@/lib/repositories/supabase/supabase-repositories";
import { getSupabase } from "@/lib/supabase/client";
import { useRepository } from "./use-repository";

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

/** ログイン前にこのブラウザへ保存していたデータを、ログインしたアカウントへ取り込む */
export function useLocalImport() {
  const { userId } = useAuth();
  const { queryStore } = useRepository();
  // ログイン後の画面はブラウザでだけ描画されるため、初期化時に localStorage を読める
  const [state] = useState(() => {
    if (typeof window === "undefined" || userId === null) return null;
    const local = readLocal();
    const summary = local ? summarizeLocalData(local) : null;
    const done = window.localStorage.getItem(importMarkerKey(userId)) !== null;
    return summary && !done ? { local, summary } : null;
  });
  const [status, setStatus] = useState<"idle" | "done" | "dismissed">("idle");

  const importData = useCallback(async () => {
    if (!state?.local || userId === null) return;
    await callImport(getSupabase(), buildImportPayload(state.local));
    window.localStorage.setItem(importMarkerKey(userId), new Date().toISOString());
    setStatus("done");
    await queryStore.invalidate();
  }, [state, userId, queryStore]);

  const dismiss = useCallback(() => {
    if (userId === null) return;
    window.localStorage.setItem(importMarkerKey(userId), "dismissed");
    setStatus("dismissed");
  }, [userId]);

  return {
    summary: (state?.summary ?? null) as LocalDataSummary | null,
    status,
    importData,
    dismiss,
  };
}
