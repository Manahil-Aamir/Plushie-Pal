import { describe, expect, it } from 'vitest';
import {
  ABILITIES,
  ABILITY_ORDER,
  getAbilityForMilestoneLevel,
  isAbilityUnlockedAtLevel,
  isAbilityUpgradedAtLevel
} from '../src/data/abilities';
import { getLevelConfig } from '../src/data/levels';
import {
  AbilityContext,
  createPuzzleState,
  executeFloat,
  executeHop,
  executeHug,
  executePlacement,
  executeReveal,
  executeSuperSwapWithSupply,
  executeSwapBaskets,
  getMaxFloatSlots,
  getMaxHugSlots,
  isAbilityAvailable,
  makePlushie,
  resolveMerge
} from '../src/engine';
import { AbilityId, LevelConfig, PlushieFamilyId } from '../src/types';

function makeAbilityLevel(levelNum: number, overrides: Partial<LevelConfig> = {}): LevelConfig {
  return {
    level: levelNum,
    chapter: Math.ceil(levelNum / 5),
    chapterTitle: 'Abilities',
    title: `Ability Test Lv.${levelNum}`,
    families: ['teddy', 'frog', 'bunny', 'duck', 'kitten'],
    objectives: [{ family: 'teddy', stage: 4, target: 1 }],
    maxMoves: 40,
    rewardTokens: 30,
    supplyOrder: [
      { family: 'teddy', stage: 1 },
      { family: 'frog', stage: 1, isCapsule: true },
      { family: 'bunny', stage: 1 },
      { family: 'duck', stage: 2 }
    ],
    ...overrides
  };
}

function ctxFor(levelNum: number, unlocked: AbilityId[] = [], upgraded: AbilityId[] = []): AbilityContext {
  return {
    highestUnlockedLevel: levelNum,
    unlockedAbilities: unlocked,
    upgradedAbilities: upgraded
  };
}

describe('Plushie Abilities & Super Upgrades', () => {
  it('enforces exact level-gated unlock levels (5,10,15,20,25) and Super upgrade levels (30,34,38,42,46)', () => {
    const expected: Record<AbilityId, { unlock: number; upgrade: number; family: PlushieFamilyId }> = {
      hug: { unlock: 5, upgrade: 30, family: 'teddy' },
      hop: { unlock: 10, upgrade: 34, family: 'frog' },
      swap: { unlock: 15, upgrade: 38, family: 'bunny' },
      float: { unlock: 20, upgrade: 42, family: 'duck' },
      reveal: { unlock: 25, upgrade: 46, family: 'kitten' }
    };

    for (const id of ABILITY_ORDER) {
      const def = ABILITIES[id];
      const exp = expected[id];
      expect(def.family).toBe(exp.family);
      expect(def.unlockLevel).toBe(exp.unlock);
      expect(def.upgradeLevel).toBe(exp.upgrade);

      // Locked right before unlockLevel, unlocked at unlockLevel
      expect(isAbilityUnlockedAtLevel(id, exp.unlock - 1, exp.unlock - 1, [])).toBe(false);
      expect(isAbilityUnlockedAtLevel(id, exp.unlock, exp.unlock, [])).toBe(true);
      expect(getAbilityForMilestoneLevel(exp.unlock)).toEqual({ ability: def, isUpgrade: false });

      // Not upgraded right before upgradeLevel, upgraded at upgradeLevel
      expect(isAbilityUpgradedAtLevel(id, exp.upgrade - 1, exp.upgrade - 1, [])).toBe(false);
      expect(isAbilityUpgradedAtLevel(id, exp.upgrade, exp.upgrade, [])).toBe(true);
      expect(getAbilityForMilestoneLevel(exp.upgrade)).toEqual({ ability: def, isUpgrade: true });
    }
  });

  it('grants +1 charge per matching family evolution within a level and does not persist charges across levels', () => {
    // At level 4, Teddy Hug (unlocks at 5) does not grant charges
    const lv4 = createPuzzleState(makeAbilityLevel(4)).state;
    lv4.baskets[0].slots = [
      makePlushie(lv4, 'teddy', 1),
      makePlushie(lv4, 'teddy', 1),
      makePlushie(lv4, 'teddy', 1)
    ];
    const m4 = resolveMerge(lv4, 0, ctxFor(4));
    expect(m4?.grantedAbility).toBeNull();
    expect(lv4.abilityUsesLeft.hug).toBe(0);

    // At level 25, all 5 base abilities are unlocked; each matching evolution grants +1 charge
    const lv25 = createPuzzleState(makeAbilityLevel(25)).state;
    const ctx25 = ctxFor(25);
    const famMap: [PlushieFamilyId, AbilityId][] = [
      ['teddy', 'hug'],
      ['frog', 'hop'],
      ['bunny', 'swap'],
      ['duck', 'float'],
      ['kitten', 'reveal']
    ];

    for (const [family, abId] of famMap) {
      lv25.baskets[0].slots = [
        makePlushie(lv25, family, 1),
        makePlushie(lv25, family, 1),
        makePlushie(lv25, family, 1)
      ];
      const m = resolveMerge(lv25, 0, ctx25);
      expect(m?.grantedAbility).toBe(abId);
      expect(lv25.abilityUsesLeft[abId]).toBe(1);
      expect(isAbilityAvailable(lv25, abId, ctx25)).toBe(true);
    }

    // Starting the next level resets all ability charges to 0 (non-persistence across levels)
    const nextLevel = createPuzzleState(getLevelConfig(26)).state;
    expect(nextLevel.abilityUsesLeft).toEqual({
      hug: 0,
      hop: 0,
      swap: 0,
      float: 0,
      reveal: 0
    });
  });

  it('Teddy Hug holds 1 plushie outside baskets; Super Hug (Lv.30) holds 2', () => {
    // Base Hug at Lv.10
    const baseState = createPuzzleState(makeAbilityLevel(10)).state;
    const baseCtx = ctxFor(10);
    expect(getMaxHugSlots(baseState, baseCtx)).toBe(1);

    baseState.abilityUsesLeft.hug = 2;
    baseState.baskets[0].slots = [
      makePlushie(baseState, 'bunny', 1, false, true),
      makePlushie(baseState, 'frog', 2)
    ];

    const h1 = executeHug(baseState, 0, baseCtx);
    expect(h1.ok).toBe(true);
    expect(h1.movedItem?.family).toBe('frog');
    expect(baseState.hugSlots[0]?.family).toBe('frog');
    expect(baseState.abilityUsesLeft.hug).toBe(1);

    // 2nd hug rejected before Lv.30
    const h2 = executeHug(baseState, 0, baseCtx);
    expect(h2.ok).toBe(false);
    expect(baseState.abilityUsesLeft.hug).toBe(1);

    // Placing from hug slot back into a basket works
    const placeFromHug = executePlacement(baseState, { type: 'hug', index: 0 }, 1);
    expect(placeFromHug.ok).toBe(true);
    expect(baseState.hugSlots[0]).toBeNull();
    expect(baseState.baskets[1].slots[0].family).toBe('frog');

    // Super Hug at Lv.30 holds 2 simultaneously and reveals hidden items
    const superState = createPuzzleState(makeAbilityLevel(30)).state;
    const superCtx = ctxFor(30);
    expect(getMaxHugSlots(superState, superCtx)).toBe(2);

    superState.abilityUsesLeft.hug = 2;
    superState.baskets[0].slots = [
      makePlushie(superState, 'teddy', 1, false, true),
      makePlushie(superState, 'duck', 2)
    ];

    const sh1 = executeHug(superState, 0, superCtx);
    const sh2 = executeHug(superState, 0, superCtx);
    expect(sh1.ok).toBe(true);
    expect(sh2.ok).toBe(true);
    expect(sh2.movedItem?.hidden).toBe(false);
    expect(sh2.discoveredKeys).toContain('teddy_1');
    expect(superState.hugSlots[0]?.family).toBe('duck');
    expect(superState.hugSlots[1]?.family).toBe('teddy');
    expect(superState.abilityUsesLeft.hug).toBe(0);
  });

  it('Froggy Hop hops buried/sleepy plushies; Super Hop (Lv.34) also wakes Sleepy baskets', () => {
    // Base Hop at Lv.12
    const baseState = createPuzzleState(
      makeAbilityLevel(12, {
        specialBaskets: [
          { index: 0, kind: 'sleepy', sleepTurns: 2 },
          { index: 1, kind: 'sleepy', sleepTurns: 2 }
        ]
      })
    ).state;
    const baseCtx = ctxFor(12);
    baseState.abilityUsesLeft.hop = 1;
    baseState.baskets[0].slots = [
      makePlushie(baseState, 'teddy', 1), // buried at index 0
      makePlushie(baseState, 'bunny', 1)
    ];
    baseState.baskets[1].slots = [
      makePlushie(baseState, 'teddy', 1),
      makePlushie(baseState, 'teddy', 1)
    ];

    const hopRes = executeHop(baseState, 0, 0, 1, baseCtx);
    expect(hopRes.ok).toBe(true);
    expect(hopRes.movedItem?.family).toBe('teddy');
    expect(hopRes.pendingMergeBasketIndices).toEqual([1]);
    expect(baseState.baskets[0].sleepTurnsLeft).toBe(2); // base hop does not wake
    expect(baseState.baskets[1].sleepTurnsLeft).toBe(2);
    expect(baseState.abilityUsesLeft.hop).toBe(0);

    // Super Hop at Lv.34 wakes both source and destination Sleepy baskets!
    const superState = createPuzzleState(
      makeAbilityLevel(34, {
        specialBaskets: [
          { index: 0, kind: 'sleepy', sleepTurns: 3 },
          { index: 1, kind: 'sleepy', sleepTurns: 2 }
        ]
      })
    ).state;
    const superCtx = ctxFor(34);
    superState.abilityUsesLeft.hop = 1;
    superState.baskets[0].slots = [makePlushie(superState, 'frog', 1)];

    const superHopRes = executeHop(superState, 0, 0, 1, superCtx);
    expect(superHopRes.ok).toBe(true);
    expect(superState.baskets[0].sleepTurnsLeft).toBe(0);
    expect(superState.baskets[1].sleepTurnsLeft).toBe(0);
  });

  it('Bunny Swap exchanges basket plushies; Super Swap (Lv.38) swaps basket with supply', () => {
    // Base Swap at Lv.15
    const baseState = createPuzzleState(makeAbilityLevel(15)).state;
    const baseCtx = ctxFor(15);
    baseState.abilityUsesLeft.swap = 2;
    baseState.baskets[0].slots = [
      makePlushie(baseState, 'teddy', 1),
      makePlushie(baseState, 'teddy', 1),
      makePlushie(baseState, 'bunny', 1)
    ];
    baseState.baskets[1].slots = [
      makePlushie(baseState, 'bunny', 1),
      makePlushie(baseState, 'bunny', 1),
      makePlushie(baseState, 'teddy', 1)
    ];

    const swapRes = executeSwapBaskets(baseState, 0, 1);
    expect(swapRes.ok).toBe(true);
    // Both baskets now have 3 matching plushies!
    expect(swapRes.pendingMergeBasketIndices).toEqual([0, 1]);
    expect(baseState.abilityUsesLeft.swap).toBe(1);

    // Super Swap blocked before Lv.38
    const blockedSuper = executeSuperSwapWithSupply(baseState, 0, 0, baseCtx);
    expect(blockedSuper.ok).toBe(false);
    expect(blockedSuper.reason).toBe('Super Swap not unlocked');

    // Super Swap at Lv.38 swaps basket top with supply slot (and pops capsule!)
    const superState = createPuzzleState(makeAbilityLevel(38)).state;
    const superCtx = ctxFor(38);
    superState.abilityUsesLeft.swap = 1;
    superState.baskets[0].slots = [
      makePlushie(superState, 'frog', 1),
      makePlushie(superState, 'frog', 1),
      makePlushie(superState, 'teddy', 1)
    ];
    // Supply slot 1 is a frog stage-1 capsule from makeAbilityLevel
    expect(superState.supplySlots[1]?.isCapsule).toBe(true);
    const superSwap = executeSuperSwapWithSupply(superState, 0, 1, superCtx);
    expect(superSwap.ok).toBe(true);
    expect(superSwap.movedItem?.family).toBe('frog');
    expect(superSwap.movedItem?.isCapsule).toBe(false);
    expect(superState.supplySlots[1]?.family).toBe('teddy');
    expect(superSwap.pendingMergeBasketIndices).toEqual([0]);
    expect(superState.abilityUsesLeft.swap).toBe(0);
  });

  it('Ducky Float suspends 1 plushie in a bubble; Super Float (Lv.42) suspends 2 across baskets', () => {
    // Base Float at Lv.20
    const baseState = createPuzzleState(makeAbilityLevel(20)).state;
    const baseCtx = ctxFor(20);
    expect(getMaxFloatSlots(baseState, baseCtx)).toBe(1);
    baseState.abilityUsesLeft.float = 2;
    baseState.baskets[0].slots = [makePlushie(baseState, 'teddy', 1)];
    baseState.baskets[1].slots = [makePlushie(baseState, 'bunny', 1)];

    const f1 = executeFloat(baseState, 0, baseCtx);
    expect(f1.ok).toBe(true);
    expect(baseState.floatSlots).toHaveLength(1);
    expect(baseState.baskets[0].slots).toHaveLength(0);

    // 2nd float rejected before Lv.42
    const f2 = executeFloat(baseState, 1, baseCtx);
    expect(f2.ok).toBe(false);

    // Dropping floating plushie into basket 2 succeeds
    const drop = executePlacement(baseState, { type: 'float', index: 0 }, 2);
    expect(drop.ok).toBe(true);
    expect(baseState.floatSlots).toHaveLength(0);
    expect(baseState.baskets[2].slots[0].family).toBe('teddy');

    // Super Float at Lv.42 allows 2 floating bubbles (on distinct baskets)
    const superState = createPuzzleState(makeAbilityLevel(42)).state;
    const superCtx = ctxFor(42);
    expect(getMaxFloatSlots(superState, superCtx)).toBe(2);
    superState.abilityUsesLeft.float = 3;
    superState.baskets[0].slots = [
      makePlushie(superState, 'teddy', 1),
      makePlushie(superState, 'frog', 1)
    ];
    superState.baskets[1].slots = [makePlushie(superState, 'bunny', 1)];

    expect(executeFloat(superState, 0, superCtx).ok).toBe(true);
    // Cannot float a 2nd plushie over the same basket
    expect(executeFloat(superState, 0, superCtx).ok).toBe(false);
    // Can float over a different basket
    expect(executeFloat(superState, 1, superCtx).ok).toBe(true);
    expect(superState.floatSlots).toHaveLength(2);
  });

  it('Kitty Reveal unveils hidden basket plushies & supply capsules; Super Reveal (Lv.46) also upgrades 1 Mini in supply', () => {
    // Base Reveal at Lv.25
    const baseState = createPuzzleState(
      makeAbilityLevel(25, {
        initialBaskets: [
          {
            index: 0,
            items: [
              { family: 'kitten', stage: 1, hidden: true },
              { family: 'duck', stage: 2, hidden: true }
            ]
          }
        ]
      })
    ).state;
    const baseCtx = ctxFor(25);
    baseState.abilityUsesLeft.reveal = 1;

    const rBase = executeReveal(baseState, baseCtx);
    expect(rBase.ok).toBe(true);
    // 2 hidden basket items + 1 supply capsule = 3 revealed
    expect(rBase.revealedCount).toBe(3);
    expect(baseState.baskets[0].slots.every((s) => !s.hidden)).toBe(true);
    expect(baseState.supplySlots.every((s) => !s?.isCapsule)).toBe(true);
    expect(rBase.upgradedSupplyItem).toBeNull();
    expect(baseState.abilityUsesLeft.reveal).toBe(0);

    // Super Reveal at Lv.46 additionally upgrades 1 Mini (stage 1) in supply to Medium (stage 2)
    const superState = createPuzzleState(makeAbilityLevel(46)).state;
    const superCtx = ctxFor(46);
    superState.abilityUsesLeft.reveal = 1;
    const minisBefore = superState.supplySlots.filter((s) => s && s.stage === 1).length;

    const rSuper = executeReveal(superState, superCtx);
    expect(rSuper.ok).toBe(true);
    expect(rSuper.upgradedSupplyItem).not.toBeNull();
    expect(rSuper.upgradedSupplyItem!.stage).toBe(2);
    const minisAfter = superState.supplySlots.filter((s) => s && s.stage === 1).length;
    expect(minisAfter).toBe(minisBefore - 1);
  });
});
