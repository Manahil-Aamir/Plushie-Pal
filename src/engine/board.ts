import { ABILITIES, getAbilityByFamily, isAbilityUnlockedAtLevel } from '../data/abilities';
import { buildSupplyQueue } from '../data/levels';
import { plushieKey } from '../data/plushies';
import {
  isBasketFrozen,
  processExtendedBasketEffects
} from '../baskets';
import {
  BasketData,
  BasketKind,
  LevelConfig,
  MoveSnapshot,
  PlushieFamilyId,
  PlushieItem,
  PlushieStage
} from '../types';
import {
  AbilityContext,
  BASE_BASKET_COUNT,
  BASKET_CAPACITY,
  MAX_BASKET_COUNT,
  MergeResolution,
  MoveResult,
  MoveSource,
  PuzzleState,
  SUPPLY_SLOT_COUNT
} from './types';

export function makePlushie(
  state: PuzzleState,
  family: PlushieFamilyId,
  stage: PlushieStage,
  isCapsule = false,
  hidden = false
): PlushieItem {
  return {
    uid: state.nextUid++,
    family,
    stage,
    isCapsule: isCapsule || undefined,
    hidden: hidden || undefined
  };
}

export function createPuzzleState(
  config: LevelConfig
): { state: PuzzleState; discoveredKeys: string[] } {
  const discoveredKeys: string[] = [];
  const state: PuzzleState = {
    levelNum: config.level,
    config,
    baskets: [],
    supplySlots: Array(SUPPLY_SLOT_COUNT).fill(null),
    supplyQueue: [],
    hugSlots: [null, null],
    floatSlots: [],
    movesUsed: 0,
    mergesDone: 0,
    objectiveProgress: config.objectives.map(() => 0),
    objectiveFamiliesUsed: config.objectives.map(() => []),
    abilityUsesLeft: { hug: 0, hop: 0, swap: 0, float: 0, reveal: 0 },
    nextUid: 1
  };

  const specialMap = new Map<
    number,
    {
      kind: BasketKind;
      mergesToUnlock: number;
      sleepTurns: number;
      iceLayers: number;
      conveyorDir: 1 | -1;
      goldenBonus: number;
    }
  >();
  for (const lb of config.lockedBaskets ?? []) {
    specialMap.set(lb.index, {
      kind: 'locked',
      mergesToUnlock: lb.mergesToUnlock,
      sleepTurns: 0,
      iceLayers: 0,
      conveyorDir: 1,
      goldenBonus: 0
    });
  }
  for (const sb of config.specialBaskets ?? []) {
    specialMap.set(sb.index, {
      kind: sb.kind,
      mergesToUnlock: sb.mergesToUnlock ?? 0,
      sleepTurns: sb.sleepTurns ?? (sb.kind === 'sleepy' ? 2 : 0),
      iceLayers: sb.iceLayers ?? (sb.kind === 'icy' ? 2 : 0),
      conveyorDir: sb.conveyorDir ?? 1,
      goldenBonus: sb.goldenBonus ?? (sb.kind === 'golden' ? 12 : 0)
    });
  }

  for (let i = 0; i < BASE_BASKET_COUNT; i++) {
    const sp = specialMap.get(i);
    const kind: BasketKind = sp?.kind ?? 'normal';
    const unlockNeed = kind === 'locked' ? sp?.mergesToUnlock ?? 2 : 0;
    const sleepTurns = kind === 'sleepy' ? sp?.sleepTurns ?? 2 : 0;
    const iceLayers = kind === 'icy' ? sp?.iceLayers ?? 2 : undefined;
    const conveyorDir = kind === 'conveyor' ? sp?.conveyorDir ?? 1 : undefined;
    const goldenBonus = kind === 'golden' ? sp?.goldenBonus ?? 12 : undefined;
    state.baskets.push({
      id: i,
      kind,
      slots: [],
      locked: kind === 'locked' && unlockNeed > 0,
      unlockMergesNeeded: unlockNeed,
      sleepTurnsLeft: sleepTurns,
      iceLayers,
      conveyorDir,
      goldenBonus
    });
  }

  for (const initB of config.initialBaskets ?? []) {
    const basket = state.baskets[initB.index];
    if (!basket || basket.locked) continue;
    for (const spec of initB.items) {
      if (basket.slots.length < BASKET_CAPACITY) {
        const item = makePlushie(state, spec.family, spec.stage, false, !!spec.hidden);
        basket.slots.push(item);
        if (!spec.hidden) {
          discoveredKeys.push(plushieKey(spec.family, spec.stage));
        }
      }
    }
  }

  state.supplyQueue = buildSupplyQueue(config, 0);
  for (let i = 0; i < SUPPLY_SLOT_COUNT; i++) {
    const item = refillSupplySlot(state, i);
    if (item && !item.isCapsule) {
      discoveredKeys.push(plushieKey(item.family, item.stage));
    }
  }

  return { state, discoveredKeys };
}

export function clonePuzzleState(state: PuzzleState): PuzzleState {
  return {
    levelNum: state.levelNum,
    config: state.config,
    baskets: state.baskets.map((b) => ({
      id: b.id,
      kind: b.kind,
      slots: b.slots.map((s) => ({ ...s })),
      locked: b.locked,
      unlockMergesNeeded: b.unlockMergesNeeded,
      sleepTurnsLeft: b.sleepTurnsLeft,
      iceLayers: b.iceLayers,
      conveyorDir: b.conveyorDir,
      goldenBonus: b.goldenBonus,
      isExtra: b.isExtra
    })),
    supplySlots: state.supplySlots.map((s) => (s ? { ...s } : null)),
    supplyQueue: state.supplyQueue.map((q) => ({ ...q })),
    hugSlots: state.hugSlots.map((h) => (h ? { ...h } : null)),
    floatSlots: state.floatSlots.map((f) => ({ basketIdx: f.basketIdx, item: { ...f.item } })),
    movesUsed: state.movesUsed,
    mergesDone: state.mergesDone,
    objectiveProgress: [...state.objectiveProgress],
    objectiveFamiliesUsed: state.objectiveFamiliesUsed.map((arr) => [...arr]),
    abilityUsesLeft: { ...state.abilityUsesLeft },
    nextUid: state.nextUid
  };
}

export function createSnapshot(state: PuzzleState, mergeCombo: number): MoveSnapshot {
  return {
    baskets: state.baskets.map((b) => ({
      id: b.id,
      kind: b.kind,
      slots: b.slots.map((s) => ({ ...s })),
      locked: b.locked,
      unlockMergesNeeded: b.unlockMergesNeeded,
      sleepTurnsLeft: b.sleepTurnsLeft,
      iceLayers: b.iceLayers,
      conveyorDir: b.conveyorDir,
      goldenBonus: b.goldenBonus,
      isExtra: b.isExtra
    })),
    supplySlots: state.supplySlots.map((s) => (s ? { ...s } : null)),
    supplyQueue: state.supplyQueue.map((q) => ({ ...q })),
    hugSlots: state.hugSlots.map((h) => (h ? { ...h } : null)),
    floatSlots: state.floatSlots.map((f) => ({ basketIdx: f.basketIdx, item: { ...f.item } })),
    movesUsed: state.movesUsed,
    mergesDone: state.mergesDone,
    mergeCombo,
    objectiveProgress: [...state.objectiveProgress],
    objectiveFamiliesUsed: state.objectiveFamiliesUsed.map((arr) => [...arr]),
    abilityUsesLeft: { ...state.abilityUsesLeft }
  };
}

export function restoreSnapshot(state: PuzzleState, snap: MoveSnapshot): void {
  state.baskets = snap.baskets.map((b) => ({
    id: b.id,
    kind: b.kind,
    slots: b.slots.map((s) => ({ ...s })),
    locked: b.locked,
    unlockMergesNeeded: b.unlockMergesNeeded,
    sleepTurnsLeft: b.sleepTurnsLeft,
    iceLayers: b.iceLayers,
    conveyorDir: b.conveyorDir,
    goldenBonus: b.goldenBonus,
    isExtra: b.isExtra
  }));
  state.supplySlots = snap.supplySlots.map((s) => (s ? { ...s } : null));
  state.supplyQueue = snap.supplyQueue.map((q) => ({ ...q }));
  state.hugSlots = snap.hugSlots.map((h) => (h ? { ...h } : null));
  state.floatSlots = snap.floatSlots.map((f) => ({ basketIdx: f.basketIdx, item: { ...f.item } }));
  state.movesUsed = snap.movesUsed;
  state.mergesDone = snap.mergesDone;
  state.objectiveProgress = [...snap.objectiveProgress];
  state.objectiveFamiliesUsed = snap.objectiveFamiliesUsed.map((arr) => [...arr]);
  state.abilityUsesLeft = { ...snap.abilityUsesLeft };
}

export function refillSupplySlot(state: PuzzleState, slotIdx: number): PlushieItem | null {
  if (state.supplyQueue.length === 0) {
    state.supplyQueue.push(...buildSupplyQueue(state.config, state.movesUsed + 1));
  }
  const next = state.supplyQueue.shift();
  if (next) {
    const item = makePlushie(state, next.family, next.stage, !!next.isCapsule);
    state.supplySlots[slotIdx] = item;
    return item;
  }
  state.supplySlots[slotIdx] = null;
  return null;
}

export function canBasketMerge(basket: BasketData): boolean {
  if (basket.slots.length !== BASKET_CAPACITY) return false;
  const [a, b, c] = basket.slots;
  if (a.hidden || b.hidden || c.hidden) return false;
  return (
    a.family === b.family &&
    b.family === c.family &&
    a.stage === b.stage &&
    b.stage === c.stage &&
    a.stage < 4
  );
}

export function isLevelWon(state: PuzzleState): boolean {
  return state.config.objectives.every((obj, i) => state.objectiveProgress[i] >= obj.target);
}

export function isLevelLost(state: PuzzleState): 'out_of_moves' | 'baskets_full' | null {
  if (isLevelWon(state)) return null;
  if (state.config.maxMoves !== undefined && state.movesUsed >= state.config.maxMoves) {
    return 'out_of_moves';
  }
  const openBaskets = state.baskets.filter((b) => !b.locked && !isBasketFrozen(b));
  const hasFreeSpace = openBaskets.some((b) => b.slots.length < BASKET_CAPACITY);
  if (!hasFreeSpace) return 'baskets_full';
  return null;
}

export function getRemainingMoves(state: PuzzleState): number {
  return Math.max(0, state.config.maxMoves - state.movesUsed);
}

export function calculateStars(state: PuzzleState, maxComboThisLevel: number): number {
  if (state.config.maxMoves !== undefined) {
    const left = state.config.maxMoves - state.movesUsed;
    if (left >= Math.ceil(state.config.maxMoves * 0.25)) return 3;
    if (left >= 2) return 2;
    return 1;
  }
  if (maxComboThisLevel >= 2 || state.movesUsed <= state.mergesDone * 4 + 4) return 3;
  if (state.movesUsed <= state.mergesDone * 6 + 8) return 2;
  return 1;
}

export function openCapsule(state: PuzzleState, slotIdx: number): PlushieItem | null {
  const item = state.supplySlots[slotIdx];
  if (!item || !item.isCapsule) return null;
  item.isCapsule = false;
  return item;
}

export function revealHiddenInBasket(state: PuzzleState, basketIdx: number): PlushieItem | null {
  const basket = state.baskets[basketIdx];
  if (!basket || basket.locked || isBasketFrozen(basket)) return null;
  const hiddenItem = basket.slots.find((s) => s.hidden);
  if (!hiddenItem) return null;
  hiddenItem.hidden = false;
  return hiddenItem;
}

export function executePlacement(
  state: PuzzleState,
  source: MoveSource,
  targetBasketIdx: number
): MoveResult {
  const fail = (reason: string): MoveResult => ({
    ok: false,
    reason,
    refilledSlot: -1,
    poppedCapsule: false,
    discoveredKeys: [],
    pendingMergeBasketIdx: null
  });

  const targetBasket = state.baskets[targetBasketIdx];
  if (!targetBasket || targetBasket.locked || isBasketFrozen(targetBasket) || targetBasket.slots.length >= BASKET_CAPACITY) {
    return fail('Target basket unavailable');
  }

  let movedItem: PlushieItem;
  let refilledSlot = -1;
  let poppedCapsule = false;
  const discoveredKeys: string[] = [];

  if (source.type === 'supply') {
    const item = state.supplySlots[source.index];
    if (!item) return fail('Empty supply slot');
    movedItem = item;
    if (movedItem.isCapsule) {
      movedItem.isCapsule = false;
      poppedCapsule = true;
      discoveredKeys.push(plushieKey(movedItem.family, movedItem.stage));
    }
    state.supplySlots[source.index] = null;
    const refilled = refillSupplySlot(state, source.index);
    if (refilled && !refilled.isCapsule) {
      discoveredKeys.push(plushieKey(refilled.family, refilled.stage));
    }
    refilledSlot = source.index;
  } else if (source.type === 'hug') {
    const item = state.hugSlots[source.index];
    if (!item) return fail('Empty hug slot');
    movedItem = item;
    state.hugSlots[source.index] = null;
  } else if (source.type === 'float') {
    const entry = state.floatSlots[source.index];
    if (!entry) return fail('Empty float slot');
    state.floatSlots.splice(source.index, 1);
    movedItem = entry.item;
  } else {
    if (source.index === targetBasketIdx) return fail('Same basket');
    const fromBasket = state.baskets[source.index];
    if (!fromBasket || fromBasket.locked || isBasketFrozen(fromBasket) || fromBasket.slots.length === 0) {
      return fail('Source basket unavailable');
    }
    if (fromBasket.kind === 'sleepy' && fromBasket.sleepTurnsLeft > 0) {
      return fail('Source basket is sleepy');
    }
    const idx = source.slotIndex ?? fromBasket.slots.length - 1;
    const candidate = fromBasket.slots[idx];
    if (!candidate || candidate.hidden) return fail('Source slot unavailable');
    movedItem = fromBasket.slots.splice(idx, 1)[0];
  }

  targetBasket.slots.push(movedItem);
  state.movesUsed++;

  return {
    ok: true,
    movedItem,
    refilledSlot,
    poppedCapsule,
    discoveredKeys,
    pendingMergeBasketIdx: canBasketMerge(targetBasket) ? targetBasketIdx : null
  };
}

export function resolveMerge(
  state: PuzzleState,
  basketIdx: number,
  abilityCtx: AbilityContext
): MergeResolution | null {
  const basket = state.baskets[basketIdx];
  if (!basket || !canBasketMerge(basket)) return null;

  const family = basket.slots[0].family;
  const nextStage = (basket.slots[0].stage + 1) as PlushieStage;
  const upgradedItem = makePlushie(state, family, nextStage);
  basket.slots = [upgradedItem];
  state.mergesDone++;

  const discoveredKeys: string[] = [plushieKey(family, nextStage)];

  // Update objective progress
  state.config.objectives.forEach((obj, idx) => {
    if (obj.stage !== nextStage) return;
    if (obj.family === 'any') {
      if (obj.distinctFamilies) {
        if (!state.objectiveFamiliesUsed[idx].includes(family)) {
          state.objectiveFamiliesUsed[idx].push(family);
        }
        if (!obj.excludeOtherObjectiveFamilies) {
          state.objectiveProgress[idx] = Math.min(obj.target, state.objectiveFamiliesUsed[idx].length);
        }
      } else {
        state.objectiveProgress[idx] = Math.min(obj.target, state.objectiveProgress[idx] + 1);
      }
    } else if (obj.family === family) {
      state.objectiveProgress[idx] = Math.min(obj.target, state.objectiveProgress[idx] + 1);
    }
  });

  // Re-evaluate cross-family exclusion objectives (e.g. Level 50)
  state.config.objectives.forEach((obj, idx) => {
    if (!obj.excludeOtherObjectiveFamilies) return;
    const otherUsed = new Set<PlushieFamilyId>();
    state.config.objectives.forEach((other, oIdx) => {
      if (oIdx === idx) return;
      if (other.family !== 'any') {
        otherUsed.add(other.family);
      } else if (state.objectiveFamiliesUsed[oIdx].length > 0) {
        otherUsed.add(state.objectiveFamiliesUsed[oIdx][0]);
      }
    });
    const validCount = state.objectiveFamiliesUsed[idx].filter((f) => !otherUsed.has(f)).length;
    state.objectiveProgress[idx] = Math.min(obj.target, validCount);
  });

  // Process Special Baskets on merge: Locked, Sleepy, Bouncy
  let unlockedAny = false;
  let wokeAny = false;
  const bouncedBaskets: number[] = [];
  state.baskets.forEach((b, bIdx) => {
    if (b.locked && state.mergesDone >= b.unlockMergesNeeded) {
      b.locked = false;
      unlockedAny = true;
    }
    if (b.kind === 'sleepy' && b.sleepTurnsLeft > 0) {
      b.sleepTurnsLeft = Math.max(0, b.sleepTurnsLeft - 1);
      if (b.sleepTurnsLeft === 0) wokeAny = true;
    }
    if (b.kind === 'bouncy' && bIdx !== basketIdx && b.slots.length >= 2) {
      const first = b.slots.shift()!;
      b.slots.push(first);
      bouncedBaskets.push(bIdx);
    }
  });

  // Process Extended Special Baskets: Icy, Conveyor, Golden
  const extEffects = processExtendedBasketEffects(state.baskets, basketIdx);

  // Reveal 1 hidden plushie in Mystery Baskets on merge
  let revealedItem: PlushieItem | null = null;
  for (const b of state.baskets) {
    if (isBasketFrozen(b)) continue;
    const hidden = b.slots.find((s) => s.hidden);
    if (hidden) {
      hidden.hidden = false;
      revealedItem = hidden;
      discoveredKeys.push(plushieKey(hidden.family, hidden.stage));
      break;
    }
  }

  // Check milestone unlock
  let milestoneTriggered: { abilityId: typeof state.config.abilityMilestone extends infer M ? M extends { abilityId: infer A } ? A : never : never; isUpgrade: boolean } | null = null;
  const milestone = state.config.abilityMilestone;
  if (milestone && ABILITIES[milestone.abilityId].family === family) {
    milestoneTriggered = { abilityId: milestone.abilityId, isUpgrade: milestone.isUpgrade };
  }

  // Grant +1 ability charge if unlocked (including newly triggered milestone)
  const famAb = getAbilityByFamily(family);
  const abUnlocked =
    isAbilityUnlockedAtLevel(
      famAb.id,
      abilityCtx.highestUnlockedLevel,
      state.levelNum,
      abilityCtx.unlockedAbilities
    ) || (milestoneTriggered !== null && milestoneTriggered.abilityId === famAb.id);

  let grantedAbility: MergeResolution['grantedAbility'] = null;
  if (abUnlocked) {
    state.abilityUsesLeft[famAb.id] += 1;
    grantedAbility = famAb.id;
  }

  return {
    basketIdx,
    family,
    nextStage,
    upgradedItem,
    unlockedAny,
    wokeAny,
    bouncedBaskets,
    thawedBaskets: extEffects.thawedBaskets,
    conveyorShifts: extEffects.conveyorShifts,
    goldenBonusTokens: extEffects.goldenBonusTokens,
    goldenComboBoost: extEffects.goldenComboBoost,
    revealedItem,
    grantedAbility,
    milestoneTriggered,
    discoveredKeys
  };
}

export function shuffleSupply(state: PuzzleState, rng: () => number = Math.random): string[] {
  const discoveredKeys: string[] = [];
  for (let i = 0; i < SUPPLY_SLOT_COUNT; i++) {
    const it = state.supplySlots[i];
    if (it) {
      state.supplyQueue.push({ family: it.family, stage: it.stage, isCapsule: it.isCapsule });
      state.supplySlots[i] = null;
    }
  }
  for (let i = state.supplyQueue.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = state.supplyQueue[i];
    state.supplyQueue[i] = state.supplyQueue[j];
    state.supplyQueue[j] = tmp;
  }
  for (let i = 0; i < SUPPLY_SLOT_COUNT; i++) {
    const item = refillSupplySlot(state, i);
    if (item && !item.isCapsule) {
      discoveredKeys.push(plushieKey(item.family, item.stage));
    }
  }
  return discoveredKeys;
}

export function addExtraBasket(state: PuzzleState): boolean {
  if (state.baskets.length >= MAX_BASKET_COUNT) return false;
  state.baskets.push({
    id: state.baskets.length,
    kind: 'normal',
    slots: [],
    locked: false,
    unlockMergesNeeded: 0,
    sleepTurnsLeft: 0,
    isExtra: true
  });
  return true;
}
