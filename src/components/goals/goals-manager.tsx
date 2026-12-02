"use client";

import { Plus, Target, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { HabitForm } from "@/components/habits/habit-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useAchievementToggle } from "@/hooks/use-achievement-toggle";
import { useGoals } from "@/hooks/use-goals";
import { useHabitLogs } from "@/hooks/use-habit-logs";
import { useHabits } from "@/hooks/use-habits";
import { useTasks } from "@/hooks/use-tasks";
import { useToday } from "@/hooks/use-today";
import { toDateKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import type { Goal, Habit } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";
import { GoalCard } from "./goal-card";
import { GoalForm } from "./goal-form";
import { UnsortedHabits } from "./unsorted-habits";
import { pickNewCharacter, UNSORTED_GOAL_ID } from "@/lib/domain/goal";

type DialogState =
  | { type: "closed" }
  | { type: "createGoal" }
  | { type: "editGoal"; goal: Goal }
  | { type: "archiveGoal"; goal: Goal }
  | { type: "deleteGoal"; goal: Goal }
  | { type: "deleteUnsorted"; habits: Habit[] }
  | { type: "createHabit"; goal: Goal }
  | { type: "editHabit"; habit: Habit }
  | { type: "archiveHabit"; habit: Habit };

const dateOf = (timestamp: string | null) =>
  timestamp ? formatDateLabel(toDateKey(new Date(timestamp))) : "";

/** 目標を決めて、その目標を達成するための習慣を設定する画面 */
export function GoalsManager() {
  const today = useToday();
  const goalsState = useGoals();
  const habitsState = useHabits();
  const { logs, error: logsError } = useHabitLogs();
  const achievement = useAchievementToggle();
  const { tasks } = useTasks();
  const [dialog, setDialog] = useState<DialogState>({ type: "closed" });
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isPausing, setIsPausing] = useState(false);
  const [pauseError, setPauseError] = useState<string | null>(null);
  const close = () => setDialog({ type: "closed" });

  const { goals, archivedGoals } = goalsState;
  const { habits, archivedHabits } = habitsState;
  const loadError = goalsState.error ?? habitsState.error ?? logsError;
  if (loadError) {
    return (
      <p role="alert" className="text-sm text-danger">
        {toErrorMessage(loadError)}
      </p>
    );
  }
  if (
    !goals ||
    !archivedGoals ||
    !habits ||
    !archivedHabits ||
    !logs ||
    !today
  ) {
    return <p className="text-sm text-muted">読み込み中…</p>;
  }

  const allHabits = [...habits, ...archivedHabits];
  const unsortedHabits = habits.filter(
    (habit) => habit.goalId === UNSORTED_GOAL_ID,
  );
  const activeGoalIds = new Set([
    ...goals.map((goal) => goal.id),
    UNSORTED_GOAL_ID,
  ]);
  // 目標ごと終えた習慣は「終えた目標」に、それ以外は「削除した習慣」に出す
  const deletedHabits = archivedHabits.filter((habit) =>
    activeGoalIds.has(habit.goalId),
  );
  const logCount = (habitIds: string[]) =>
    logs.filter((log) => habitIds.includes(log.habitId)).length;

  async function runPause(action: () => Promise<void>) {
    setIsPausing(true);
    setPauseError(null);
    try {
      await action();
    } catch (cause) {
      setPauseError(toErrorMessage(cause));
    } finally {
      setIsPausing(false);
    }
  }

  function openConfirm(state: DialogState) {
    setConfirmError(null);
    setDialog(state);
  }

  async function confirm(action: () => Promise<void>) {
    setConfirmError(null);
    try {
      await action();
      close();
    } catch (cause) {
      setConfirmError(toErrorMessage(cause));
    }
  }

  const habitDialog =
    dialog.type === "createHabit" || dialog.type === "editHabit"
      ? dialog
      : null;
  const goalDialog =
    dialog.type === "createGoal" || dialog.type === "editGoal" ? dialog : null;

  return (
    <div className="space-y-5">
      {goals.length > 0 && (
        <div className="flex justify-end">
          <Button onClick={() => setDialog({ type: "createGoal" })}>
            <Plus aria-hidden className="size-4" />
            目標を追加
          </Button>
        </div>
      )}

      {pauseError && (
        <p role="alert" className="text-sm text-danger">
          {pauseError}
        </p>
      )}

      {achievement.error && (
        <p role="alert" className="text-sm text-danger">
          {achievement.error}
        </p>
      )}

      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="まず、目標を決めましょう"
          description="達成したいことを決めてから、そのための習慣を設定します。習慣を記録するほど、キャラクターがたくましく育ちます。"
          action={
            <Button onClick={() => setDialog({ type: "createGoal" })}>
              <Plus aria-hidden className="size-4" />
              目標を決める
            </Button>
          }
        />
      ) : (
        goals.map((goal) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            habits={habits.filter((habit) => habit.goalId === goal.id)}
            allHabits={allHabits.filter((habit) => habit.goalId === goal.id)}
            logs={logs}
            today={today}
            isPending={achievement.isPending}
            onToggle={(habit, date) => void achievement.toggle(habit, date)}
            onAddHabit={(target) =>
              setDialog({ type: "createHabit", goal: target })
            }
            onCreateHabit={habitsState.createHabit}
            onEditHabit={(habit) => setDialog({ type: "editHabit", habit })}
            onArchiveHabit={(habit) =>
              openConfirm({ type: "archiveHabit", habit })
            }
            onEdit={(target) => setDialog({ type: "editGoal", goal: target })}
            onArchive={(target) =>
              openConfirm({ type: "archiveGoal", goal: target })
            }
            onDelete={(target) =>
              openConfirm({ type: "deleteGoal", goal: target })
            }
            onPause={(target) => void runPause(() => goalsState.pauseGoal(target.id))}
            onResume={(target) => void runPause(() => goalsState.resumeGoal(target.id))}
            isPausing={isPausing}
            openTaskCount={
              tasks?.filter(
                (task) => task.goalId === goal.id && task.completedAt === null,
              ).length ?? 0
            }
          />
        ))
      )}

      {unsortedHabits.length > 0 && (
        <UnsortedHabits
          habits={unsortedHabits}
          goals={goals}
          onMove={habitsState.moveHabit}
          onArchive={(habit) => openConfirm({ type: "archiveHabit", habit })}
          onArchiveAll={() =>
            openConfirm({ type: "deleteUnsorted", habits: unsortedHabits })
          }
        />
      )}

      {deletedHabits.length > 0 && (
        <details className="rounded-card border border-line bg-card p-5">
          <summary className="rounded-control text-sm font-medium">
            削除した習慣({deletedHabits.length})
          </summary>
          <ul className="mt-3 divide-y divide-line text-sm">
            {deletedHabits.map((habit) => (
              <li
                key={habit.id}
                className="flex flex-wrap justify-between gap-x-3 py-2"
              >
                <span>{habit.name}</span>
                <span className="text-muted">
                  {dateOf(habit.archivedAt)}に削除・記録{logCount([habit.id])}回
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {archivedGoals.length > 0 && (
        <details className="rounded-card border border-line bg-card p-5">
          <summary className="rounded-control text-sm font-medium">
            終えた目標({archivedGoals.length})
          </summary>
          <ul className="mt-3 divide-y divide-line text-sm">
            {archivedGoals.map((goal) => {
              const goalHabits = allHabits.filter(
                (habit) => habit.goalId === goal.id,
              );
              return (
                <li key={goal.id} className="flex items-center gap-2 py-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap justify-between gap-x-3">
                      <span className="font-medium">{goal.name}</span>
                      <span className="text-muted">
                        {dateOf(goal.archivedAt)}に終了・記録
                        {logCount(goalHabits.map((habit) => habit.id))}回
                      </span>
                    </div>
                    {goalHabits.length > 0 && (
                      <p className="text-xs text-muted">
                        習慣: {goalHabits.map((habit) => habit.name).join("、")}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`終えた目標「${goal.name}」を削除`}
                    onClick={() => openConfirm({ type: "deleteGoal", goal })}
                    className="grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-background hover:text-foreground"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      )}

      <Dialog
        open={goalDialog !== null}
        title={goalDialog?.type === "editGoal" ? "目標を編集" : "目標を決める"}
        onClose={close}
      >
        {goalDialog && (
          <GoalForm
            key={goalDialog.type === "editGoal" ? goalDialog.goal.id : "new"}
            initial={goalDialog.type === "editGoal" ? goalDialog.goal : null}
            today={today}
            newCharacterId={pickNewCharacter(goals)}
            submitLabel={goalDialog.type === "editGoal" ? "保存" : "決める"}
            onCancel={close}
            onSubmit={async (input) => {
              if (goalDialog.type === "editGoal") {
                await goalsState.updateGoal(goalDialog.goal.id, input);
                close();
              } else {
                // 目標を決めたら、続けてその目標の習慣を設定する
                const goal = await goalsState.createGoal(input);
                setDialog({ type: "createHabit", goal });
              }
            }}
          />
        )}
      </Dialog>

      <Dialog
        open={habitDialog !== null}
        title={habitDialog?.type === "editHabit" ? "習慣を編集" : "習慣を追加"}
        onClose={close}
      >
        {habitDialog && (
          <>
            {habitDialog.type === "createHabit" && (
              <p className="mb-4 text-sm text-muted">
                「{habitDialog.goal.name}
                」を達成するために、続けたいことを決めましょう。
              </p>
            )}
            <HabitForm
              key={
                habitDialog.type === "editHabit"
                  ? habitDialog.habit.id
                  : `new-${habitDialog.goal.id}`
              }
              initial={
                habitDialog.type === "editHabit" ? habitDialog.habit : null
              }
              goals={goals}
              defaultGoalId={
                habitDialog.type === "editHabit"
                  ? habitDialog.habit.goalId
                  : habitDialog.goal.id
              }
              submitLabel={habitDialog.type === "editHabit" ? "保存" : "追加"}
              onCancel={close}
              onSubmit={async (input) => {
                if (habitDialog.type === "editHabit") {
                  await habitsState.updateHabit(habitDialog.habit.id, input);
                } else {
                  await habitsState.createHabit(input);
                }
                close();
              }}
            />
          </>
        )}
      </Dialog>

      <Dialog
        open={dialog.type === "archiveHabit"}
        title="習慣を削除"
        onClose={close}
      >
        {dialog.type === "archiveHabit" && (
          <ConfirmBody
            message={`「${dialog.habit.name}」を削除しますか?`}
            note="一覧からは消えますが、これまでの記録と獲得した XP はそのまま残ります。"
            error={confirmError}
            confirmLabel="削除する"
            onCancel={close}
            onConfirm={() =>
              confirm(() => habitsState.archiveHabit(dialog.habit.id))
            }
          />
        )}
      </Dialog>

      <Dialog
        open={dialog.type === "archiveGoal"}
        title="目標を終える"
        onClose={close}
      >
        {dialog.type === "archiveGoal" && (
          <ConfirmBody
            message={`目標「${dialog.goal.name}」を終えますか?`}
            note={`${
              habits.some((habit) => habit.goalId === dialog.goal.id)
                ? "この目標の習慣も一覧から外れます。"
                : ""
            }これまでの記録と獲得した XP、キャラクターの成長はそのまま残り、「チャレンジ」の履歴で振り返れます。`}
            error={confirmError}
            confirmLabel="終える"
            onCancel={close}
            onConfirm={() =>
              confirm(() => goalsState.archiveGoal(dialog.goal.id))
            }
          />
        )}
      </Dialog>

      <Dialog
        open={dialog.type === "deleteGoal"}
        title="目標を削除"
        onClose={close}
      >
        {dialog.type === "deleteGoal" && (
          <ConfirmBody
            message={`目標「${dialog.goal.name}」を削除しますか?`}
            note={
              <DeleteGoalNote
                habitCount={
                  habits.filter((habit) => habit.goalId === dialog.goal.id)
                    .length
                }
              />
            }
            error={confirmError}
            confirmLabel="削除する"
            onCancel={close}
            onConfirm={() =>
              confirm(() => goalsState.removeGoal(dialog.goal.id))
            }
          />
        )}
      </Dialog>

      <Dialog
        open={dialog.type === "deleteUnsorted"}
        title="習慣をまとめて削除"
        onClose={close}
      >
        {dialog.type === "deleteUnsorted" && (
          <ConfirmBody
            message={`目標が決まっていない習慣${dialog.habits.length}個をすべて削除しますか?`}
            note="一覧からは消えますが、これまでの記録と獲得した XP はそのまま残ります。"
            error={confirmError}
            confirmLabel="すべて削除する"
            onCancel={close}
            onConfirm={() =>
              confirm(async () => {
                for (const habit of dialog.habits) {
                  await habitsState.archiveHabit(habit.id);
                }
              })
            }
          />
        )}
      </Dialog>
    </div>
  );
}

function DeleteGoalNote({ habitCount }: { habitCount: number }) {
  return (
    <>
      {habitCount > 0 && `この目標の習慣${habitCount}個も一緒に消えます。`}
      元に戻せません。これまでの記録と獲得した
      XP、キャラクターの成長は残ります。
    </>
  );
}

function ConfirmBody({
  message,
  note,
  error,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  message: string;
  note: ReactNode;
  error: string | null;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="space-y-4">
      <p>{message}</p>
      <p className="text-sm text-muted">{note}</p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>
          キャンセル
        </Button>
        <Button className="bg-danger hover:bg-danger/90" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
