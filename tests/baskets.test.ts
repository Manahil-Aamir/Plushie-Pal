import { describe, expect, it } from 'vitest';
import {
  AbilityContext,
  BASE_BASKET_COUNT,
  BASKET_CAPACITY,
  MAX_BASKET_COUNT,
  SUPPLY_SLOT_COUNT,
  addExtraBasket,
  createPuzzleState,
  createSnapshot,
  executePlacement,
  makePlushie,
  resolveMerge,
  restoreSnapshot,
  revealHiddenInBasket,
  shuffleSupply
} from '../src/engine';
import { LevelConfig } from '../src/types';

function makeBoardConfig(overrides: Partial<LevelConfig> = {}): LevelConfig {
  return {
    level: 10,
    chapter: 2,
    chapterTitle: 'Basket Test',
    title: 'Basket Mechanics',
    families: ['teddy', 'bunny', 'frog'],
    objectives: [{ family: 'teddy', stage: 3, target: 1 }],
    maxMoves: 30,
    rewardTokens: 30,
    supplyOrder: [
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'frog', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'frog', stage: 1 },
      { family: 'teddy', stage: 2 },
      { family: 'bunny', stage: 2 }
    ],
    ...overrides
  };
}

const CTX: AbilityContext = {
  highestUnlockedLevel: 10,
  unlockedAbilities: ['hug'],
  upgradedAbilities: []
};

describe('Baskets, Special Baskets, Boosters & Undo', () => {
  it('initializes 5 baskets with 3-slot capacity and blocks placement into full baskets', () => {
    const { state } = createPuzzleState(makeBoardConfig());
    expect(state.baskets).toHaveLength(BASE_BASKET_COUNT);
    expect(BASE_BASKET_COUNT).toBe(5);
    expect(BASKET_CAPACITY).toBe(3);

    // Fill basket 0 with 3 non-matching items
    state.baskets[0].slots = [
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'bunny', 1),
      makePlushie(state, 'frog', 1)
    ];

    const res = executePlacement(state, { type: 'supply', index: 0 }, 0);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('Target basket unavailable');
    expect(state.baskets[0].slots).toHaveLength(3);
    expect(state.movesUsed).toBe(0);
  });

  it('keeps Locked baskets unusable until required merges are completed', () => {
    const { state } = createPuzzleState(
      makeBoardConfig({
        specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 2 }]
      })
    );

    expect(state.baskets[4].locked).toBe(true);
    expect(state.baskets[4].unlockMergesNeeded).toBe(2);

    // Cannot place into locked basket
    const blocked = executePlacement(state, { type: 'supply', index: 0 }, 4);
    expect(blocked.ok).toBe(false);

    // 1st merge: still locked (1 < 2)
    state.baskets[0].slots = [
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1)
    ];
    const m1 = resolveMerge(state, 0, CTX);
    expect(m1?.unlockedAny).toBe(false);
    expect(state.baskets[4].locked).toBe(true);

    // 2nd merge: unlocks basket 4!
    state.baskets[1].slots = [
      makePlushie(state, 'bunny', 1),
      makePlushie(state, 'bunny', 1),
      makePlushie(state, 'bunny', 1)
    ];
    const m2 = resolveMerge(state, 1, CTX);
    expect(m2?.unlockedAny).toBe(true);
    expect(state.baskets[4].locked).toBe(false);

    // Now placement succeeds
    const placed = executePlacement(state, { type: 'supply', index: 0 }, 4);
    expect(placed.ok).toBe(true);
    expect(state.baskets[4].slots).toHaveLength(1);
  });

  it('handles Mystery baskets: blocks moving hidden plushies, reveals via tap or merge', () => {
    const { state } = createPuzzleState(
      makeBoardConfig({
        specialBaskets: [{ index: 2, kind: 'mystery' }],
        initialBaskets: [
          {
            index: 2,
            items: [
              { family: 'frog', stage: 1, hidden: true },
              { family: 'bunny', stage: 1, hidden: true }
            ]
          }
        ]
      })
    );

    expect(state.baskets[2].kind).toBe('mystery');
    expect(state.baskets[2].slots.every((s) => s.hidden)).toBe(true);

    // Cannot move a hidden plushie out of basket 2
    const blocked = executePlacement(state, { type: 'basket', index: 2 }, 3);
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe('Source slot unavailable');

    // Direct reveal reveals the first hidden plushie
    const tapped = revealHiddenInBasket(state, 2);
    expect(tapped).not.toBeNull();
    expect(tapped!.family).toBe('frog');
    expect(state.baskets[2].slots[0].hidden).toBe(false);
    expect(state.baskets[2].slots[1].hidden).toBe(true);

    // A merge in another basket automatically reveals 1 remaining hidden plushie
    state.baskets[0].slots = [
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1)
    ];
    const mergeRes = resolveMerge(state, 0, CTX);
    expect(mergeRes?.revealedItem).not.toBeNull();
    expect(mergeRes?.revealedItem?.family).toBe('bunny');
    expect(state.baskets[2].slots[1].hidden).toBe(false);
    expect(mergeRes?.discoveredKeys).toContain('bunny_1');
  });

  it('enforces Sleepy basket restrictions and wakes up after required merges', () => {
    const { state } = createPuzzleState(
      makeBoardConfig({
        specialBaskets: [{ index: 1, kind: 'sleepy', sleepTurns: 2 }],
        initialBaskets: [{ index: 1, items: [{ family: 'bunny', stage: 1 }] }]
      })
    );

    expect(state.baskets[1].kind).toBe('sleepy');
    expect(state.baskets[1].sleepTurnsLeft).toBe(2);

    // Taking OUT of a sleepy basket is blocked
    const takeOut = executePlacement(state, { type: 'basket', index: 1 }, 2);
    expect(takeOut.ok).toBe(false);
    expect(takeOut.reason).toBe('Source basket is sleepy');

    // Placing INTO a sleepy basket is allowed
    const putIn = executePlacement(state, { type: 'supply', index: 0 }, 1);
    expect(putIn.ok).toBe(true);
    expect(state.baskets[1].slots).toHaveLength(2);

    // 1st merge decrements sleepTurnsLeft 2 -> 1 (not awake yet)
    state.baskets[0].slots = [
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1)
    ];
    const m1 = resolveMerge(state, 0, CTX);
    expect(m1?.wokeAny).toBe(false);
    expect(state.baskets[1].sleepTurnsLeft).toBe(1);
    expect(executePlacement(state, { type: 'basket', index: 1 }, 2).ok).toBe(false);

    // 2nd merge decrements sleepTurnsLeft 1 -> 0 (wakes up!)
    state.baskets[3].slots = [
      makePlushie(state, 'frog', 1),
      makePlushie(state, 'frog', 1),
      makePlushie(state, 'frog', 1)
    ];
    const m2 = resolveMerge(state, 3, CTX);
    expect(m2?.wokeAny).toBe(true);
    expect(state.baskets[1].sleepTurnsLeft).toBe(0);

    // Now taking out succeeds
    const afterWake = executePlacement(state, { type: 'basket', index: 1 }, 2);
    expect(afterWake.ok).toBe(true);
  });

  it('rotates Bouncy basket slots on merges in other baskets (when >= 2 items)', () => {
    const { state } = createPuzzleState(
      makeBoardConfig({
        specialBaskets: [{ index: 2, kind: 'bouncy' }]
      })
    );

    const a = makePlushie(state, 'teddy', 1);
    const b = makePlushie(state, 'bunny', 1);
    const c = makePlushie(state, 'frog', 1);
    state.baskets[2].slots = [a, b, c];

    // Merge in basket 0 -> basket 2 rotates [a, b, c] -> [b, c, a]
    state.baskets[0].slots = [
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1)
    ];
    const m1 = resolveMerge(state, 0, CTX);
    expect(m1?.bouncedBaskets).toEqual([2]);
    expect(state.baskets[2].slots.map((s) => s.uid)).toEqual([b.uid, c.uid, a.uid]);

    // If bouncy basket has < 2 items, it does not bounce
    state.baskets[2].slots = [a];
    state.baskets[1].slots = [
      makePlushie(state, 'bunny', 1),
      makePlushie(state, 'bunny', 1),
      makePlushie(state, 'bunny', 1)
    ];
    const m2 = resolveMerge(state, 1, CTX);
    expect(m2?.bouncedBaskets).toEqual([]);
    expect(state.baskets[2].slots.map((s) => s.uid)).toEqual([a.uid]);
  });

  it('supports Shuffle Supply and Extra Basket boosters cleanly', () => {
    const { state } = createPuzzleState(makeBoardConfig());
    const totalSupplyBefore =
      state.supplySlots.filter(Boolean).length + state.supplyQueue.length;

    // Deterministic RNG (always picks index 0 -> rotates/permutes deterministically)
    const discovered = shuffleSupply(state, () => 0);
    expect(state.supplySlots.filter(Boolean)).toHaveLength(SUPPLY_SLOT_COUNT);
    expect(state.supplySlots.filter(Boolean).length + state.supplyQueue.length).toBe(
      totalSupplyBefore
    );
    expect(discovered.length).toBeGreaterThan(0);

    // Extra Basket booster adds 6th basket and refuses a 7th
    expect(state.baskets).toHaveLength(5);
    expect(addExtraBasket(state)).toBe(true);
    expect(state.baskets).toHaveLength(MAX_BASKET_COUNT);
    expect(state.baskets[5].isExtra).toBe(true);
    expect(state.baskets[5].locked).toBe(false);
    expect(addExtraBasket(state)).toBe(false);
    expect(state.baskets).toHaveLength(6);
  });

  it('restores complete puzzle state via Undo snapshot with deep-copy isolation', () => {
    const { state } = createPuzzleState(makeBoardConfig());
    state.baskets[0].slots = [
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1)
    ];
    state.hugSlots[0] = makePlushie(state, 'frog', 2);
    state.floatSlots.push({ basketIdx: 1, item: makePlushie(state, 'bunny', 2) });
    state.abilityUsesLeft.hug = 2;

    const snap = createSnapshot(state, 3);
    expect(snap.mergeCombo).toBe(3);

    // Mutate state heavily: place 3rd teddy, merge, add extra basket, spend hug
    const moveRes = executePlacement(state, { type: 'supply', index: 0 }, 0);
    expect(moveRes.ok).toBe(true);
    resolveMerge(state, 0, CTX);
    addExtraBasket(state);
    state.hugSlots[0] = null;
    state.floatSlots = [];
    state.abilityUsesLeft.hug = 0;

    expect(state.movesUsed).toBe(1);
    expect(state.mergesDone).toBe(1);
    expect(state.baskets).toHaveLength(6);

    // Restore snapshot
    restoreSnapshot(state, snap);
    expect(state.movesUsed).toBe(0);
    expect(state.mergesDone).toBe(0);
    expect(state.baskets).toHaveLength(5);
    expect(state.baskets[0].slots).toHaveLength(2);
    expect(state.hugSlots[0]?.family).toBe('frog');
    expect(state.floatSlots).toHaveLength(1);
    expect(state.floatSlots[0].item.family).toBe('bunny');
    expect(state.abilityUsesLeft.hug).toBe(2);
  });
});
