import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { createLocalRepositories } from "./local/local-repositories";
import { createSupabaseRepositories } from "./supabase/supabase-repositories";
import type { Repositories } from "./types";

/**
 * データ層の実装を選ぶ唯一の場所。
 * Supabase が設定されていればログインユーザーのデータを、なければ localStorage を使う
 */
export function createRepositories(userId: string | null): Repositories {
  if (isSupabaseConfigured && userId !== null) {
    return createSupabaseRepositories(getSupabase(), userId);
  }
  return createLocalRepositories();
}
