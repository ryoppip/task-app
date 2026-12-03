"use client";

import { ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { normalizeOtp, toAuthMessage } from "@/lib/supabase/auth-messages";
import { getSupabase } from "@/lib/supabase/client";

/**
 * 二段階認証を有効にしているユーザーの、パスワードのあとのコード入力。
 * 確認できるとログイン状態が aal2 に上がり、アプリの画面に切り替わる
 */
export function MfaChallengeScreen({ email }: { email: string | null }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const otp = normalizeOtp(code);
    if (otp.length !== 6) {
      setError("認証アプリに表示されている6桁の数字を入力してください。");
      return;
    }
    setError(null);
    setIsVerifying(true);
    try {
      const auth = getSupabase().auth;
      const { data, error: listError } = await auth.mfa.listFactors();
      const factor = data?.totp.find((item) => item.status === "verified");
      if (listError || !factor) {
        setError("二段階認証の設定を読み込めませんでした。もう一度ログインしてください。");
        return;
      }
      const { error: verifyError } = await auth.mfa.challengeAndVerify({
        factorId: factor.id,
        code: otp,
      });
      if (verifyError) {
        setError(toAuthMessage(verifyError));
        setCode("");
      } else {
        router.replace("/");
      }
    } catch {
      setError("通信できませんでした。インターネット接続を確認してください。");
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-card border border-line bg-card p-5 sm:p-6"
      >
        <div className="text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary">
            <ShieldCheck aria-hidden className="size-6" />
          </span>
          <h1 className="mt-3 text-xl font-bold">二段階認証</h1>
          <p className="mt-1 text-sm text-muted">
            {email && <span className="block break-all">{email}</span>}
            認証アプリに表示されている6桁のコードを入力してください。
          </p>
        </div>
        <TextField
          label="確認コード"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={9}
          value={code}
          error={error}
          onChange={(event) => setCode(event.target.value)}
          className="[&_input]:text-center [&_input]:text-xl [&_input]:tracking-[0.3em]"
        />
        <Button type="submit" disabled={isVerifying} className="w-full">
          確認する
        </Button>
        <button
          type="button"
          onClick={() => void getSupabase().auth.signOut({ scope: "local" })}
          className="mx-auto block min-h-11 text-sm text-muted underline-offset-4 hover:underline"
        >
          別のアカウントでログインする
        </button>
      </form>
    </main>
  );
}
