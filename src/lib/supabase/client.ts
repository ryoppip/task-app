import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Supabase の接続先が設定されているか。未設定ならログインなしで localStorage に保存する */
export const isSupabaseConfigured = url !== "" && key !== "";

let client: SupabaseClient | null = null;

/** ブラウザ用のクライアント(1つだけ作る)。ログイン状態はブラウザに保存される */
export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase の接続先が設定されていません");
  }
  client ??= createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  return client;
}
