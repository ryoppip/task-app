"use client";

import { KeyRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { PASSWORD_MIN_LENGTH, toAuthMessage } from "@/lib/supabase/auth-messages";
import { getSupabase } from "@/lib/supabase/client";

/**
 * 再設定メールのリンクから戻ってきたときの、新しいパスワードを決める画面。
 * 決め終わるまでアプリには入れない
 */
export function ResetPasswordScreen({
  email,
  onDone,
}: {
  email: string | null;
  onDone: () => void;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: typeof errors = {};
    if (password.length < PASSWORD_MIN_LENGTH) {
      next.password = `パスワードは${PASSWORD_MIN_LENGTH}文字以上にしてください。`;
    }
    if (confirm !== password) next.confirm = "同じパスワードをもう一度入力してください。";
    setErrors(next);
    setMessage(null);
    if (Object.keys(next).length > 0) return;

    setIsSaving(true);
    try {
      const { error } = await getSupabase().auth.updateUser({ password });
      if (error) setMessage(toAuthMessage(error));
      else setDone(true);
    } catch {
      setMessage("通信できませんでした。インターネット接続を確認してください。");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-4 rounded-card border border-line bg-card p-5 sm:p-6">
        <div className="text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary">
            <KeyRound aria-hidden className="size-6" />
          </span>
          <h1 className="mt-3 text-xl font-bold">新しいパスワード</h1>
          {email && <p className="mt-1 text-sm break-all text-muted">{email}</p>}
        </div>

        {done ? (
          <>
            <p role="status" className="rounded-control bg-secondary px-3 py-2 text-sm">
              パスワードを変更しました。次からは新しいパスワードでログインしてください。
            </p>
            <Button className="w-full" onClick={onDone}>
              ホームへ
            </Button>
          </>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <TextField
              label="新しいパスワード"
              type="password"
              autoComplete="new-password"
              value={password}
              error={errors.password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <TextField
              label="新しいパスワード(確認)"
              type="password"
              autoComplete="new-password"
              value={confirm}
              error={errors.confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
            <p className="-mt-2 text-xs text-muted">{PASSWORD_MIN_LENGTH}文字以上にしてください。</p>
            {message && (
              <p role="alert" className="text-sm text-danger">
                {message}
              </p>
            )}
            <Button type="submit" disabled={isSaving} className="w-full">
              パスワードを変更する
            </Button>
            <button
              type="button"
              onClick={() => void getSupabase().auth.signOut({ scope: "local" })}
              className="mx-auto block min-h-11 text-sm text-muted underline-offset-4 hover:underline"
            >
              変更せずにやめる
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
