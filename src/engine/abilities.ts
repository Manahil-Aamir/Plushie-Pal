import { isAbilityUnlockedAtLevel, isAbilityUpgradedAtLevel } from '../data/abilities';
import { plushieKey } from '../data/plushies';
import { isBasketFrozen } from '../baskets';
import {
  canBasketMerge,
  executePlacement,
  openCapsule,
  resolveMerge,
  revealHiddenInBasket
} from './board';
import {
  AbilityContext,
  AbilityResult,
  BASKET_CAPACITY,
  EngineAction,
  MergeResolution,
  PuzzleState
} from './types';

function emptyFail(reason: string): AbilityResult {
  return { ok: false, reason, discoveredKeys: [], pendingMergeBasketIndices: [] };
}

export function getMaxHugSlots(state: PuzzleState, ctx: AbilityContext): number {
  return isAbilityUpgradedAtLevel('hug', ctx.highestUnlockedLevel, state.levelNum, ctx.upgradedAbilities)
    ? 2
    : 1;
}

export function getMaxFloatSlots(state: PuzzleState, ctx: AbilityContext): number {
  return isAbilityUpgradedAtLevel('float', ctx.highestUnlockedLevel, state.levelNum, ctx.upgradedAbilities)
    ? 2
    : 1;
}

export function executeHug(
  state: PuzzleState,
  basketIdx: number,
  ctx: AbilityContext
): AbilityResult {
  if (state.abilityUsesLeft.hug <= 0) return emptyFail('No Hug charges');
  const basket = state.baskets[basketIdx];
  if (!basket || basket.locked || isBasketFrozen(basket) || basket.slots.length === 0) {
    return emptyFail('Pick a basket with a plushie to Hug!');
  }
  const maxHugs = getMaxHugSlots(state, ctx);
  const freeHugIdx = state.hugSlots.slice(0, maxHugs).findIndex((s) => s === null);
  if (freeHugIdx < 0) {
    return emptyFail('Hug spots are full! Place a hugged plushie first.');
  }
  const item = basket.slots.pop()!;
  const discoveredKeys: string[] = [];
  if (item.hidden) {
    item.hidden = false;
    discoveredKeys.push(plushieKey(item.family, item.stage));
  }
  state.hugSlots[freeHugIdx] = item;
  state.abilityUsesLeft.hug--;
  return { ok: true, movedItem: item, discoveredKeys, pendingMergeBasketIndices: [] };
}

export function executeFloat(
  state: PuzzleState,
  basketIdx: number,
  ctx: AbilityContext
): AbilityResult {
  if (state.abilityUsesLeft.float <= 0) return emptyFail('No Float charges');
  const basket = state.baskets[basketIdx];
  if (!basket || basket.locked || isBasketFrozen(basket) || basket.slots.length === 0) {
    return emptyFail('Pick a basket with a plushie to Float!');
  }
  const maxFloats = getMaxFloatSlots(state, ctx);
  if (state.floatSlots.length >= maxFloats) {
    return emptyFail('Max floating bubbles reached! Tap a bubble to place it.');
  }
  if (state.floatSlots.some((f) => f.basketIdx === basketIdx)) {
    return emptyFail('A plushie is already floating over this basket!');
  }
  const item = basket.slots.pop()!;
  const discoveredKeys: string[] = [];
  if (item.hidden) {
    item.hidden = false;
    discoveredKeys.push(plushieKey(item.family, item.stage));
  }
  state.floatSlots.push({ basketIdx, item });
  state.abilityUsesLeft.float--;
  return { ok: true, movedItem: item, discoveredKeys, pendingMergeBasketIndices: [] };
}

export function executeHop(
  state: PuzzleState,
  fromBasketIdx: number,
  slotIndex: number,
  toBasketIdx: number,
  ctx: AbilityContext
): AbilityResult {
  if (state.abilityUsesLeft.hop <= 0) return emptyFail('No Hop charges');
  if (fromBasketIdx === toBasketIdx) return emptyFail('Same basket');
  const fromBasket = state.baskets[fromBasketIdx];
  const toBasket = state.baskets[toBasketIdx];
  if (!fromBasket || fromBasket.locked || isBasketFrozen(fromBasket) || fromBasket.slots.length === 0) {
    return emptyFail('Source basket unavailable');
  }
  if (!toBasket || toBasket.locked || isBasketFrozen(toBasket) || toBasket.slots.length >= BASKET_CAPACITY) {
    return emptyFail('Destination basket needs an open space!');
  }
  const clampedSlot = Math.max(0, Math.min(slotIndex, fromBasket.slots.length - 1));
  const [moved] = fromBasket.slots.splice(clampedSlot, 1);
  if (!moved) return emptyFail('No plushie at slot');

  const discoveredKeys: string[] = [];
  if (moved.hidden) {
    moved.hidden = false;
    discoveredKeys.push(plushieKey(moved.family, moved.stage));
  }
  toBasket.slots.push(moved);

  const superHop = isAbilityUpgradedAtLevel('hop', ctx.highestUnlockedLevel, state.levelNum, ctx.upgradedAbilities);
  if (superHop) {
    if (fromBasket.sleepTurnsLeft > 0) fromBasket.sleepTurnsLeft = 0;
    if (toBasket.sleepTurnsLeft > 0) toBasket.sleepTurnsLeft = 0;
  }
  state.abilityUsesLeft.hop--;

  const pendingMergeBasketIndices = canBasketMerge(toBasket) ? [toBasketIdx] : [];
  return { ok: true, movedItem: moved, discoveredKeys, pendingMergeBasketIndices };
}

export function executeSwapBaskets(
  state: PuzzleState,
  basketAIdx: number,
  basketBIdx: number
): AbilityResult {
  if (state.abilityUsesLeft.swap <= 0) return emptyFail('No Swap charges');
  if (basketAIdx === basketBIdx) return emptyFail('Same basket');
  const bA = state.baskets[basketAIdx];
  const bB = state.baskets[basketBIdx];
  if (
    !bA || bA.locked || isBasketFrozen(bA) || bA.slots.length === 0 ||
    !bB || bB.locked || isBasketFrozen(bB) || bB.slots.length === 0
  ) {
    return emptyFail('Tap a basket with a plushie to Swap!');
  }
  const itemA = bA.slots.pop()!;
  const itemB = bB.slots.pop()!;
  bA.slots.push(itemB);
  bB.slots.push(itemA);
  state.abilityUsesLeft.swap--;

  const pendingMergeBasketIndices: number[] = [];
  if (canBasketMerge(bA)) pendingMergeBasketIndices.push(basketAIdx);
  if (canBasketMerge(bB)) pendingMergeBasketIndices.push(basketBIdx);
  return { ok: true, discoveredKeys: [], pendingMergeBasketIndices };
}

export function executeSuperSwapWithSupply(
  state: PuzzleState,
  basketIdx: number,
  supplyIdx: number,
  ctx: AbilityContext
): AbilityResult {
  if (state.abilityUsesLeft.swap <= 0) return emptyFail('No Swap charges');
  if (!isAbilityUpgradedAtLevel('swap', ctx.highestUnlockedLevel, state.levelNum, ctx.upgradedAbilities)) {
    return emptyFail('Super Swap not unlocked');
  }
  const basket = state.baskets[basketIdx];
  const supplyItem = state.supplySlots[supplyIdx];
  if (!basket || basket.locked || isBasketFrozen(basket) || basket.slots.length === 0 || !supplyItem) {
    return emptyFail('Invalid Super Swap targets');
  }
  const bItem = basket.slots.pop()!;
  const sItem = { ...supplyItem, isCapsule: false };
  basket.slots.push(sItem);
  state.supplySlots[supplyIdx] = bItem;
  state.abilityUsesLeft.swap--;

  const pendingMergeBasketIndices = canBasketMerge(basket) ? [basketIdx] : [];
  return {
    ok: true,
    movedItem: sItem,
    discoveredKeys: [plushieKey(sItem.family, sItem.stage)],
    pendingMergeBasketIndices
  };
}

export function executeReveal(state: PuzzleState, ctx: AbilityContext): AbilityResult {
  if (state.abilityUsesLeft.reveal <= 0) return emptyFail('No Reveal charges');
  const upgraded = isAbilityUpgradedAtLevel('reveal', ctx.highestUnlockedLevel, state.levelNum, ctx.upgradedAbilities);
  state.abilityUsesLeft.reveal--;

  let revealedCount = 0;
  const discoveredKeys: string[] = [];

  for (const b of state.baskets) {
    for (const item of b.slots) {
      if (item.hidden) {
        item.hidden = false;
        revealedCount++;
        discoveredKeys.push(plushieKey(item.family, item.stage));
      }
    }
  }

  for (const item of state.supplySlots) {
    if (item?.isCapsule) {
      item.isCapsule = false;
      revealedCount++;
      discoveredKeys.push(plushieKey(item.family, item.stage));
    }
  }

  let upgradedSupplyItem: PuzzleState['supplySlots'][number] = null;
  if (upgraded) {
    const miniSlot = state.supplySlots.find((s) => s && !s.isCapsule && s.stage === 1);
    if (miniSlot) {
      miniSlot.stage = 2;
      discoveredKeys.push(plushieKey(miniSlot.family, 2));
      upgradedSupplyItem = miniSlot;
    }
  }

  return {
    ok: true,
    revealedCount,
    upgradedSupplyItem,
    discoveredKeys,
    pendingMergeBasketIndices: []
  };
}

export function isAbilityAvailable(
  state: PuzzleState,
  abilityId: keyof PuzzleState['abilityUsesLeft'],
  ctx: AbilityContext
): boolean {
  return (
    state.abilityUsesLeft[abilityId] > 0 &&
    isAbilityUnlockedAtLevel(abilityId, ctx.highestUnlockedLevel, state.levelNum, ctx.unlockedAbilities)
  );
}

/**
 * Headless single-step executor used by the solver and automated tests.
 * Applies the action and immediately resolves any triggered merges.
 */
export function applyEngineAction(
  state: PuzzleState,
  action: EngineAction,
  ctx: AbilityContext
): { ok: boolean; merges: MergeResolution[] } {
  const merges: MergeResolution[] = [];

  const runMerges = (indices: number[]) => {
    for (const bIdx of indices) {
      const res = resolveMerge(state, bIdx, ctx);
      if (res) merges.push(res);
    }
  };

  switch (action.type) {
    case 'place': {
      const res = executePlacement(state, action.source, action.targetBasketIdx);
      if (!res.ok) return { ok: false, merges };
      if (res.pendingMergeBasketIdx !== null) {
        runMerges([res.pendingMergeBasketIdx]);
      }
      return { ok: true, merges };
    }
    case 'openCapsule': {
      const item = openCapsule(state, action.supplyIdx);
      return { ok: item !== null, merges };
    }
    case 'revealBasketHidden': {
      const item = revealHiddenInBasket(state, action.basketIdx);
      return { ok: item !== null, merges };
    }
    case 'abilityHug': {
      const res = executeHug(state, action.basketIdx, ctx);
      return { ok: res.ok, merges };
    }
    case 'abilityFloat': {
      const res = executeFloat(state, action.basketIdx, ctx);
      return { ok: res.ok, merges };
    }
    case 'abilityHop': {
      const res = executeHop(state, action.fromBasketIdx, action.slotIndex, action.toBasketIdx, ctx);
      if (!res.ok) return { ok: false, merges };
      runMerges(res.pendingMergeBasketIndices);
      return { ok: true, merges };
    }
    case 'abilitySwap': {
      const res = executeSwapBaskets(state, action.basketA, action.basketB);
      if (!res.ok) return { ok: false, merges };
      runMerges(res.pendingMergeBasketIndices);
      return { ok: true, merges };
    }
    case 'abilitySuperSwap': {
      const res = executeSuperSwapWithSupply(state, action.basketIdx, action.supplyIdx, ctx);
      if (!res.ok) return { ok: false, merges };
      runMerges(res.pendingMergeBasketIndices);
      return { ok: true, merges };
    }
    case 'abilityReveal': {
      const res = executeReveal(state, ctx);
      return { ok: res.ok, merges };
    }
  }
}
