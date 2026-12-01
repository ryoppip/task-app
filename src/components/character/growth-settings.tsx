"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useProfile } from "@/hooks/use-profile";
import { BODY_TYPES } from "@/lib/character/characters";
import { getFinalStage, GROWTH_PERIODS } from "@/lib/domain/growth";
import type { Profile } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";

const PERIOD_OPTIONS = GROWTH_PERIODS.map((days) => ({
  value: days,
  label: `${days}日`,
  hint: getFinalStage(days).labels.slim,
}));

const BODY_TYPE_OPTIONS = BODY_TYPES.map(({ id, name }) => ({
  value: id,
  label: name,
}));

/**
 * 成長の期間(長いほど最終形がたくましくなる)と、スタートの体型。
 * 変えるとすぐ保存し、キャラクターの体型にもその場で反映される。
 */
export function GrowthSettings({ profile }: { profile: Profile }) {
  const { updateProfile } = useProfile();
  const [error, setError] = useState<string | null>(null);

  async function save(patch: Partial<Pick<Profile, "growthPeriod" | "bodyType">>) {
    setError(null);
    try {
      await updateProfile(patch);
    } catch (cause) {
      setError(toErrorMessage(cause));
    }
  }

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-[3fr_2fr]">
        <SegmentedControl
          legend="期間と最終形"
          options={PERIOD_OPTIONS}
          value={profile.growthPeriod}
          onChange={(growthPeriod) => save({ growthPeriod })}
        />
        <SegmentedControl
          legend="スタートの体型"
          options={BODY_TYPE_OPTIONS}
          value={profile.bodyType}
          onChange={(bodyType) => save({ bodyType })}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
