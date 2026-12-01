"use client";

import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useLevelSummary } from "@/hooks/use-level-summary";
import { toErrorMessage } from "@/lib/repositories/errors";

/** 全体のレベルと XP */
export function LevelSection() {
  const { summary, error } = useLevelSummary();

  if (!summary) {
    return (
      <Card title="レベル">
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {toErrorMessage(error)}
          </p>
        ) : (
          <p className="text-sm text-muted">読み込み中…</p>
        )}
      </Card>
    );
  }

  const { level, totalXp, todayXp } = summary;
  return (
    <Card>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="font-semibold">Lv. {level.level}</h2>
        <p className="text-sm text-muted">
          次のレベルまで {level.xpToNextLevel.toLocaleString("ja-JP")} XP
        </p>
      </div>
      <ProgressBar value={level.progress} label="次のレベルまでの進捗" />
      <dl className="flex gap-8 pt-3 text-sm">
        <div>
          <dt className="text-muted">累計</dt>
          <dd className="font-semibold">{totalXp.toLocaleString("ja-JP")} XP</dd>
        </div>
        <div>
          <dt className="text-muted">今日</dt>
          <dd className="font-semibold">{todayXp.toLocaleString("ja-JP")} XP</dd>
        </div>
      </dl>
    </Card>
  );
}
