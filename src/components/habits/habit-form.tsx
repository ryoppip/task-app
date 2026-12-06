"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import type { Weekday } from "@/lib/date/date-key";
import {
  CATEGORIES,
  createEmptyDraft,
  TIMES_OF_DAY,
  toDraft,
  validateHabitDraft,
  WEEKDAYS,
  type HabitDraft,
  type HabitDraftErrors,
  type HabitInput,
} from "@/lib/domain/habit";
import type { Category, Frequency, Goal, Target } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";
import { HABIT_ICONS } from "./habit-icon";

interface HabitFormProps {
  initial: HabitInput | null;
  /** 選べる(取り組み中の)目標 */
  goals: Goal[];
  /** 新しく作るときに選んでおく目標 */
  defaultGoalId: string;
  submitLabel: string;
  onSubmit: (input: HabitInput) => Promise<void>;
  onCancel: () => void;
}

const FREQUENCY_TYPES: { id: Frequency["type"]; label: string }[] = [
  { id: "daily", label: "毎日" },
  { id: "weekdays", label: "曜日を指定" },
  { id: "weekly", label: "週◯回" },
];

const SELECT_CLASS =
  "min-h-11 w-full rounded-control border border-muted/40 bg-card px-3 text-base";

/** 選択肢を、押しやすいボタン型のラジオ・チェックボックスで並べる */
function ChoiceChip({
  type,
  name,
  checked,
  onChange,
  children,
  label,
}: {
  type: "radio" | "checkbox";
  name: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
  label?: string;
}) {
  return (
    <label
      className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-control border px-3 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-strong ${
        checked
          ? "border-primary bg-secondary font-semibold"
          : "border-line bg-card"
      }`}
    >
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={onChange}
        aria-label={label}
        className="sr-only"
      />
      {children}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-danger">
      {message}
    </p>
  );
}

export function HabitForm({
  initial,
  goals,
  defaultGoalId,
  submitLabel,
  onSubmit,
  onCancel,
}: HabitFormProps) {
  const id = useId();
  const [draft, setDraft] = useState<HabitDraft>(() =>
    initial
      ? {
          ...toDraft(initial),
          // 選べない目標(移行用の入れ物など)のままなら、選び直してもらう
          goalId: goals.some((goal) => goal.id === initial.goalId)
            ? initial.goalId
            : "",
        }
      : createEmptyDraft(defaultGoalId),
  );
  const [errors, setErrors] = useState<HabitDraftErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function update(patch: Partial<HabitDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setSaveError(null);
  }

  function toggleWeekday(day: Weekday) {
    update({
      weekdays: draft.weekdays.includes(day)
        ? draft.weekdays.filter((item) => item !== day)
        : [...draft.weekdays, day],
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateHabitDraft(draft);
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

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor={`${id}-goal`} className="mb-1.5 block text-sm font-medium">
          目標
        </label>
        <select
          id={`${id}-goal`}
          value={draft.goalId}
          aria-invalid={errors.goalId ? true : undefined}
          aria-describedby={errors.goalId ? `${id}-goal-error` : undefined}
          onChange={(event) => update({ goalId: event.target.value })}
          className={SELECT_CLASS}
        >
          {!goals.some((goal) => goal.id === draft.goalId) && (
            <option value="">目標を選んでください</option>
          )}
          {goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.name}
            </option>
          ))}
        </select>
        <FieldError id={`${id}-goal-error`} message={errors.goalId} />
      </div>

      <TextField
        label="習慣名"
        value={draft.name}
        maxLength={60}
        error={errors.name}
        placeholder="例: 読書"
        onChange={(event) => update({ name: event.target.value })}
      />

      <div className="sm:max-w-xs">
        <div>
          <label htmlFor={`${id}-category`} className="mb-1.5 block text-sm font-medium">
            カテゴリー
          </label>
          <select
            id={`${id}-category`}
            value={draft.category}
            onChange={(event) =>
              update({ category: event.target.value as Category })
            }
            className={SELECT_CLASS}
          >
            {CATEGORIES.map(({ id: value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">時間帯</legend>
        <div className="flex flex-wrap gap-2">
          {TIMES_OF_DAY.map(({ id: value, label }) => (
            <ChoiceChip
              key={value}
              type="radio"
              name={`${id}-time`}
              checked={draft.timeOfDay === value}
              onChange={() => update({ timeOfDay: value })}
            >
              {label}
            </ChoiceChip>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">実施頻度</legend>
        <div className="flex flex-wrap gap-2">
          {FREQUENCY_TYPES.map(({ id: value, label }) => (
            <ChoiceChip
              key={value}
              type="radio"
              name={`${id}-frequency`}
              checked={draft.frequencyType === value}
              onChange={() => update({ frequencyType: value })}
            >
              {label}
            </ChoiceChip>
          ))}
        </div>

        {draft.frequencyType === "weekdays" && (
          <div className="mt-3">
            <div
              role="group"
              aria-label="実施する曜日"
              aria-describedby={errors.weekdays ? `${id}-weekdays` : undefined}
              className="flex flex-wrap gap-2"
            >
              {WEEKDAYS.map(({ id: day, label }) => (
                <ChoiceChip
                  key={day}
                  type="checkbox"
                  name={`${id}-weekday`}
                  label={`${label}曜日`}
                  checked={draft.weekdays.includes(day)}
                  onChange={() => toggleWeekday(day)}
                >
                  {label}
                </ChoiceChip>
              ))}
            </div>
            <FieldError id={`${id}-weekdays`} message={errors.weekdays} />
          </div>
        )}

        {draft.frequencyType === "weekly" && (
          <TextField
            label="1週間の回数"
            inputMode="numeric"
            value={draft.weeklyTimes}
            error={errors.weeklyTimes}
            onChange={(event) => update({ weeklyTimes: event.target.value })}
            className="mt-3 max-w-40"
          />
        )}
      </fieldset>

      <div>
        <div className="flex items-end gap-2">
          <TextField
            label="1日の量(任意)"
            inputMode="numeric"
            value={draft.targetValue}
            placeholder="例: 15"
            onChange={(event) => update({ targetValue: event.target.value })}
            aria-describedby={errors.targetValue ? `${id}-target` : undefined}
            className="max-w-40"
          />
          <select
            aria-label="量の単位"
            value={draft.targetUnit}
            onChange={(event) =>
              update({ targetUnit: event.target.value as Target["unit"] })
            }
            className={`${SELECT_CLASS} w-24`}
          >
            <option value="minutes">分</option>
            <option value="count">回</option>
          </select>
        </div>
        <FieldError id={`${id}-target`} message={errors.targetValue} />
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">アイコン</legend>
        <div className="flex flex-wrap gap-2">
          {HABIT_ICONS.map(({ id: value, label, Icon }) => (
            <ChoiceChip
              key={value}
              type="radio"
              name={`${id}-icon`}
              label={label}
              checked={draft.icon === value}
              onChange={() => update({ icon: value })}
            >
              <Icon aria-hidden className="size-5" />
            </ChoiceChip>
          ))}
        </div>
      </fieldset>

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
