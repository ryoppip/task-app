"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  frequencyLabel,
  HABIT_PRESETS,
  targetLabel,
  type HabitInput,
  type HabitTemplate,
} from "@/lib/domain/habit";
import type { Habit } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";
import { HabitIcon } from "./habit-icon";

interface HabitPresetsProps {
  goalId: string;
  /** この目標の習慣。同じ名前のおすすめは出さない */
  habits: Habit[];
  onAdd: (input: HabitInput) => Promise<void>;
}

/** 目標に、おすすめの習慣をそのまま追加する */
export function HabitPresets({ goalId, habits, onAdd }: HabitPresetsProps) {
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const presets = HABIT_PRESETS.filter(
    (preset) => !habits.some((habit) => habit.name === preset.name),
  );
  if (presets.length === 0) return null;

  async function add(preset: HabitTemplate) {
    setAdding(preset.name);
    setError(null);
    try {
      await onAdd({ ...preset, goalId });
    } catch (cause) {
      setError(toErrorMessage(cause));
    } finally {
      setAdding(null);
    }
  }

  return (
    <div>
      <p className="text-sm font-medium">おすすめの習慣</p>
      <p className="text-xs text-muted">
        そのまま追加できます。XP や頻度はあとから変えられます。
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <ul className="mt-1 divide-y divide-line">
        {presets.map((preset) => (
          <li key={preset.name} className="flex items-center gap-3 py-2.5">
            <HabitIcon icon={preset.icon} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{preset.name}</p>
              <p className="text-xs text-muted">
                {[
                  frequencyLabel(preset.frequency),
                  preset.target && targetLabel(preset.target),
                  `${preset.xp} XP`,
                ]
                  .filter(Boolean)
                  .join(" ・ ")}
              </p>
            </div>
            <Button
              variant="secondary"
              disabled={adding !== null}
              aria-label={`${preset.name}を追加`}
              onClick={() => add(preset)}
            >
              <Plus aria-hidden className="size-4" />
              追加
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
