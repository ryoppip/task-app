"use client";

import { Upload } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useLocalImport } from "@/hooks/use-local-import";
import { toErrorMessage } from "@/lib/repositories/errors";

/** ログイン前にこのブラウザへ保存していたデータの取り込み。対象がなければ何も出さない */
export function LocalImportCard() {
  const { summary, status, importData, dismiss } = useLocalImport();
  const [error, setError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  if (status === "done") {
    return (
      <p role="status" className="rounded-card border border-line bg-secondary px-5 py-4 text-sm">
        このブラウザのデータを取り込みました。
      </p>
    );
  }
  if (!summary || status === "dismissed") return null;

  const parts = [
    summary.goals > 0 && `目標 ${summary.goals}件`,
    summary.habits > 0 && `習慣 ${summary.habits}件`,
    summary.habitLogs > 0 && `達成の記録 ${summary.habitLogs}件`,
    summary.tasks > 0 && `タスク ${summary.tasks}件`,
    summary.dailyReviews > 0 && `振り返り ${summary.dailyReviews}件`,
  ].filter(Boolean);

  async function run() {
    setError(null);
    setIsImporting(true);
    try {
      await importData();
    } catch (cause) {
      setError(toErrorMessage(cause));
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <section
      aria-labelledby="local-import-title"
      className="rounded-card border border-dashed border-primary bg-card p-5"
    >
      <h2 id="local-import-title" className="flex items-center gap-2 font-semibold">
        <Upload aria-hidden className="size-4" />
        このブラウザのデータを取り込めます
      </h2>
      <p className="mt-1 text-sm text-muted">
        ログインする前にこのブラウザへ記録していたデータ({parts.join("、")})があります。このアカウントに取り込みますか?
        まだ何も記録していないアカウントにだけ取り込めます。
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => void run()} disabled={isImporting}>
          {isImporting ? "取り込み中…" : "取り込む"}
        </Button>
        <Button variant="secondary" onClick={dismiss} disabled={isImporting}>
          取り込まない
        </Button>
      </div>
    </section>
  );
}
