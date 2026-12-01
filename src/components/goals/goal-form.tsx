"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import type { DateKey } from "@/lib/date/date-key";
import {
  createEmptyGoalDraft,
  GOAL_EXAMPLES,
  GOAL_NAME_MAX_LENGTH,
  GOAL_REASON_MAX_LENGTH,
  toGoalDraft,
  validateGoalDraft,
  type GoalDraft,
  type GoalDraftErrors,
  type GoalInput,
} from "@/lib/domain/goal";
import { toErrorMessage } from "@/lib/repositories/errors";

interface GoalFormProps {
  initial: GoalInput | null;
  today: DateKey;
  submitLabel: string;
  onSubmit: (input: GoalInput) => Promise<void>;
  onCancel: () => void;
}

export function GoalForm({
  initial,
  today,
  submitLabel,
  onSubmit,
  onCancel,
}: GoalFormProps) {
  const id = useId();
  const [draft, setDraft] = useState<GoalDraft>(() =>
    initial ? toGoalDraft(initial) : createEmptyGoalDraft(),
  );
  const [errors, setErrors] = useState<GoalDraftErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function update(patch: Partial<GoalDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setSaveError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateGoalDraft(draft, {
      today,
      allowedDueDate: initial?.dueDate ?? null,
    });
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

  const reasonErrorId = `${id}-reason-error`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <TextField
        label="達成したいこと"
        value={draft.name}
        maxLength={GOAL_NAME_MAX_LENGTH + 20}
        error={errors.name}
        placeholder="例: 体を引き締める"
        onChange={(event) => update({ name: event.target.value })}
      />

      {!initial && (
        <div>
          <p className="mb-1.5 text-sm text-muted">例から選ぶ</p>
          <div className="flex flex-wrap gap-2">
            {GOAL_EXAMPLES.map((example) => (
              <button
                key={example.name}
                type="button"
                onClick={() => update(example)}
                className="min-h-11 rounded-control border border-line bg-background px-3 text-sm hover:border-primary"
              >
                {example.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <label htmlFor={`${id}-reason`} className="mb-1.5 block text-sm font-medium">
          なぜ達成したい？(任意)
        </label>
        <textarea
          id={`${id}-reason`}
          value={draft.reason}
          rows={2}
          maxLength={GOAL_REASON_MAX_LENGTH + 50}
          placeholder="例: 自信を持って好きな服を着たい"
          aria-invalid={errors.reason ? true : undefined}
          aria-describedby={errors.reason ? reasonErrorId : undefined}
          onChange={(event) => update({ reason: event.target.value })}
          className={`w-full rounded-control border bg-card px-3 py-2 text-base ${
            errors.reason ? "border-danger" : "border-muted/40"
          }`}
        />
        {errors.reason && (
          <p id={reasonErrorId} className="mt-1.5 text-sm text-danger">
            {errors.reason}
          </p>
        )}
        <p className="mt-1 text-xs text-muted">
          理由を書いておくと、続ける気持ちを思い出しやすくなります。
        </p>
      </div>

      <div className="flex items-end gap-2">
        <TextField
          label="期限(任意)"
          type="date"
          value={draft.dueDate}
          min={today}
          error={errors.dueDate}
          onChange={(event) => update({ dueDate: event.target.value })}
          className="max-w-52 flex-1"
        />
        {draft.dueDate !== "" && (
          <Button variant="secondary" onClick={() => update({ dueDate: "" })}>
            期限なし
          </Button>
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
