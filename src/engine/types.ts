import {
  AbilityId,
  BasketData,
  LevelConfig,
  PlushieFamilyId,
  PlushieItem,
  PlushieStage,
  SupplySpec
} from '../types';

export const SUPPLY_SLOT_COUNT = 4;
export const BASKET_CAPACITY = 3;
export const BASE_BASKET_COUNT = 5;
export const MAX_BASKET_COUNT = 6;

export interface AbilityContext {
  highestUnlockedLevel: number;
  unlockedAbilities: AbilityId[];
  upgradedAbilities: AbilityId[];
}

export interface MoveSource {
  type: 'supply' | 'basket' | 'hug' | 'float';
  index: number;
  slotIndex?: number;
}

export interface PuzzleState {
  levelNum: number;
  config: LevelConfig;
  baskets: BasketData[];
  supplySlots: (PlushieItem | null)[];
  supplyQueue: SupplySpec[];
  hugSlots: (PlushieItem | null)[];
  floatSlots: { basketIdx: number; item: PlushieItem }[];
  movesUsed: number;
  mergesDone: number;
  objectiveProgress: number[];
  objectiveFamiliesUsed: PlushieFamilyId[][];
  abilityUsesLeft: Record<AbilityId, number>;
  nextUid: number;
}

export interface MoveResult {
  ok: boolean;
  reason?: string;
  movedItem?: PlushieItem;
  refilledSlot: number;
  poppedCapsule: boolean;
  discoveredKeys: string[];
  pendingMergeBasketIdx: number | null;
}

export interface MergeResolution {
  basketIdx: number;
  family: PlushieFamilyId;
  nextStage: PlushieStage;
  upgradedItem: PlushieItem;
  unlockedAny: boolean;
  wokeAny: boolean;
  bouncedBaskets: number[];
  thawedBaskets: number[];
  conveyorShifts: { fromIdx: number; toIdx: number; item: PlushieItem }[];
  goldenBonusTokens: number;
  goldenComboBoost: number;
  revealedItem: PlushieItem | null;
  grantedAbility: AbilityId | null;
  milestoneTriggered: { abilityId: AbilityId; isUpgrade: boolean } | null;
  discoveredKeys: string[];
}

export interface AbilityResult {
  ok: boolean;
  reason?: string;
  movedItem?: PlushieItem;
  revealedCount?: number;
  upgradedSupplyItem?: PlushieItem | null;
  discoveredKeys: string[];
  pendingMergeBasketIndices: number[];
}

export type EngineAction =
  | { type: 'place'; source: MoveSource; targetBasketIdx: number }
  | { type: 'openCapsule'; supplyIdx: number }
  | { type: 'revealBasketHidden'; basketIdx: number }
  | { type: 'abilityHug'; basketIdx: number }
  | { type: 'abilityFloat'; basketIdx: number }
  | { type: 'abilityHop'; fromBasketIdx: number; slotIndex: number; toBasketIdx: number }
  | { type: 'abilitySwap'; basketA: number; basketB: number }
  | { type: 'abilitySuperSwap'; basketIdx: number; supplyIdx: number }
  | { type: 'abilityReveal' };
