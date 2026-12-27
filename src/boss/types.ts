import { BasketKind, LevelConfig, LevelObjective, PlushieFamilyId, SpecialBasketConfig, SupplySpec } from '../types';

export type BossHazardKind =
  | 'freeze_basket'
  | 'sleep_basket'
  | 'hide_random'
  | 'conveyor_surge'
  | 'golden_blessing';

export interface BossPhaseConfig {
  phaseNumber: number;
  title: string;
  taunt: string;
  objectives: LevelObjective[];
  bonusMovesOnEnter: number;
  hazardOnEnter: BossHazardKind;
  hazardTargetBasket?: number;
  hazardIntensity?: number;
  extraSupply?: SupplySpec[];
}

export interface BossConfig {
  id: string;
  order: number;
  name: string;
  title: string;
  icon: string;
  mascotFamily: PlushieFamilyId;
  accentColor: string;
  description: string;
  difficulty: 'Cozy Boss' | 'Tricky Boss' | 'Grand Boss';
  families: PlushieFamilyId[];
  specialBaskets: SpecialBasketConfig[];
  initialBaskets: {
    index: number;
    items: { family: PlushieFamilyId; stage: 1 | 2 | 3 | 4; hidden?: boolean }[];
  }[];
  supplyOrder: SupplySpec[];
  maxMoves: number;
  rewardTokens: number;
  rewardDecorId?: string;
  phases: BossPhaseConfig[];
}

export interface BossRunState {
  boss: BossConfig;
  currentPhaseIdx: number;
  phasesCleared: number;
  hazardsTriggered: string[];
  defeated: boolean;
}

export interface BossProgressData {
  defeatedIds: string[];
  bestStars: Record<string, number>;
  attempts: Record<string, number>;
}
