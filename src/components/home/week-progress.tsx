"use client";

import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useHabitLogs } from "@/hooks/use-habit-logs";
import { useHabits } from "@/hooks/use-habits";
import { useToday } from "@/hooks/use-today";
import { addDays, startOfWeek } from "@/lib/date/date-key";
import { getWeekProgress } from "@/lib/domain/schedule";

const percent = (rate: number) => Math.round(rate * 100);

export function WeekProgressSection() {
  const today = useToday();
  const { habits, archivedHabits, error } = useHabits();
  const { logs, error: logsError } = useHabitLogs();

  if (error ?? logsError) {
    return (
      <Card title="今週の進捗">
        <p className="text-sm text-muted">
          データを読み込めないため、表示できません。
        </p>
      </Card>
    );
  }

  if (!today || !habits || !archivedHabits || !logs) {
    return (
      <Card title="今週の進捗">
        <p className="text-sm text-muted">読み込み中…</p>
      </Card>
    );
  }

  const allHabits = [...habits, ...archivedHabits];
  const thisWeekStart = startOfWeek(today);
  const thisWeek = getWeekProgress(allHabits, logs, thisWeekStart);
  const lastWeek = getWeekProgress(allHabits, logs, addDays(thisWeekStart, -7));

  if (thisWeek.rate === null) {
    return (
      <Card title="今週の進捗">
        <p className="text-sm text-muted">
          習慣を登録すると、1週間の達成率が表示されます。
        </p>
      </Card>
    );
  }

  const diff =
    lastWeek.rate === null
      ? null
      : percent(thisWeek.rate) - percent(lastWeek.rate);

  return (
    <Card title="今週の進捗">
      <p className="text-3xl font-bold">
        {percent(thisWeek.rate)}
        <span className="ml-0.5 text-base">%</span>
      </p>
      <p className="mt-1 text-sm text-muted">
        今週の予定 {thisWeek.planned}回のうち {thisWeek.achieved}回 達成
      </p>
      <div className="mt-3">
        <ProgressBar value={thisWeek.rate} label="今週の達成率" />
      </div>
      <p className="mt-4 border-t border-line pt-3 text-sm">
        先週{" "}
        {lastWeek.rate === null ? (
          <span className="text-muted">記録なし</span>
        ) : (
          <>
            <b>{percent(lastWeek.rate)}%</b>
            {diff !== null && (
              <span className="ml-2 text-muted">
                (今週は{diff >= 0 ? `+${diff}` : diff}ポイント)
              </span>
            )}
          </>
        )}
      </p>
    </Card>
  );
}
