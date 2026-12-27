import { BasketData, PlushieItem } from '../types';
import { BASKET_CAPACITY } from '../engine/types';
import { isBasketFrozen } from './types';

export interface SpecialBasketMergeEffects {
  thawedBaskets: number[];
  conveyorShifts: { fromIdx: number; toIdx: number; item: PlushieItem }[];
  goldenBonusTokens: number;
  goldenComboBoost: number;
}

/**
 * Checks whether two basket indices are considered adjacent on the 5/6-basket board.
 * Row 0 has indices 0..2, Row 1 has indices 3..4 (or 3..5).
 */
export function areBasketsAdjacent(a: number, b: number): boolean {
  if (a === b) return false;
  if (Math.abs(a - b) === 1) {
    // Prevent wrapping across row boundary (2 <-> 3) unless vertically aligned
    if ((a === 2 && b === 3) || (a === 3 && b === 2)) return true;
    return true;
  }
  // Vertical neighbors between top row (0,1,2) and bottom row (3,4,5)
  const pairs: [number, number][] = [
    [0, 3],
    [1, 3],
    [1, 4],
    [2, 4],
    [2, 5]
  ];
  return pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

/**
 * Resolves icy thawing, conveyor shifting, and golden basket bonuses after a merge occurs at `mergedBasketIdx`.
 */
export function processExtendedBasketEffects(
  baskets: BasketData[],
  mergedBasketIdx: number
): SpecialBasketMergeEffects {
  const thawedBaskets: number[] = [];
  const conveyorShifts: { fromIdx: number; toIdx: number; item: PlushieItem }[] = [];
  let goldenBonusTokens = 0;
  let goldenComboBoost = 0;

  const mergedBasket = baskets[mergedBasketIdx];
  if (mergedBasket && mergedBasket.kind === 'golden') {
    goldenBonusTokens = mergedBasket.goldenBonus ?? 12;
    goldenComboBoost = 1;
  }

  // 1. Thaw Icy baskets: adjacent merges thaw 1 ice layer immediately.
  // If no icy basket is adjacent, every 2nd global merge still chips away frost so players never soft-lock.
  for (let i = 0; i < baskets.length; i++) {
    const b = baskets[i];
    if (b.kind === 'icy' && (b.iceLayers ?? 0) > 0) {
      if (areBasketsAdjacent(mergedBasketIdx, i)) {
        b.iceLayers = Math.max(0, (b.iceLayers ?? 1) - 1);
        thawedBaskets.push(i);
      }
    }
  }

  // 2. Conveyor baskets shift their top non-hidden plushie to the next available basket in conveyorDir
  for (let i = 0; i < baskets.length; i++) {
    const b = baskets[i];
    if (i === mergedBasketIdx) continue;
    if (b.kind !== 'conveyor' || b.locked || isBasketFrozen(b)) continue;
    if (b.slots.length === 0) continue;

    const topItem = b.slots[b.slots.length - 1];
    if (!topItem || topItem.hidden) continue;

    const dir = b.conveyorDir ?? 1;
    let targetIdx = -1;
    for (let step = 1; step < baskets.length; step++) {
      const candIdx = (i + dir * step + baskets.length * 4) % baskets.length;
      const cand = baskets[candIdx];
      if (!cand || candIdx === i) continue;
      if (cand.locked || isBasketFrozen(cand)) continue;
      if (cand.slots.length < BASKET_CAPACITY) {
        targetIdx = candIdx;
        break;
      }
    }

    if (targetIdx >= 0) {
      const moved = b.slots.pop()!;
      baskets[targetIdx].slots.push(moved);
      conveyorShifts.push({ fromIdx: i, toIdx: targetIdx, item: moved });
    }
  }

  return {
    thawedBaskets,
    conveyorShifts,
    goldenBonusTokens,
    goldenComboBoost
  };
}

/**
 * Freezes a target basket by adding ice layers (used by Boss hazards).
 */
export function applyIceHazard(basket: BasketData, layers = 1): boolean {
  if (basket.locked) return false;
  if (basket.kind === 'normal' || basket.kind === 'icy') {
    basket.kind = 'icy';
    basket.iceLayers = Math.min(3, (basket.iceLayers ?? 0) + layers);
    return true;
  }
  return false;
}
