"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TextField } from "@/components/ui/text-field";
import {
  createEmptyTaskDraft,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_NAME_MAX_LENGTH,
  TASK_PRIORITIES,
  toTaskDraft,
  validateTaskDraft,
  type TaskDraft,
  type TaskDraftErrors,
  type TaskInput,
} from "@/lib/domain/task";
import type { Goal } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";

interface TaskFormProps {
  initial: TaskInput | null;
  /** 選べる目標(取り組み中)。編集中のタスクの目標が終えた目標でも選択肢に残す */
  goals: Goal[];
  /** 編集中のタスクが紐づく、取り組み中ではない目標 */
  currentGoal: Goal | null;
  defaultGoalId: string;
  submitLabel: string;
  onSubmit: (input: Omit<TaskInput, "completedAt">) => Promise<void>;
  onCancel: () => void;
}

const PRIORITY_OPTIONS = TASK_PRIORITIES.map(({ id, label }) => ({
  value: id,
  label,
}));

export function TaskForm({
  initial,
  goals,
  currentGoal,
  defaultGoalId,
  submitLabel,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const id = useId();
  const [draft, setDraft] = useState<TaskDraft>(() =>
    initial ? toTaskDraft(initial) : createEmptyTaskDraft(defaultGoalId),
  );
  const [errors, setErrors] = useState<TaskDraftErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function update(patch: Partial<TaskDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setSaveError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateTaskDraft(draft);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setIsSaving(true);
    try {
      await onSubmit(result.value);
    } catch (cause) {
      setSaveError(toErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  }

  const descriptionErrorId = `${id}-description-error`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <p className="text-sm text-muted">
        1回やれば終わることを登録します。くり返し続けることは、目標の「習慣」に登録してください。
      </p>

      <TextField
        label="タスク名"
        value={draft.name}
        maxLength={TASK_NAME_MAX_LENGTH + 20}
        error={errors.name}
        placeholder="例: ジムの見学を予約する"
        onChange={(event) => update({ name: event.target.value })}
      />

      <div>
        <label htmlFor={`${id}-goal`} className="mb-1.5 block text-sm font-medium">
          関連する目標(任意)
        </label>
        <select
          id={`${id}-goal`}
          value={draft.goalId}
          onChange={(event) => update({ goalId: event.target.value })}
          className="min-h-11 w-full rounded-control border border-muted/40 bg-card px-3 text-base"
        >
          <option value="">目標なし</option>
          {goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.name}
            </option>
          ))}
          {currentGoal && (
            <option value={currentGoal.id}>{currentGoal.name}(終えた目標)</option>
          )}
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="期限(任意)"
          type="date"
          value={draft.dueDate}
          error={errors.dueDate}
          onChange={(event) => update({ dueDate: event.target.value })}
        />
        <SegmentedControl
          legend="優先度"
          options={PRIORITY_OPTIONS}
          value={draft.priority}
          onChange={(priority) => update({ priority })}
        />
      </div>

      <div>
        <label htmlFor={`${id}-description`} className="mb-1.5 block text-sm font-medium">
          詳細(任意)
        </label>
        <textarea
          id={`${id}-description`}
          value={draft.description}
          rows={3}
          maxLength={TASK_DESCRIPTION_MAX_LENGTH + 50}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? descriptionErrorId : undefined}
          onChange={(event) => update({ description: event.target.value })}
          className={`w-full rounded-control border bg-card px-3 py-2 text-base ${
            errors.description ? "border-danger" : "border-muted/40"
          }`}
        />
        {errors.description && (
          <p id={descriptionErrorId} className="mt-1.5 text-sm text-danger">
            {errors.description}
          </p>
        )}
      </div>

      {saveError && (
        <p role="alert" className="text-sm text-danger">
          {saveError}
        </p>
      )}

      <div className="flex justify-end gap-3 border-t border-line pt-4">
        <Button variant="secondary" onClick={onCancel}>
          キャンセル
        </Button>
        <Button type="submit" disabled={isSaving}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
