"use client";

import { useId } from "react";
import { CharacterFigure } from "@/components/character/character-figure";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  BODY_TYPES,
  CHARACTERS,
  type BodyType,
  type CharacterId,
} from "@/lib/character/characters";

const BODY_TYPE_OPTIONS = BODY_TYPES.map(({ id, name }) => ({
  value: id,
  label: name,
}));

interface CharacterChooserProps {
  characterId: CharacterId;
  bodyType: BodyType;
  onChange: (patch: { characterId?: CharacterId; bodyType?: BodyType }) => void;
}

/** 目標と一緒に育つキャラクターと、スタートの体型を選ぶ */
export function CharacterChooser({
  characterId,
  bodyType,
  onChange,
}: CharacterChooserProps) {
  const name = useId();

  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">
          一緒に育つキャラクター
        </legend>
        <div className="grid grid-cols-4 gap-2">
          {CHARACTERS.map(({ id, name: label }) => {
            const checked = id === characterId;
            return (
              <label
                key={id}
                className={`flex cursor-pointer flex-col items-center rounded-control border px-1 pt-2 pb-1.5 text-xs has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-strong ${
                  checked
                    ? "border-primary bg-secondary font-semibold"
                    : "border-line bg-card"
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  checked={checked}
                  onChange={() => onChange({ characterId: id })}
                  className="sr-only"
                />
                <CharacterFigure
                  characterId={id}
                  bodyType={bodyType}
                  bodyProgress={0}
                  className="h-14 w-auto sm:h-16"
                />
                <span className="mt-1 whitespace-nowrap">{label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <SegmentedControl
        legend="スタートの体型"
        options={BODY_TYPE_OPTIONS}
        value={bodyType}
        onChange={(value) => onChange({ bodyType: value })}
      />
    </div>
  );
}
