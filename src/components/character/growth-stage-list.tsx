import Image from "next/image";
import type { BodyType, CharacterId } from "@/lib/character/characters";
import { FIGURE_HEIGHT, FIGURE_WIDTH } from "@/lib/character/figure";
import { getCharacterImage } from "@/lib/character/images";
import {
  getGrowthStages,
  type GrowthPeriod,
  type GrowthStage,
} from "@/lib/domain/growth";
import { CharacterFigure } from "./character-figure";

/** 段階の数(2〜5)ごとの列数。クラス名は静的に書く必要がある */
const COLUMNS: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
  5: "sm:grid-cols-5",
};

const FIGURE_CLASS = "mx-auto h-36 w-auto max-w-full object-contain sm:h-44";

interface GrowthStageListProps {
  characterId: CharacterId;
  bodyType: BodyType;
  period: GrowthPeriod;
  currentStage: GrowthStage | null;
}

/** 選んだ期間の節目の体型を、スタートから最終形まで並べて表示する */
export function GrowthStageList({
  characterId,
  bodyType,
  period,
  currentStage,
}: GrowthStageListProps) {
  const stages = getGrowthStages(period);
  return (
    <ol className={`mt-3 grid grid-cols-2 gap-3 ${COLUMNS[stages.length] ?? ""}`}>
      {stages.map(({ stage, labels, minDays, bodyProgress }) => {
        const isCurrent = stage === currentStage;
        const image = getCharacterImage(characterId, bodyType, stage);
        return (
          <li
            key={stage}
            aria-current={isCurrent ? "step" : undefined}
            className={`rounded-control px-2 py-4 text-center ${
              isCurrent ? "bg-secondary" : "bg-background"
            }`}
          >
            {image ? (
              <Image
                src={image}
                alt=""
                width={FIGURE_WIDTH}
                height={FIGURE_HEIGHT}
                className={FIGURE_CLASS}
              />
            ) : (
              <CharacterFigure
                characterId={characterId}
                bodyType={bodyType}
                bodyProgress={bodyProgress}
                className={FIGURE_CLASS}
              />
            )}
            <p className="mt-2 text-sm font-semibold">{labels[bodyType]}</p>
            <p className="text-xs text-muted">
              {minDays === 0 ? "スタート" : `${minDays}日〜`}
              {isCurrent && "(今ここ)"}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
