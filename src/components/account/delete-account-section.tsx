"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/auth-gate";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { getSupabase } from "@/lib/supabase/client";

/** 確認のために入力してもらう言葉 */
export const DELETE_CONFIRM_WORD = "削除";

/** ログイン画面で「削除しました」と伝えるための印(sessionStorage) */
export const ACCOUNT_DELETED_KEY = "habit-quest:account-deleted";

const MESSAGES: Record<string, string> = {
  invalid_password: "パスワードが違います。",
  mfa_required: "二段階認証のコードを入力してログインし直してから、お試しください。",
};

/** アカウントの削除。ログインを使うときだけ出す */
export function DeleteAccountSection() {
  const { email } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [word, setWord] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  if (email === null) return null;

  function close() {
    setOpen(false);
    setPassword("");
    setWord("");
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (word.trim() !== DELETE_CONFIRM_WORD) {
      setError(`確認のため「${DELETE_CONFIRM_WORD}」と入力してください。`);
      return;
    }
    if (password === "") {
      setError("パスワードを入力してください。");
      return;
    }
    setError(null);
    setIsDeleting(true);
    try {
      const supabase = getSupabase();
      const { error: rpcError } = await supabase.rpc("delete_account", {
        p_password: password,
      });
      if (rpcError) {
        setError(
          MESSAGES[rpcError.message] ??
            "削除できませんでした。通信状態を確認して、もう一度お試しください。",
        );
        return;
      }
      window.sessionStorage.setItem(ACCOUNT_DELETED_KEY, "1");
      // アカウントはもうないので、この端末のログイン情報だけ消す
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      setError("通信できませんでした。インターネット接続を確認してください。");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Card title="アカウントの削除">
      <p className="-mt-2 text-sm text-muted">
        アカウントと、目標・習慣・達成の記録・XP・タスク・振り返りなど、すべてのデータを削除します。元に戻すことはできません。
      </p>
      <Button
        variant="secondary"
        className="mt-4 text-danger"
        onClick={() => setOpen(true)}
      >
        <Trash2 aria-hidden className="size-4" />
        アカウントを削除する
      </Button>

      <Dialog open={open} title="アカウントを削除" onClose={close}>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <p>
            <b className="break-all">{email}</b> のアカウントを削除しますか?
          </p>
          <p className="rounded-control bg-line px-3 py-2 text-sm">
            すべてのデータが削除され、元に戻せません。同じメールアドレスで登録し直しても、データは戻りません。
          </p>
          <TextField
            label="パスワード"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <TextField
            label={`確認のため「${DELETE_CONFIRM_WORD}」と入力`}
            value={word}
            autoComplete="off"
            onChange={(event) => setWord(event.target.value)}
          />
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3 border-t border-line pt-4">
            <Button variant="secondary" onClick={close} disabled={isDeleting}>
              キャンセル
            </Button>
            <Button
              type="submit"
              className="bg-danger hover:bg-danger/90"
              disabled={isDeleting}
            >
              {isDeleting ? "削除中…" : "削除する"}
            </Button>
          </div>
        </form>
      </Dialog>
    </Card>
  );
}
