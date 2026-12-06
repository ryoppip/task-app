"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { toAuthMessage } from "@/lib/supabase/auth-messages";
import { getSupabase } from "@/lib/supabase/client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** パスワードを忘れたときに、再設定のメールを送る */
export function ForgotPasswordForm({
  initialEmail,
  onBack,
}: {
  initialEmail: string;
  onBack: () => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("メールアドレスを正しく入力してください。");
      return;
    }
    setError(null);
    setIsSending(true);
    try {
      const { error: sendError } = await getSupabase().auth.resetPasswordForEmail(
        trimmed,
        { redirectTo: window.location.origin },
      );
      if (sendError) setError(toAuthMessage(sendError));
      // 登録されていないアドレスでも同じ案内にする(登録の有無を明かさない)
      else setSentTo(trimmed);
    } catch {
      setError("通信できませんでした。インターネット接続を確認してください。");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-card border border-line bg-card p-5 sm:p-6"
    >
      <div>
        <h2 className="font-semibold">パスワードの再設定</h2>
        <p className="mt-1 text-sm text-muted">
          登録したメールアドレスに、新しいパスワードを決めるためのメールを送ります。
        </p>
      </div>
      <TextField
        label="メールアドレス"
        type="email"
        autoComplete="email"
        inputMode="email"
        value={email}
        error={error}
        onChange={(event) => setEmail(event.target.value)}
      />
      {sentTo && (
        <p role="status" className="rounded-control bg-secondary px-3 py-2 text-sm">
          {sentTo} が登録されていれば、再設定のメールを送りました。メールのリンクを開いて、新しいパスワードを決めてください。届かないときは、迷惑メールフォルダも確認してください。
        </p>
      )}
      <Button type="submit" disabled={isSending} className="w-full">
        {sentTo ? "もう一度送る" : "再設定のメールを送る"}
      </Button>
      <button
        type="button"
        onClick={onBack}
        className="mx-auto block min-h-11 text-sm text-muted underline-offset-4 hover:underline"
      >
        ログインに戻る
      </button>
    </form>
  );
}
