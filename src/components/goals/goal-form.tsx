"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TextField } from "@/components/ui/text-field";
import type { CharacterId } from "@/lib/character/characters";
import {
  getFinalStage,
  GROWTH_PERIODS,
  type GrowthPeriod,
} from "@/lib/domain/growth";
import { CharacterChooser } from "./character-chooser";
import { isDateKey, type DateKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import {
  createEmptyGoalDraft,
  dueDateForPeriod,
  GOAL_EXAMPLES,
  GOAL_PERIODS,
  matchGoalPeriod,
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
  /** 新しい目標で最初に選んでおくキャラクター */
  newCharacterId: CharacterId;
  submitLabel: string;
  onSubmit: (input: GoalInput) => Promise<void>;
  onCancel: () => void;
}

/** 期限の決め方: 期限なし / 期間(日数) / 日付で指定 */
type DueMode = "none" | GrowthPeriod | "date";

const GROWTH_PERIOD_OPTIONS = GROWTH_PERIODS.map((days) => ({
  value: days,
  label: `${days}日`,
  hint: getFinalStage(days).labels.slim,
}));

const CHIP_CLASS =
  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control border px-3 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-strong";

export function GoalForm({
  initial,
  today,
  newCharacterId,
  submitLabel,
  onSubmit,
  onCancel,
}: GoalFormProps) {
  const id = useId();
  const [draft, setDraft] = useState<GoalDraft>(() =>
    initial
      ? toGoalDraft(initial)
      : {
          ...createEmptyGoalDraft(today, newCharacterId),
          dueDate: dueDateForPeriod(today, 30),
          growthPeriod: 30,
        },
  );
  const [dueMode, setDueMode] = useState<DueMode>(() => {
    const dueDate = initial?.dueDate ?? null;
    if (dueDate === null) return initial ? "none" : 30;
    const period = matchGoalPeriod(initial?.startDate ?? today, dueDate);
    return GROWTH_PERIODS.find((days) => days === period) ?? "date";
  });
  const [errors, setErrors] = useState<GoalDraftErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function update(patch: Partial<GoalDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setSaveError(null);
  }

  function selectDueMode(mode: DueMode) {
    setDueMode(mode);
    if (mode === "none") update({ dueDate: "" });
    else if (typeof mode === "number") {
      // 期間を選ぶと、キャラクターもその日数で最終形まで育つ
      update({
        dueDate: dueDateForPeriod(draft.startDate, mode),
        growthPeriod: mode,
      });
    }
  }

  /** 期間で決めているときは、開始日を変えると期限も一緒にずらす */
  function changeStartDate(startDate: string) {
    update(
      typeof dueMode === "number" && isDateKey(startDate)
        ? { startDate, dueDate: dueDateForPeriod(startDate, dueMode) }
        : { startDate },
    );
  }

  const dueOptions: { mode: DueMode; label: string }[] = [
    ...GOAL_PERIODS.map((days) => ({ mode: days, label: `${days}日` })),
    { mode: "date", label: "日付で指定" },
    { mode: "none", label: "期限なし" },
  ];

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

      <TextField
        label="開始日"
        type="date"
        value={draft.startDate}
        error={errors.startDate}
        onChange={(event) => changeStartDate(event.target.value)}
        className="max-w-52"
      />

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">期間</legend>
        <p className="-mt-1 mb-2 text-xs text-muted">
          習慣にするための目標期間です。期間を決めると、チャレンジとして達成率などを記録します。
        </p>
        <div className="flex flex-wrap gap-2">
          {dueOptions.map(({ mode, label }) => {
            const checked = dueMode === mode;
            return (
              <label
                key={label}
                className={`${CHIP_CLASS} ${
                  checked
                    ? "border-primary bg-secondary font-semibold"
                    : "border-line bg-card"
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-due`}
                  checked={checked}
                  onChange={() => selectDueMode(mode)}
                  className="sr-only"
                />
                {label}
              </label>
            );
          })}
        </div>
        {dueMode === "date" ? (
          <TextField
            label="期限"
            type="date"
            value={draft.dueDate}
            min={today}
            error={errors.dueDate}
            onChange={(event) => update({ dueDate: event.target.value })}
            className="mt-3 max-w-52"
          />
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">
              {draft.dueDate === ""
                ? "期限を決めずに続けます。"
                : isDateKey(draft.startDate)
                  ? `${formatDateLabel(draft.startDate)}〜${formatDateLabel(draft.dueDate)}`
                  : ""}
            </p>
            {errors.dueDate && (
              <p role="alert" className="mt-1.5 text-sm text-danger">
                {errors.dueDate}
              </p>
            )}
          </>
        )}
      </fieldset>

      {typeof dueMode === "number" ? (
        <p className="rounded-control bg-background px-3 py-2 text-sm">
          キャラクターは{dueMode}日で「
          <b>{getFinalStage(dueMode).labels.slim}</b>」まで育ちます。
        </p>
      ) : (
        <SegmentedControl
          legend="キャラクターが最終形になるまで"
          options={GROWTH_PERIOD_OPTIONS}
          value={draft.growthPeriod}
          onChange={(growthPeriod) => update({ growthPeriod })}
        />
      )}

      <CharacterChooser
        characterId={draft.characterId}
        bodyType={draft.bodyType}
        onChange={update}
      />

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
