"use client";

import { ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/auth-gate";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { normalizeOtp, toAuthMessage } from "@/lib/supabase/auth-messages";
import { getSupabase } from "@/lib/supabase/client";

type State =
  | { type: "loading" }
  | { type: "off" }
  | { type: "on"; factorId: string }
  /** 認証アプリに登録してもらい、最初のコードを待っている */
  | { type: "enrolling"; factorId: string; qrCode: string; secret: string };

const OTP_HELP = "認証アプリに表示されている6桁のコード";

/** 二段階認証(認証アプリの6桁のコード)。ログインを使うときだけ出す */
export function TwoFactorSection() {
  const { email } = useAuth();
  const [state, setState] = useState<State>({ type: "loading" });
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  useEffect(() => {
    if (email === null) return;
    let active = true;
    void getSupabase()
      .auth.mfa.listFactors()
      .then(({ data, error: listError }) => {
        if (!active) return;
        if (listError) {
          setError(toAuthMessage(listError));
          setState({ type: "off" });
          return;
        }
        const verified = data.totp.find((factor) => factor.status === "verified");
        setState(verified ? { type: "on", factorId: verified.id } : { type: "off" });
      });
    return () => {
      active = false;
    };
  }, [email]);

  if (email === null) return null;

  async function start() {
    setError(null);
    setMessage(null);
    setIsBusy(true);
    try {
      const mfa = getSupabase().auth.mfa;
      // 途中でやめた登録が残っていると、新しく登録できないため消しておく
      const { data: factors } = await mfa.listFactors();
      for (const factor of factors?.all ?? []) {
        if (factor.status === "unverified") await mfa.unenroll({ factorId: factor.id });
      }
      const { data, error: enrollError } = await mfa.enroll({
        factorType: "totp",
        friendlyName: `認証アプリ ${new Date().toISOString()}`,
        issuer: "Habit Quest",
      });
      if (enrollError) {
        setError(toAuthMessage(enrollError));
        return;
      }
      setCode("");
      setState({
        type: "enrolling",
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } catch {
      setError("通信できませんでした。インターネット接続を確認してください。");
    } finally {
      setIsBusy(false);
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.type !== "enrolling") return;
    const otp = normalizeOtp(code);
    if (otp.length !== 6) {
      setError(`${OTP_HELP}を入力してください。`);
      return;
    }
    setError(null);
    setIsBusy(true);
    try {
      const { error: verifyError } = await getSupabase().auth.mfa.challengeAndVerify({
        factorId: state.factorId,
        code: otp,
      });
      if (verifyError) {
        setError(toAuthMessage(verifyError));
        setCode("");
        return;
      }
      setState({ type: "on", factorId: state.factorId });
      setMessage("二段階認証を有効にしました。次のログインから、コードの入力が必要になります。");
    } catch {
      setError("通信できませんでした。インターネット接続を確認してください。");
    } finally {
      setIsBusy(false);
    }
  }

  async function cancelEnroll() {
    if (state.type !== "enrolling") return;
    setIsBusy(true);
    await getSupabase().auth.mfa.unenroll({ factorId: state.factorId }).catch(() => {});
    setIsBusy(false);
    setError(null);
    setState({ type: "off" });
  }

  async function turnOff() {
    if (state.type !== "on") return;
    setIsBusy(true);
    setError(null);
    try {
      const { error: unenrollError } = await getSupabase().auth.mfa.unenroll({
        factorId: state.factorId,
      });
      if (unenrollError) {
        setError(toAuthMessage(unenrollError));
        return;
      }
      // 認証の強さ(aal)をトークンに反映させる
      await getSupabase().auth.refreshSession();
      setState({ type: "off" });
      setMessage("二段階認証を無効にしました。");
    } catch {
      setError("通信できませんでした。インターネット接続を確認してください。");
    } finally {
      setIsBusy(false);
      setConfirmOff(false);
    }
  }

  return (
    <Card title="二段階認証">
      <p className="-mt-2 text-sm text-muted">
        パスワードに加えて、スマホの認証アプリ(Google Authenticator、Microsoft Authenticator など)に表示される6桁のコードでログインします。パスワードが知られても、ほかの人はログインできません。
      </p>

      {state.type === "loading" && <p className="mt-4 text-sm text-muted">読み込み中…</p>}

      {state.type === "off" && (
        <div className="mt-4">
          <p className="text-sm">
            状態: <b>無効</b>
          </p>
          <Button className="mt-3" disabled={isBusy} onClick={() => void start()}>
            <ShieldCheck aria-hidden className="size-4" />
            有効にする
          </Button>
        </div>
      )}

      {state.type === "enrolling" && (
        <form onSubmit={verify} noValidate className="mt-4 space-y-4">
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>認証アプリで、下のQRコードを読み取ります。</li>
            <li>アプリに表示された6桁のコードを入力して「確認して有効にする」を押します。</li>
          </ol>
          <div className="flex flex-wrap items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- Supabase が返す SVG のデータ URL をそのまま表示する */}
            <img
              src={state.qrCode}
              alt="認証アプリに登録するためのQRコード"
              width={176}
              height={176}
              className="rounded-control border border-line bg-card p-2"
            />
            <div className="min-w-0 text-sm">
              <p className="text-muted">読み取れないときは、このキーを入力します</p>
              <code
                data-testid="totp-secret"
                className="mt-1 block rounded-control bg-background px-2 py-1 font-mono text-sm break-all select-all"
              >
                {state.secret}
              </code>
            </div>
          </div>
          <TextField
            label="確認コード"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={9}
            value={code}
            error={error}
            onChange={(event) => setCode(event.target.value)}
            className="max-w-48"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isBusy}>
              確認して有効にする
            </Button>
            <Button variant="secondary" disabled={isBusy} onClick={() => void cancelEnroll()}>
              やめる
            </Button>
          </div>
        </form>
      )}

      {state.type === "on" && (
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-sm">
            <ShieldCheck aria-hidden className="size-4 text-primary-strong" />
            状態: <b className="text-primary-strong">有効</b>
          </p>
          <p className="mt-1 text-xs text-muted">
            認証アプリを入れたスマホをなくすとログインできなくなります。機種変更の前に、いったん無効にしてください。
          </p>
          <Button
            variant="secondary"
            className="mt-3"
            disabled={isBusy}
            onClick={() => setConfirmOff(true)}
          >
            無効にする
          </Button>
        </div>
      )}

      {state.type !== "enrolling" && error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-3 text-sm text-primary-strong">
          {message}
        </p>
      )}

      <Dialog open={confirmOff} title="二段階認証を無効にする" onClose={() => setConfirmOff(false)}>
        <div className="space-y-4">
          <p>二段階認証を無効にしますか?</p>
          <p className="text-sm text-muted">
            無効にすると、パスワードだけでログインできるようになります。
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirmOff(false)}>
              キャンセル
            </Button>
            <Button
              className="bg-danger hover:bg-danger/90"
              disabled={isBusy}
              onClick={() => void turnOff()}
            >
              無効にする
            </Button>
          </div>
        </div>
      </Dialog>
    </Card>
  );
}
