import { describe, expect, it } from 'vitest';
import {
  AbilityContext,
  COMBO_WINDOW_MS,
  applyEngineAction,
  canBasketMerge,
  createComboState,
  createPuzzleState,
  executePlacement,
  isComboExpired,
  isCuddleComboActive,
  makePlushie,
  recordComboMerge,
  resetComboState,
  resolveMerge
} from '../src/engine';
import { LevelConfig, PlushieFamilyId, PlushieStage } from '../src/types';

function makeTestConfig(overrides: Partial<LevelConfig> = {}): LevelConfig {
  return {
    level: 1,
    chapter: 1,
    chapterTitle: 'Test Chapter',
    title: 'Merge Test',
    families: ['teddy', 'bunny', 'frog'],
    objectives: [{ family: 'teddy', stage: 4, target: 1 }],
    maxMoves: 40,
    rewardTokens: 25,
    supplyOrder: [
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 }
    ],
    ...overrides
  };
}

const EMPTY_CTX: AbilityContext = {
  highestUnlockedLevel: 1,
  unlockedAbilities: [],
  upgradedAbilities: []
};

describe('3-to-1 Merging & Cuddle Combo', () => {
  it('merges 3 identical plushies across all stages: Mini -> Medium -> Big -> Giant', () => {
    const stages: [PlushieStage, PlushieStage][] = [
      [1, 2],
      [2, 3],
      [3, 4]
    ];

    for (const [fromStage, toStage] of stages) {
      const { state } = createPuzzleState(makeTestConfig());
      state.baskets[0].slots = [
        makePlushie(state, 'teddy', fromStage),
        makePlushie(state, 'teddy', fromStage),
        makePlushie(state, 'teddy', fromStage)
      ];

      expect(canBasketMerge(state.baskets[0])).toBe(true);
      const res = resolveMerge(state, 0, EMPTY_CTX);
      expect(res).not.toBeNull();
      expect(res!.family).toBe('teddy');
      expect(res!.nextStage).toBe(toStage);
      expect(res!.discoveredKeys).toContain(`teddy_${toStage}`);
      expect(state.baskets[0].slots).toHaveLength(1);
      expect(state.baskets[0].slots[0].family).toBe('teddy');
      expect(state.baskets[0].slots[0].stage).toBe(toStage);
    }
  });

  it('prevents cross-species merges and mixed-stage merges', () => {
    const { state } = createPuzzleState(makeTestConfig());

    // Cross-species (2 Teddies + 1 Bunny, all Mini)
    state.baskets[0].slots = [
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'bunny', 1)
    ];
    expect(canBasketMerge(state.baskets[0])).toBe(false);
    expect(resolveMerge(state, 0, EMPTY_CTX)).toBeNull();
    expect(state.baskets[0].slots).toHaveLength(3);

    // Three distinct species
    state.baskets[1].slots = [
      makePlushie(state, 'teddy', 2),
      makePlushie(state, 'bunny', 2),
      makePlushie(state, 'frog', 2)
    ];
    expect(canBasketMerge(state.baskets[1])).toBe(false);
    expect(resolveMerge(state, 1, EMPTY_CTX)).toBeNull();

    // Same species, mixed stages
    state.baskets[2].slots = [
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 1),
      makePlushie(state, 'teddy', 2)
    ];
    expect(canBasketMerge(state.baskets[2])).toBe(false);
    expect(resolveMerge(state, 2, EMPTY_CTX)).toBeNull();
  });

  it('prevents Giant (stage 4) plushies from merging further (no Giant+ merge)', () => {
    const { state } = createPuzzleState(makeTestConfig());
    state.baskets[0].slots = [
      makePlushie(state, 'teddy', 4),
      makePlushie(state, 'teddy', 4),
      makePlushie(state, 'teddy', 4)
    ];

    expect(canBasketMerge(state.baskets[0])).toBe(false);
    expect(resolveMerge(state, 0, EMPTY_CTX)).toBeNull();
    expect(state.baskets[0].slots).toHaveLength(3);
    expect(state.mergesDone).toBe(0);
  });

  it('does not merge if any plushie in the basket is hidden', () => {
    const { state } = createPuzzleState(makeTestConfig());
    state.baskets[0].slots = [
      makePlushie(state, 'teddy', 1, false, false),
      makePlushie(state, 'teddy', 1, false, false),
      makePlushie(state, 'teddy', 1, false, true)
    ];

    expect(canBasketMerge(state.baskets[0])).toBe(false);
    expect(resolveMerge(state, 0, EMPTY_CTX)).toBeNull();

    // Once revealed, it merges normally
    state.baskets[0].slots[2].hidden = false;
    expect(canBasketMerge(state.baskets[0])).toBe(true);
    const res = resolveMerge(state, 0, EMPTY_CTX);
    expect(res?.nextStage).toBe(2);
  });

  it('charges exactly 1 move per placement and 0 extra moves for automatic merges', () => {
    const families: PlushieFamilyId[] = ['teddy'];
    const { state } = createPuzzleState(
      makeTestConfig({
        families,
        supplyOrder: [
          { family: 'teddy', stage: 1 },
          { family: 'teddy', stage: 1 },
          { family: 'teddy', stage: 1 },
          { family: 'teddy', stage: 1 }
        ]
      })
    );

    expect(state.movesUsed).toBe(0);

    // 1st placement: 1 move, no merge
    const p1 = executePlacement(state, { type: 'supply', index: 0 }, 0);
    expect(p1.ok).toBe(true);
    expect(p1.pendingMergeBasketIdx).toBeNull();
    expect(state.movesUsed).toBe(1);

    // 2nd placement: 2 moves, no merge
    const p2 = executePlacement(state, { type: 'supply', index: 1 }, 0);
    expect(p2.ok).toBe(true);
    expect(p2.pendingMergeBasketIdx).toBeNull();
    expect(state.movesUsed).toBe(2);

    // 3rd placement: 3 moves, triggers pending merge
    const p3 = executePlacement(state, { type: 'supply', index: 2 }, 0);
    expect(p3.ok).toBe(true);
    expect(p3.pendingMergeBasketIdx).toBe(0);
    expect(state.movesUsed).toBe(3);

    // Automatic merge resolution costs 0 moves
    const mRes = resolveMerge(state, 0, EMPTY_CTX);
    expect(mRes).not.toBeNull();
    expect(state.movesUsed).toBe(3);
    expect(state.mergesDone).toBe(1);

    // Basket-to-basket placement also costs 1 move and auto-merge costs 0
    state.baskets[1].slots = [makePlushie(state, 'teddy', 2), makePlushie(state, 'teddy', 2)];
    const actionRes = applyEngineAction(
      state,
      { type: 'place', source: { type: 'basket', index: 0 }, targetBasketIdx: 1 },
      EMPTY_CTX
    );
    expect(actionRes.ok).toBe(true);
    expect(actionRes.merges).toHaveLength(1);
    expect(actionRes.merges[0].nextStage).toBe(3);
    expect(state.movesUsed).toBe(4);
    expect(state.mergesDone).toBe(2);
  });

  it('tracks Cuddle Combo progression, bonus star tokens, expiry, and reset', () => {
    const combo = createComboState();
    expect(combo.count).toBe(0);
    expect(isCuddleComboActive(combo)).toBe(false);

    // 1st merge at t=1000ms -> Combo x1, 0 bonus
    const m1 = recordComboMerge(combo, 1000);
    expect(m1).toEqual({ combo: 1, cuddleActive: false, bonusTokens: 0 });
    expect(combo.maxCombo).toBe(1);

    // 2nd merge within 10s window -> Combo x2, +3 bonus stars
    const m2 = recordComboMerge(combo, 5000);
    expect(m2).toEqual({ combo: 2, cuddleActive: false, bonusTokens: 3 });
    expect(combo.maxCombo).toBe(2);

    // 3rd merge within 10s window -> Cuddle Combo x3 active, +9 bonus stars
    const m3 = recordComboMerge(combo, 12000);
    expect(m3).toEqual({ combo: 3, cuddleActive: true, bonusTokens: 9 });
    expect(isCuddleComboActive(combo)).toBe(true);
    expect(combo.maxCombo).toBe(3);

    // 4th merge right at exact window boundary (12000 + COMBO_WINDOW_MS) -> x4, +12 bonus stars
    const m4 = recordComboMerge(combo, 12000 + COMBO_WINDOW_MS);
    expect(m4).toEqual({ combo: 4, cuddleActive: true, bonusTokens: 12 });
    expect(combo.maxCombo).toBe(4);

    // Not expired at boundary, expired 1ms after boundary
    expect(isComboExpired(combo, 12000 + COMBO_WINDOW_MS * 2)).toBe(false);
    expect(isComboExpired(combo, 12000 + COMBO_WINDOW_MS * 2 + 1)).toBe(true);

    // Explicit reset clears active streak but preserves maxCombo
    expect(resetComboState(combo)).toBe(true);
    expect(combo.count).toBe(0);
    expect(combo.lastMergeTime).toBe(0);
    expect(combo.maxCombo).toBe(4);
    expect(isCuddleComboActive(combo)).toBe(false);
    expect(resetComboState(combo)).toBe(false);

    // Merging after timeout starts fresh at x1
    recordComboMerge(combo, 50000);
    const afterTimeout = recordComboMerge(combo, 50000 + COMBO_WINDOW_MS + 500);
    expect(afterTimeout).toEqual({ combo: 1, cuddleActive: false, bonusTokens: 0 });
  });
});
