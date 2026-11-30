"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  frequencyLabel,
  HABIT_PRESETS,
  targetLabel,
  type HabitInput,
} from "@/lib/domain/habit";
import type { Habit } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";
import { HabitIcon } from "./habit-icon";

interface HabitPresetsProps {
  habits: Habit[];
  onAdd: (input: HabitInput) => Promise<void>;
}

/** おすすめの習慣。追加済みのものは出さない */
export function HabitPresets({ habits, onAdd }: HabitPresetsProps) {
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const presets = HABIT_PRESETS.filter(
    (preset) => !habits.some((habit) => habit.name === preset.name),
  );
  if (presets.length === 0) return null;

  async function add(preset: HabitInput) {
    setAdding(preset.name);
    setError(null);
    try {
      await onAdd(preset);
    } catch (cause) {
      setError(toErrorMessage(cause));
    } finally {
      setAdding(null);
    }
  }

  return (
    <Card title="おすすめの習慣">
      <p className="-mt-2 mb-4 text-sm text-muted">
        そのまま追加できます。XP や頻度はあとから変えられます。
      </p>
      {error && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {error}
        </p>
      )}
      <ul className="divide-y divide-line">
        {presets.map((preset) => (
          <li key={preset.name} className="flex items-center gap-3 py-3">
            <HabitIcon icon={preset.icon} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{preset.name}</p>
              <p className="text-sm text-muted">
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
    </Card>
  );
}
