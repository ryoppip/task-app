"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ACCOUNT_DELETED_KEY } from "@/components/account/delete-account-section";
import { ForgotPasswordForm } from "./forgot-password-form";
import { CharacterFigure } from "@/components/character/character-figure";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TextField } from "@/components/ui/text-field";
import {
  PASSWORD_MIN_LENGTH,
  readRedirectError,
  toAuthMessage,
} from "@/lib/supabase/auth-messages";
import { getSupabase } from "@/lib/supabase/client";

type Mode = "signIn" | "signUp";

const MODE_OPTIONS = [
  { value: "signIn" as const, label: "ログイン" },
  { value: "signUp" as const, label: "新規登録" },
];

export function LoginScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  // 確認メールのリンクの期限切れなどで戻ってきたときは、そのことを伝える
  const [message, setMessage] = useState<string | null>(() =>
    typeof window !== "undefined" ? readRedirectError(window.location.hash) : null,
  );
  /** 確認メールを待っているメールアドレス(再送ボタンを出す) */
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");
  // アカウントを削除した直後なら、そのことを伝える(ログイン画面はブラウザでだけ描画される)
  const [notice, setNotice] = useState<string | null>(() =>
    typeof window !== "undefined" && window.sessionStorage.getItem(ACCOUNT_DELETED_KEY)
      ? "アカウントとすべてのデータを削除しました。"
      : null,
  );
  useEffect(() => {
    window.sessionStorage.removeItem(ACCOUNT_DELETED_KEY);
    // エラーの入った URL を残さない
    if (readRedirectError(window.location.hash)) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  async function resend() {
    if (!pendingEmail) return;
    setResendState("sending");
    setMessage(null);
    const { error } = await getSupabase().auth.resend({
      type: "signup",
      email: pendingEmail,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      setMessage(toAuthMessage(error));
      setResendState("idle");
    } else {
      setResendState("sent");
    }
  }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgot, setForgot] = useState(false);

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
        if (error) {
          setMessage(toAuthMessage(error));
          // 確認がまだなら、確認メールを送り直せるようにする
          if (error.code === "email_not_confirmed") {
            setPendingEmail(trimmed);
            setResendState("idle");
          }
        } else {
          // ログインしたら、どの画面にいてもホームから始める
          router.replace("/");
        }
      } else {
        const { data, error } = await auth.signUp({
          email: trimmed,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) setMessage(toAuthMessage(error));
        else if (data.session) {
          // メールの確認がない設定では、登録と同時にログインする。ログインと同じくホームから始める
          router.replace("/");
        } else {
          // メールの確認が必要な設定。登録済みのアドレスでも同じ案内にする(登録の有無を明かさない)
          setNotice(
            `${trimmed} に確認メールを送りました。メールのリンクを開くと登録が完了し、そのままログインします。`,
          );
          setPendingEmail(trimmed);
          setResendState("idle");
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

        {forgot ? (
          <ForgotPasswordForm
            initialEmail={email}
            onBack={() => {
              setForgot(false);
              setMessage(null);
            }}
          />
        ) : (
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
              {PASSWORD_MIN_LENGTH}文字以上にしてください。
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
          {pendingEmail && (
            <div className="rounded-control border border-line px-3 py-2 text-sm">
              <p className="text-muted">
                メールが届かないときは、迷惑メールフォルダも確認してください。
              </p>
              {resendState === "sent" ? (
                <p role="status" className="mt-1 font-semibold text-primary-strong">
                  確認メールを送り直しました。
                </p>
              ) : (
                <button
                  type="button"
                  disabled={resendState === "sending"}
                  onClick={() => void resend()}
                  className="mt-1 inline-flex min-h-11 items-center font-semibold text-primary-strong underline-offset-4 hover:underline disabled:opacity-50"
                >
                  確認メールを送り直す
                </button>
              )}
            </div>
          )}
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {mode === "signIn" ? "ログイン" : "登録する"}
          </Button>
          {mode === "signIn" && (
            <button
              type="button"
              onClick={() => setForgot(true)}
              className="mx-auto block min-h-11 text-sm text-primary-strong underline-offset-4 hover:underline"
            >
              パスワードを忘れた方
            </button>
          )}
        </form>
        )}
      </div>
    </main>
  );
}
