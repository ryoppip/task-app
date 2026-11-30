"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useAchievementToggle } from "@/hooks/use-achievement-toggle";
import { useHabitLogs } from "@/hooks/use-habit-logs";
import { useHabits } from "@/hooks/use-habits";
import { useToday } from "@/hooks/use-today";
import { toDateKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import type { Habit } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";
import { HabitCard } from "./habit-card";
import { HabitForm } from "./habit-form";
import { HabitPresets } from "./habit-presets";

type DialogState =
  | { type: "closed" }
  | { type: "create" }
  | { type: "edit"; habit: Habit }
  | { type: "archive"; habit: Habit };

export function HabitsManager() {
  const today = useToday();
  const { habits, archivedHabits, error, createHabit, updateHabit, archiveHabit } =
    useHabits();
  const { logs, error: logsError } = useHabitLogs();
  const achievement = useAchievementToggle();
  const [dialog, setDialog] = useState<DialogState>({ type: "closed" });
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const close = () => setDialog({ type: "closed" });

  const loadError = error ?? logsError;
  if (loadError) {
    return (
      <p role="alert" className="text-sm text-danger">
        {toErrorMessage(loadError)}
      </p>
    );
  }
  if (!habits || !archivedHabits || !logs || !today) {
    return <p className="text-sm text-muted">読み込み中…</p>;
  }

  async function confirmArchive(habit: Habit) {
    setArchiveError(null);
    try {
      await archiveHabit(habit.id);
      close();
    } catch (cause) {
      setArchiveError(toErrorMessage(cause));
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={() => setDialog({ type: "create" })}>
          <Plus aria-hidden className="size-4" />
          習慣を追加
        </Button>
      </div>

      {achievement.error && (
        <p role="alert" className="text-sm text-danger">
          {achievement.error}
        </p>
      )}

      {habits.length > 0 ? (
        <ul className="space-y-3">
          {habits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              logs={logs}
              today={today}
              isPending={achievement.isPending}
              onToggle={(target, date) => void achievement.toggle(target, date)}
              onEdit={(target) => setDialog({ type: "edit", habit: target })}
              onArchive={(target) => {
                setArchiveError(null);
                setDialog({ type: "archive", habit: target });
              }}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-line bg-card p-6 text-center text-sm text-muted">
          まだ習慣がありません。下のおすすめから追加するか、「習慣を追加」から作ってください。
        </p>
      )}

      <HabitPresets habits={habits} onAdd={createHabit} />

      {archivedHabits.length > 0 && (
        <details className="rounded-card border border-line bg-card p-5">
          <summary className="rounded-control text-sm font-medium">
            削除した習慣({archivedHabits.length})
          </summary>
          <ul className="mt-3 divide-y divide-line text-sm">
            {archivedHabits.map((habit) => (
              <li key={habit.id} className="flex justify-between gap-3 py-2">
                <span>{habit.name}</span>
                <span className="text-muted">
                  {habit.archivedAt &&
                    `${formatDateLabel(toDateKey(new Date(habit.archivedAt)))}に削除`}
                  ・記録{logs.filter((log) => log.habitId === habit.id).length}回
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <Dialog
        open={dialog.type === "create" || dialog.type === "edit"}
        title={dialog.type === "edit" ? "習慣を編集" : "習慣を追加"}
        onClose={close}
      >
        <HabitForm
          key={dialog.type === "edit" ? dialog.habit.id : dialog.type}
          initial={dialog.type === "edit" ? dialog.habit : null}
          submitLabel={dialog.type === "edit" ? "保存" : "追加"}
          onCancel={close}
          onSubmit={async (input) => {
            if (dialog.type === "edit") await updateHabit(dialog.habit.id, input);
            else await createHabit(input);
            close();
          }}
        />
        {dialog.type === "edit" && (
          <p className="mt-3 text-xs text-muted">
            XP を変えても、これまでに獲得した XP は変わりません。
          </p>
        )}
      </Dialog>

      <Dialog
        open={dialog.type === "archive"}
        title="習慣を削除"
        onClose={close}
      >
        {dialog.type === "archive" && (
          <div className="space-y-4">
            <p>「{dialog.habit.name}」を削除しますか?</p>
            <p className="text-sm text-muted">
              一覧からは消えますが、これまでの記録と獲得した XP はそのまま残ります。
            </p>
            {archiveError && (
              <p role="alert" className="text-sm text-danger">
                {archiveError}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={close}>
                キャンセル
              </Button>
              <Button
                className="bg-danger hover:bg-danger/90"
                onClick={() => confirmArchive(dialog.habit)}
              >
                削除する
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
