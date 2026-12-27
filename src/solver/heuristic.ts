import { isAbilityUpgradedAtLevel } from '../data/abilities';
import { isBasketFrozen } from '../baskets';
import {
  AbilityContext,
  BASKET_CAPACITY,
  EngineAction,
  PuzzleState,
  getMaxFloatSlots,
  getMaxHugSlots,
  isAbilityAvailable,
  isLevelLost,
  isLevelWon
} from '../engine';
import { PlushieFamilyId, PlushieStage } from '../types';

function famCode(f: PlushieFamilyId): string {
  return f.slice(0, 2);
}

export function hashPuzzleState(state: PuzzleState): string {
  const floatedBaskets = new Set<number>();
  for (const f of state.floatSlots) floatedBaskets.add(f.basketIdx);

  const normalSigs: string[] = [];
  const fixedSigs: string[] = [];

  for (let i = 0; i < state.baskets.length; i++) {
    const b = state.baskets[i];
    let slotStr = '';
    for (let j = 0; j < b.slots.length; j++) {
      const s = b.slots[j];
      slotStr += famCode(s.family) + s.stage + (s.hidden ? '?' : '');
    }
    if (b.kind === 'normal' && !b.locked && !floatedBaskets.has(i)) {
      normalSigs.push(slotStr);
    } else {
      const prefix = b.locked
        ? `L${b.unlockMergesNeeded}`
        : isBasketFrozen(b)
        ? `I${b.iceLayers ?? 1}`
        : b.sleepTurnsLeft > 0
        ? `S${b.sleepTurnsLeft}`
        : b.kind === 'conveyor'
        ? `C${b.conveyorDir ?? 1}`
        : b.kind[0];
      fixedSigs.push(`${i}:${prefix}:${slotStr}`);
    }
  }
  normalSigs.sort();

  const sup: string[] = [];
  for (let i = 0; i < state.supplySlots.length; i++) {
    const s = state.supplySlots[i];
    if (s) sup.push(famCode(s.family) + s.stage + (s.isCapsule ? 'c' : ''));
  }
  sup.sort();

  const hugs: string[] = [];
  for (let i = 0; i < state.hugSlots.length; i++) {
    const h = state.hugSlots[i];
    if (h) hugs.push(famCode(h.family) + h.stage);
  }
  hugs.sort();

  let flStr = '';
  for (let i = 0; i < state.floatSlots.length; i++) {
    const f = state.floatSlots[i];
    flStr += `${f.basketIdx}:${famCode(f.item.family)}${f.item.stage}`;
  }

  const ab = state.abilityUsesLeft;
  const objFam = state.objectiveFamiliesUsed
    .map((arr) => arr.map((f) => famCode(f)).sort().join(''))
    .join('/');

  return `${normalSigs.join('|')};${fixedSigs.join('|')}#${sup.join('')}:q${state.supplyQueue.length}#h${hugs.join('')}#f${flStr}#o${state.objectiveProgress.join(',')}:${objFam}#a${ab.hug}${ab.hop}${ab.swap}${ab.float}${ab.reveal}`;
}

export function evaluateState(state: PuzzleState): number {
  if (isLevelWon(state)) {
    return 10_000_000 - state.movesUsed * 1000;
  }
  if (isLevelLost(state) !== null) {
    return -10_000_000;
  }

  let score = 0;
  const neededMaxStage = new Map<PlushieFamilyId, PlushieStage>();
  const objs = state.config.objectives;

  // 1. Objective progress & determine which families are still needed
  for (let i = 0; i < objs.length; i++) {
    const obj = objs[i];
    const prog = state.objectiveProgress[i];
    const ratio = Math.min(1, prog / obj.target);
    score += ratio * obj.stage * 6000 + prog * obj.stage * 2500;

    if (prog < obj.target) {
      if (obj.family !== 'any') {
        const cur = neededMaxStage.get(obj.family) ?? 1;
        if (obj.stage > cur) neededMaxStage.set(obj.family, obj.stage);
      } else {
        const excluded = new Set<PlushieFamilyId>();
        if (obj.distinctFamilies) {
          for (const f of state.objectiveFamiliesUsed[i]) excluded.add(f);
        }
        if (obj.excludeOtherObjectiveFamilies) {
          objs.forEach((other, oIdx) => {
            if (oIdx === i) return;
            if (other.family !== 'any') excluded.add(other.family);
            else if (state.objectiveFamiliesUsed[oIdx].length > 0) {
              excluded.add(state.objectiveFamiliesUsed[oIdx][0]);
            }
          });
        }
        for (const fam of state.config.families) {
          if (excluded.has(fam)) continue;
          const cur = neededMaxStage.get(fam) ?? 1;
          if (obj.stage > cur) neededMaxStage.set(fam, obj.stage);
        }
      }
    }
  }

  // Reward merges done (helps unlock locked baskets, wake sleepy baskets, thaw icy baskets)
  score += state.mergesDone * 220;

  // Strictly super-linear (>3x per stage) so every 3-to-1 merge is strongly rewarding
  const stageVal = (st: PlushieStage): number =>
    st === 1 ? 100 : st === 2 ? 480 : st === 3 ? 2000 : 8000;
  const pairVal = (st: PlushieStage): number =>
    st === 1 ? 75 : st === 2 ? 240 : st === 3 ? 750 : 0;

  // 2. Board items, pair clustering, purity, and workspace
  let totalFreeSlots = 0;
  let hasLocked = false;

  for (let i = 0; i < state.baskets.length; i++) {
    const b = state.baskets[i];
    if (b.locked) {
      hasLocked = true;
      const rem = Math.max(0, b.unlockMergesNeeded - state.mergesDone);
      score -= rem * 180;
      continue;
    }
    if (isBasketFrozen(b)) {
      hasLocked = true;
      score -= (b.iceLayers ?? 1) * 160;
      continue;
    }

    const free = BASKET_CAPACITY - b.slots.length;
    totalFreeSlots += free;

    if (b.sleepTurnsLeft > 0) {
      score -= b.sleepTurnsLeft * 45;
    }

    if (b.slots.length === 0) {
      score += 75;
    } else if (b.slots.length === 2) {
      const [s0, s1] = b.slots;
      if (!s0.hidden && !s1.hidden && s0.family === s1.family && s0.stage === s1.stage && s0.stage < 4) {
        const isNeeded = neededMaxStage.has(s0.family);
        score += isNeeded ? pairVal(s0.stage) : Math.floor(pairVal(s0.stage) * 0.35);
      } else {
        score -= 45;
        if (s0.stage > s1.stage) {
          score -= 70 * s0.stage;
        }
      }
    } else if (b.slots.length === 3) {
      // Full basket that did not merge is jammed
      score -= 240;
    }

    for (let j = 0; j < b.slots.length; j++) {
      const item = b.slots[j];
      if (item.hidden) {
        score -= 80;
        continue;
      }
      const needSt = neededMaxStage.get(item.family);
      if (needSt && item.stage < needSt) {
        score += stageVal(item.stage);
      } else if (!needSt && !hasLocked) {
        score -= 18;
      }
    }
  }

  // Reward held plushies (hug / float)
  for (const h of state.hugSlots) {
    if (h) {
      const needSt = neededMaxStage.get(h.family);
      if (needSt && h.stage < needSt) {
        score += Math.floor(stageVal(h.stage) * 0.92);
      }
    }
  }
  for (const f of state.floatSlots) {
    const needSt = neededMaxStage.get(f.item.family);
    if (needSt && f.item.stage < needSt) {
      score += Math.floor(stageVal(f.item.stage) * 0.92);
    }
  }

  // Reward having needed families ready in active supply slots (encourages clearing clogged trays)
  let neededInSupply = 0;
  for (let i = 0; i < state.supplySlots.length; i++) {
    const s = state.supplySlots[i];
    if (s && neededMaxStage.has(s.family)) {
      neededInSupply++;
    }
  }
  if (neededInSupply === 0 && state.supplyQueue.length > 0) {
    score -= 140;
  } else {
    score += neededInSupply * 38;
  }

  // Space safety
  if (totalFreeSlots <= 1) {
    score -= 500;
  } else {
    score += totalFreeSlots * 30;
  }

  // Ability charges ready
  const ab = state.abilityUsesLeft;
  score += (ab.hug + ab.hop + ab.swap + ab.float + ab.reveal) * 40;

  // Prefer fewer moves used so we stay well inside maxMoves
  score -= state.movesUsed * 35;

  return score;
}

export function generateActions(
  state: PuzzleState,
  ctx: AbilityContext,
  useAbilities = true
): { zeroMoveActions: EngineAction[]; moveActions: EngineAction[] } {
  const zeroMoveActions: EngineAction[] = [];
  const moveActions: EngineAction[] = [];

  // 1. Free Mystery Basket reveals: if any unlocked basket has a hidden item, reveal the first one immediately
  for (let bIdx = 0; bIdx < state.baskets.length; bIdx++) {
    const b = state.baskets[bIdx];
    if (!b.locked && !isBasketFrozen(b) && b.slots.some((s) => s.hidden)) {
      zeroMoveActions.push({ type: 'revealBasketHidden', basketIdx: bIdx });
      break;
    }
  }

  // Precompute valid destination baskets, deduplicating identical empty normal baskets
  const validTargets: number[] = [];
  let seenEmptyNormal = false;
  for (let bIdx = 0; bIdx < state.baskets.length; bIdx++) {
    const b = state.baskets[bIdx];
    if (b.locked || isBasketFrozen(b) || b.slots.length >= BASKET_CAPACITY) continue;
    if (b.slots.length === 0 && b.kind === 'normal') {
      if (seenEmptyNormal) continue;
      seenEmptyNormal = true;
    }
    validTargets.push(bIdx);
  }

  // 2. Supply placements (deduplicated by family+stage+capsule)
  const seenSupply = new Set<string>();
  for (let sIdx = 0; sIdx < state.supplySlots.length; sIdx++) {
    const item = state.supplySlots[sIdx];
    if (!item) continue;
    const key = `${item.family}_${item.stage}_${item.isCapsule ? 1 : 0}`;
    if (seenSupply.has(key)) continue;
    seenSupply.add(key);

    for (const targetIdx of validTargets) {
      moveActions.push({
        type: 'place',
        source: { type: 'supply', index: sIdx },
        targetBasketIdx: targetIdx
      });
    }
  }

  // 3. Hug slot placements
  for (let hIdx = 0; hIdx < state.hugSlots.length; hIdx++) {
    if (!state.hugSlots[hIdx]) continue;
    for (const targetIdx of validTargets) {
      moveActions.push({
        type: 'place',
        source: { type: 'hug', index: hIdx },
        targetBasketIdx: targetIdx
      });
    }
  }

  // 4. Float slot placements
  for (let fIdx = 0; fIdx < state.floatSlots.length; fIdx++) {
    for (const targetIdx of validTargets) {
      moveActions.push({
        type: 'place',
        source: { type: 'float', index: fIdx },
        targetBasketIdx: targetIdx
      });
    }
  }

  // 5. Basket-to-basket top item moves
  for (let fromIdx = 0; fromIdx < state.baskets.length; fromIdx++) {
    const fromB = state.baskets[fromIdx];
    if (fromB.locked || isBasketFrozen(fromB) || fromB.slots.length === 0) continue;
    if (fromB.kind === 'sleepy' && fromB.sleepTurnsLeft > 0) continue;
    const topIdx = fromB.slots.length - 1;
    if (fromB.slots[topIdx].hidden) continue;

    for (const targetIdx of validTargets) {
      if (targetIdx === fromIdx) continue;
      const targetB = state.baskets[targetIdx];
      if (
        fromB.slots.length === 1 &&
        fromB.kind === 'normal' &&
        targetB.slots.length === 0 &&
        targetB.kind === 'normal'
      ) {
        continue;
      }
      moveActions.push({
        type: 'place',
        source: { type: 'basket', index: fromIdx, slotIndex: topIdx },
        targetBasketIdx: targetIdx
      });
    }
  }

  if (!useAbilities) {
    return { zeroMoveActions, moveActions };
  }

  // 6. Unlocked Abilities (0-move actions)
  if (isAbilityAvailable(state, 'reveal', ctx)) {
    const upgraded = isAbilityUpgradedAtLevel('reveal', ctx.highestUnlockedLevel, state.levelNum, ctx.upgradedAbilities);
    const hasHidden = state.baskets.some((b) => b.slots.some((s) => s.hidden));
    const hasCapsule = state.supplySlots.some((s) => s?.isCapsule);
    const hasUpgradeTarget = upgraded && state.supplySlots.some((s) => s && !s.isCapsule && s.stage === 1);
    if (hasHidden || hasCapsule || hasUpgradeTarget) {
      zeroMoveActions.push({ type: 'abilityReveal' });
    }
  }

  if (isAbilityAvailable(state, 'hop', ctx)) {
    for (let fromIdx = 0; fromIdx < state.baskets.length; fromIdx++) {
      const fromB = state.baskets[fromIdx];
      if (fromB.locked || isBasketFrozen(fromB) || fromB.slots.length === 0) continue;
      for (let slotIdx = 0; slotIdx < fromB.slots.length; slotIdx++) {
        for (const targetIdx of validTargets) {
          if (targetIdx === fromIdx) continue;
          zeroMoveActions.push({
            type: 'abilityHop',
            fromBasketIdx: fromIdx,
            slotIndex: slotIdx,
            toBasketIdx: targetIdx
          });
        }
      }
    }
  }

  if (isAbilityAvailable(state, 'swap', ctx)) {
    for (let a = 0; a < state.baskets.length; a++) {
      const bA = state.baskets[a];
      if (bA.locked || isBasketFrozen(bA) || bA.slots.length === 0) continue;
      const topA = bA.slots[bA.slots.length - 1];
      for (let b = a + 1; b < state.baskets.length; b++) {
        const bB = state.baskets[b];
        if (bB.locked || isBasketFrozen(bB) || bB.slots.length === 0) continue;
        const topB = bB.slots[bB.slots.length - 1];
        if (topA.family === topB.family && topA.stage === topB.stage) continue;
        zeroMoveActions.push({ type: 'abilitySwap', basketA: a, basketB: b });
      }
    }

    if (isAbilityUpgradedAtLevel('swap', ctx.highestUnlockedLevel, state.levelNum, ctx.upgradedAbilities)) {
      const seenSup = new Set<string>();
      for (let sIdx = 0; sIdx < state.supplySlots.length; sIdx++) {
        const sItem = state.supplySlots[sIdx];
        if (!sItem) continue;
        const k = `${sItem.family}_${sItem.stage}`;
        if (seenSup.has(k)) continue;
        seenSup.add(k);
        for (let bIdx = 0; bIdx < state.baskets.length; bIdx++) {
          const b = state.baskets[bIdx];
          if (b.locked || isBasketFrozen(b) || b.slots.length === 0) continue;
          const top = b.slots[b.slots.length - 1];
          if (top.family === sItem.family && top.stage === sItem.stage) continue;
          zeroMoveActions.push({ type: 'abilitySuperSwap', basketIdx: bIdx, supplyIdx: sIdx });
        }
      }
    }
  }

  if (isAbilityAvailable(state, 'hug', ctx)) {
    const maxHugs = getMaxHugSlots(state, ctx);
    const hasFreeHug = state.hugSlots.slice(0, maxHugs).some((s) => s === null);
    if (hasFreeHug) {
      for (let bIdx = 0; bIdx < state.baskets.length; bIdx++) {
        const b = state.baskets[bIdx];
        if (!b.locked && !isBasketFrozen(b) && b.slots.length > 0) {
          zeroMoveActions.push({ type: 'abilityHug', basketIdx: bIdx });
        }
      }
    }
  }

  if (isAbilityAvailable(state, 'float', ctx)) {
    const maxFloats = getMaxFloatSlots(state, ctx);
    if (state.floatSlots.length < maxFloats) {
      for (let bIdx = 0; bIdx < state.baskets.length; bIdx++) {
        const b = state.baskets[bIdx];
        if (!b.locked && !isBasketFrozen(b) && b.slots.length > 0 && !state.floatSlots.some((f) => f.basketIdx === bIdx)) {
          zeroMoveActions.push({ type: 'abilityFloat', basketIdx: bIdx });
        }
      }
    }
  }

  return { zeroMoveActions, moveActions };
}
