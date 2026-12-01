import type { ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatDateLabel } from "@/lib/date/format";
import {
  CHALLENGE_STATUS_LABELS,
  type ChallengeProgress,
  type ChallengeStatus,
} from "@/lib/domain/challenge";

const STATUS_CLASS: Record<ChallengeStatus, string> = {
  upcoming: "bg-background text-muted",
  active: "bg-secondary text-primary-strong",
  paused: "bg-line text-foreground",
  completed: "bg-primary text-card",
  ended: "bg-line text-muted",
};

export function ChallengeStatusBadge({ status }: { status: ChallengeStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CLASS[status]}`}
    >
      {CHALLENGE_STATUS_LABELS[status]}
    </span>
  );
}

interface ChallengeStatsProps {
  progress: ChallengeProgress;
  goalName: string;
}

const percent = (rate: number) => Math.round(rate * 100);

/** チャレンジの期間・経過日数・残り日数・達成日数・達成率 */
export function ChallengeStats({ progress, goalName }: ChallengeStatsProps) {
  const {
    startDate,
    dueDate,
    totalDays,
    elapsedDays,
    remainingDays,
    achievedDays,
    soFar,
    rate,
    totalPlanned,
    pausedDays,
  } = progress;

  return (
    <div className="space-y-3">
      <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
        <CalendarDays aria-hidden className="size-4" />
        <span className="whitespace-nowrap">{formatDateLabel(startDate)}</span>
        <span>〜</span>
        <span className="whitespace-nowrap">
          {dueDate ? formatDateLabel(dueDate) : "期限なし"}
        </span>
        {totalDays !== null && <span>({totalDays}日間)</span>}
      </p>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="経過日数">
          {elapsedDays}
          <Unit>日{totalDays !== null && ` / ${totalDays}日`}</Unit>
        </Stat>
        <Stat label="残り日数">
          {remainingDays === null ? "-" : remainingDays}
          {remainingDays !== null && <Unit>日</Unit>}
        </Stat>
        <Stat label="達成日数">
          {achievedDays}
          <Unit>日</Unit>
        </Stat>
        <Stat label="達成率">
          {rate === null ? "-" : percent(rate)}
          {rate !== null && <Unit>%</Unit>}
        </Stat>
      </dl>

      {rate === null && (progress.status === "active" || progress.status === "paused") && (
        <p className="text-xs text-muted">
          {progress.status === "paused"
            ? "再開すると、また予定に数えます。"
            : "習慣をチェックすると、予定に対する達成率が出ます。"}
        </p>
      )}
      {rate !== null && (
        <div className="space-y-1">
          <ProgressBar
            value={rate}
            label={`目標「${goalName}」の、ここまでの予定に対する達成率`}
          />
          <p className="text-xs text-muted">
            ここまでの予定 {soFar.planned}回のうち {soFar.achieved}回 達成
            {totalPlanned !== null && `(期間全体の予定は約${totalPlanned}回)`}
            {pausedDays > 0 && `。一時停止した${pausedDays}日は予定に含めません`}
          </p>
        </div>
      )}
    </div>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-control bg-background px-3 py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-xl font-bold">{children}</dd>
    </div>
  );
}

function Unit({ children }: { children: ReactNode }) {
  return <span className="ml-0.5 text-xs font-normal text-muted">{children}</span>;
}
