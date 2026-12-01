import type { BodyType } from "@/lib/character/characters";
import type { HabitLog } from "./types";

export type GrowthStage = 1 | 2 | 3 | 4 | 5;

/** 成長の期間の選択肢。期間が長いほど、最終形がたくましくなる */
export const GROWTH_PERIODS = [30, 60, 90, 180] as const;
export type GrowthPeriod = (typeof GROWTH_PERIODS)[number];
export const DEFAULT_GROWTH_PERIOD: GrowthPeriod = 90;

export function isGrowthPeriod(value: unknown): value is GrowthPeriod {
  return GROWTH_PERIODS.some((period) => period === value);
}

/** 期間ごとの最終段階 */
const FINAL_STAGE: Record<GrowthPeriod, GrowthStage> = {
  30: 2,
  60: 3,
  90: 4,
  180: 5,
};

export interface GrowthStageInfo {
  stage: GrowthStage;
  /** スタートの体型ごとの段階名 */
  labels: Record<BodyType, string>;
  /** この段階になる累計達成日数 */
  minDays: number;
  /** この段階の体型(0 = スタート、1 = ゴリマッチョ) */
  bodyProgress: number;
}

/** 全段階の名前と体型。期間に応じて、このうち最終段階までを使う */
const STAGE_DEFINITIONS: readonly Omit<GrowthStageInfo, "minDays">[] = [
  { stage: 1, labels: { slim: "ガリガリ", chubby: "ぽってり" }, bodyProgress: 0 },
  { stage: 2, labels: same("がっちり"), bodyProgress: 0.25 },
  { stage: 3, labels: same("細マッチョ"), bodyProgress: 0.5 },
  { stage: 4, labels: same("マッチョ"), bodyProgress: 0.75 },
  { stage: 5, labels: same("ゴリマッチョ"), bodyProgress: 1 },
];

function same(label: string): Record<BodyType, string> {
  return { slim: label, chubby: label };
}

/** 期間内の段階。スタートから最終段階までを、期間を等分した節目で進む */
export function getGrowthStages(period: GrowthPeriod): GrowthStageInfo[] {
  const stages = STAGE_DEFINITIONS.slice(0, FINAL_STAGE[period]);
  const steps = stages.length - 1;
  return stages.map((stage, index) => ({
    ...stage,
    minDays: Math.round((period * index) / steps),
  }));
}

/** 期間で到達する最終段階 */
export function getFinalStage(period: GrowthPeriod): GrowthStageInfo {
  const final = getGrowthStages(period).at(-1);
  if (!final) throw new Error("成長段階が定義されていません");
  return final;
}

export interface Growth {
  achievedDays: number;
  period: GrowthPeriod;
  current: GrowthStageInfo;
  /** 最終段階なら null */
  next: GrowthStageInfo | null;
  /** この期間で到達する最終段階 */
  final: GrowthStageInfo;
  daysToNext: number;
  /** 今の段階に入ってから次の段階までの進み具合(0〜1) */
  stageProgress: number;
  /** 体型の変化量(0 = スタート、1 = ゴリマッチョ)。達成日数に応じて連続的に変わる */
  bodyProgress: number;
}

/** 習慣を1つ以上達成した日の数。同じ日に複数達成しても1日と数える */
export function countAchievedDays(logs: Pick<HabitLog, "logDate">[]): number {
  return new Set(logs.map((log) => log.logDate)).size;
}

/** 累計達成日数での体型。期間の日数で最終段階の体型になり、それ以上は変わらない */
export function toBodyProgress(
  achievedDays: number,
  period: GrowthPeriod,
): number {
  const ratio = Math.min(1, Math.max(0, achievedDays / period));
  return ratio * getFinalStage(period).bodyProgress;
}

/** 成長段階の判定。基準を変えるときは、この関数と STAGE_DEFINITIONS・FINAL_STAGE だけを直す */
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
    final: getFinalStage(period),
    daysToNext: next ? next.minDays - achievedDays : 0,
    stageProgress: next
      ? (achievedDays - current.minDays) / (next.minDays - current.minDays)
      : 1,
    bodyProgress: toBodyProgress(achievedDays, period),
  };
}
