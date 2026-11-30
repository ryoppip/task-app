import type { BodyType } from "@/lib/character/characters";
import type { HabitLog } from "./types";

export type GrowthStage = 1 | 2 | 3 | 4;

/** ゴリマッチョになるまでの日数の選択肢 */
export const GROWTH_PERIODS = [30, 60, 90, 180] as const;
export type GrowthPeriod = (typeof GROWTH_PERIODS)[number];
export const DEFAULT_GROWTH_PERIOD: GrowthPeriod = 90;

export function isGrowthPeriod(value: unknown): value is GrowthPeriod {
  return GROWTH_PERIODS.some((period) => period === value);
}

export interface GrowthStageInfo {
  stage: GrowthStage;
  /** スタートの体型ごとの段階名 */
  labels: Record<BodyType, string>;
  /** この段階になる累計達成日数 */
  minDays: number;
}

/** 各段階の名前と、期間のうちどこから始まるか(0〜1) */
const STAGE_DEFINITIONS: readonly (Omit<GrowthStageInfo, "minDays"> & {
  ratio: number;
})[] = [
  { stage: 1, labels: { slim: "ガリガリ", chubby: "ぽってり" }, ratio: 0 },
  { stage: 2, labels: { slim: "細マッチョ", chubby: "がっちり" }, ratio: 1 / 3 },
  { stage: 3, labels: { slim: "マッチョ", chubby: "マッチョ" }, ratio: 2 / 3 },
  {
    stage: 4,
    labels: { slim: "ゴリマッチョ", chubby: "ゴリマッチョ" },
    ratio: 1,
  },
];

/** 期間を3等分した節目で、4つの段階を作る */
export function getGrowthStages(period: GrowthPeriod): GrowthStageInfo[] {
  return STAGE_DEFINITIONS.map(({ ratio, ...stage }) => ({
    ...stage,
    minDays: Math.round(period * ratio),
  }));
}

export interface Growth {
  achievedDays: number;
  period: GrowthPeriod;
  current: GrowthStageInfo;
  /** 最終段階なら null */
  next: GrowthStageInfo | null;
  daysToNext: number;
  /** 今の段階に入ってから次の段階までの進み具合(0〜1) */
  stageProgress: number;
  /** 体型の変化量(0 = 初期、1 = 最終段階)。達成日数に応じて連続的に変わる */
  bodyProgress: number;
}

/** 習慣を1つ以上達成した日の数。同じ日に複数達成しても1日と数える */
export function countAchievedDays(logs: Pick<HabitLog, "logDate">[]): number {
  return new Set(logs.map((log) => log.logDate)).size;
}

export function toBodyProgress(
  achievedDays: number,
  period: GrowthPeriod,
): number {
  return Math.min(1, Math.max(0, achievedDays / period));
}

/** 成長段階の判定。基準を変えるときは、この関数と STAGE_DEFINITIONS だけを直す */
export function getGrowth(achievedDays: number, period: GrowthPeriod): Growth {
  const stages = getGrowthStages(period);
  const first = stages[0];
  if (!first) throw new Error("成長段階が定義されていません");

  const current =
    stages.findLast((stage) => achievedDays >= stage.minDays) ?? first;
  const next = stages.find((stage) => achievedDays < stage.minDays) ?? null;

  return {
    achievedDays,
    period,
    current,
    next,
    daysToNext: next ? next.minDays - achievedDays : 0,
    stageProgress: next
      ? (achievedDays - current.minDays) / (next.minDays - current.minDays)
      : 1,
    bodyProgress: toBodyProgress(achievedDays, period),
  };
}
