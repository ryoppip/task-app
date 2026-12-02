"use client";

import type { AuthError } from "@supabase/supabase-js";
import { useState, type FormEvent } from "react";
import { CharacterFigure } from "@/components/character/character-figure";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TextField } from "@/components/ui/text-field";
import { getSupabase } from "@/lib/supabase/client";

type Mode = "signIn" | "signUp";

const MODE_OPTIONS = [
  { value: "signIn" as const, label: "ログイン" },
  { value: "signUp" as const, label: "新規登録" },
];

export const PASSWORD_MIN_LENGTH = 8;

/** Supabase Auth のエラーを、画面に出す日本語にする */
export function toAuthMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "メールアドレスかパスワードが違います。";
    case "email_not_confirmed":
      return "確認メールのリンクを開いてから、ログインしてください。";
    case "user_already_exists":
    case "email_exists":
      return "このメールアドレスはすでに登録されています。ログインしてください。";
    case "weak_password":
      return `パスワードは${PASSWORD_MIN_LENGTH}文字以上で、推測されにくいものにしてください。`;
    case "email_address_invalid":
    case "validation_failed":
      return "メールアドレスの形式が正しくありません。";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "操作が多すぎます。しばらく時間をおいてから、もう一度お試しください。";
    case "signup_disabled":
      return "現在、新規登録を受け付けていません。";
    default:
      return "うまくいきませんでした。通信状態を確認して、もう一度お試しください。";
  }
}

export function LoginScreen() {
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [message, setMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setNotice(null);
    const trimmed = email.trim();
    const nextErrors: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      nextErrors.email = "メールアドレスを正しく入力してください。";
    }
    if (mode === "signUp" && password.length < PASSWORD_MIN_LENGTH) {
      nextErrors.password = `パスワードは${PASSWORD_MIN_LENGTH}文字以上にしてください。`;
    } else if (password === "") {
      nextErrors.password = "パスワードを入力してください。";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const auth = getSupabase().auth;
      if (mode === "signIn") {
        const { error } = await auth.signInWithPassword({ email: trimmed, password });
        if (error) setMessage(toAuthMessage(error));
        // 成功するとログイン状態が変わり、アプリの画面に切り替わる
      } else {
        const { data, error } = await auth.signUp({
          email: trimmed,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) setMessage(toAuthMessage(error));
        else if (!data.session) {
          setNotice(
            `${trimmed} に確認メールを送りました。メールのリンクを開いてから、ログインしてください。`,
          );
          setMode("signIn");
          setPassword("");
        }
      }
    } catch {
      setMessage("通信できませんでした。インターネット接続を確認してください。");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <CharacterFigure
            characterId="shimaenaga"
            bodyType="slim"
            bodyProgress={0.5}
            className="mx-auto h-32 w-auto"
          />
          <h1 className="mt-3 text-2xl font-bold">Habit Quest</h1>
          <p className="mt-1 text-sm text-muted">
            目標を決めて、習慣を記録するほど、キャラクターがたくましく育ちます。
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-card border border-line bg-card p-5 sm:p-6"
        >
          <SegmentedControl
            legend="ログインまたは新規登録"
            options={MODE_OPTIONS}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setMessage(null);
              setErrors({});
            }}
          />
          <TextField
            label="メールアドレス"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            error={errors.email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <TextField
            label="パスワード"
            type="password"
            autoComplete={mode === "signIn" ? "current-password" : "new-password"}
            value={password}
            error={errors.password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {mode === "signUp" && (
            <p className="-mt-2 text-xs text-muted">
              {PASSWORD_MIN_LENGTH}文字以上にしてください。登録すると確認メールが届きます。
            </p>
          )}
          {message && (
            <p role="alert" className="text-sm text-danger">
              {message}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-control bg-secondary px-3 py-2 text-sm">
              {notice}
            </p>
          )}
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {mode === "signIn" ? "ログイン" : "登録する"}
          </Button>
        </form>
      </div>
    </main>
  );
}
