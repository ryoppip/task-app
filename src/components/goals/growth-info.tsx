import { ProgressBar } from "@/components/ui/progress-bar";
import type { BodyType } from "@/lib/character/characters";
import type { Growth } from "@/lib/domain/growth";

interface GrowthInfoProps {
  growth: Growth;
  bodyType: BodyType;
  /** 進捗バーの読み上げに使う目標名 */
  goalName: string;
}

/** キャラクターの今の段階・達成日数・次の段階までの進み具合 */
export function GrowthInfo({ growth, bodyType, goalName }: GrowthInfoProps) {
  return (
    <div className="min-w-0 space-y-1.5">
      <p className="text-xs text-muted">
        第{growth.current.stage}段階・最終形は「{growth.final.labels[bodyType]}」
      </p>
      <p className="text-lg leading-tight font-bold">
        {growth.current.labels[bodyType]}
      </p>
      <p className="text-sm text-muted">
        習慣を達成した日{" "}
        <b className="text-foreground">{growth.achievedDays}</b> 日
      </p>
      <p className="text-sm">
        {growth.next ? (
          <>
            あと <b>{growth.daysToNext}日</b> で「
            {growth.next.labels[bodyType]}」
          </>
        ) : (
          `最終形の「${growth.final.labels[bodyType]}」に到達しました`
        )}
      </p>
      <ProgressBar
        value={growth.stageProgress}
        label={`目標「${goalName}」のキャラクターの、次の成長段階までの進捗`}
      />
    </div>
  );
}
