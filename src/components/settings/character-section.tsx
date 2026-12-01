"use client";

import Link from "next/link";
import { GrowthSettings } from "@/components/character/growth-settings";
import { Card } from "@/components/ui/card";
import { useProfile } from "@/hooks/use-profile";
import { getCharacterName } from "@/lib/character/characters";
import { toErrorMessage } from "@/lib/repositories/errors";

export function CharacterSection() {
  const { profile, error } = useProfile();

  return (
    <Card title="キャラクターと成長">
      {profile ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              <span className="text-muted">キャラクター:</span>{" "}
              <b>{getCharacterName(profile.characterId)}</b>
            </p>
            <Link
              href="/characters"
              className="inline-flex min-h-11 items-center rounded-control text-sm font-semibold text-primary-strong underline-offset-4 hover:underline"
            >
              キャラクターを変える
            </Link>
          </div>
          <GrowthSettings profile={profile} />
          <p className="text-xs text-muted">
            期間が長いほど、最終形がたくましくなります。期間や体型を変えても、これまでの記録はそのままです。
          </p>
        </div>
      ) : error ? (
        <p role="alert" className="text-sm text-danger">
          {toErrorMessage(error)}
        </p>
      ) : (
        <p className="text-sm text-muted">読み込み中…</p>
      )}
    </Card>
  );
}
