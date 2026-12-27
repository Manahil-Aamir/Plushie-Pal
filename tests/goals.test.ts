import { describe, expect, it } from 'vitest';
import { getLevelConfig } from '../src/data/levels';
import {
  AbilityContext,
  calculateStars,
  createPuzzleState,
  executePlacement,
  getRemainingMoves,
  isLevelLost,
  isLevelWon,
  makePlushie,
  resolveMerge
} from '../src/engine';
import { LevelConfig, PlushieFamilyId, PlushieStage } from '../src/types';

const CTX: AbilityContext = {
  highestUnlockedLevel: 50,
  unlockedAbilities: ['hug', 'hop', 'swap', 'float', 'reveal'],
  upgradedAbilities: ['hug', 'hop', 'swap', 'float', 'reveal']
};

function makeGoalLevel(overrides: Partial<LevelConfig>): LevelConfig {
  return {
    level: 1,
    chapter: 1,
    chapterTitle: 'Goals',
    title: 'Goal Test',
    families: ['teddy', 'frog', 'bunny', 'duck', 'kitten'],
    objectives: [{ family: 'teddy', stage: 2, target: 1 }],
    maxMoves: 10,
    rewardTokens: 25,
    supplyOrder: [
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'frog', stage: 1 },
      { family: 'duck', stage: 1 }
    ],
    ...overrides
  };
}

function forceMerge(
  state: ReturnType<typeof createPuzzleState>['state'],
  basketIdx: number,
  family: PlushieFamilyId,
  fromStage: PlushieStage
) {
  state.baskets[basketIdx].slots = [
    makePlushie(state, family, fromStage),
    makePlushie(state, family, fromStage),
    makePlushie(state, family, fromStage)
  ];
  return resolveMerge(state, basketIdx, CTX);
}

describe('Level Objectives, Move Limits & Win/Loss Conditions', () => {
  it('tracks specific evolution objectives (single & multi-target)', () => {
    const { state } = createPuzzleState(
      makeGoalLevel({
        objectives: [
          { family: 'teddy', stage: 2, target: 2 },
          { family: 'bunny', stage: 2, target: 1 }
        ]
      })
    );

    expect(isLevelWon(state)).toBe(false);

    // Wrong species does not advance either objective
    forceMerge(state, 0, 'frog', 1);
    expect(state.objectiveProgress).toEqual([0, 0]);

    // First Medium Teddy -> 1/2
    forceMerge(state, 0, 'teddy', 1);
    expect(state.objectiveProgress).toEqual([1, 0]);
    expect(isLevelWon(state)).toBe(false);

    // Medium Bunny -> 1/1
    forceMerge(state, 1, 'bunny', 1);
    expect(state.objectiveProgress).toEqual([1, 1]);
    expect(isLevelWon(state)).toBe(false);

    // Second Medium Teddy -> 2/2 -> WON!
    forceMerge(state, 2, 'teddy', 1);
    expect(state.objectiveProgress).toEqual([2, 1]);
    expect(isLevelWon(state)).toBe(true);
    expect(isLevelLost(state)).toBeNull();
  });

  it('tracks mixed collection objectives (family: "any", repeats allowed)', () => {
    const { state } = createPuzzleState(
      makeGoalLevel({
        objectives: [{ family: 'any', stage: 2, target: 3 }]
      })
    );

    forceMerge(state, 0, 'teddy', 1);
    forceMerge(state, 0, 'teddy', 1);
    expect(state.objectiveProgress).toEqual([2]);
    expect(isLevelWon(state)).toBe(false);

    forceMerge(state, 0, 'duck', 1);
    expect(state.objectiveProgress).toEqual([3]);
    expect(isLevelWon(state)).toBe(true);
  });

  it('tracks distinct-family objectives without double-counting repeated families', () => {
    const { state } = createPuzzleState(
      makeGoalLevel({
        objectives: [{ family: 'any', stage: 3, target: 3, distinctFamilies: true }]
      })
    );

    // Two Big Teddies only count as 1 distinct family
    forceMerge(state, 0, 'teddy', 2);
    forceMerge(state, 0, 'teddy', 2);
    expect(state.objectiveProgress).toEqual([1]);
    expect(state.objectiveFamiliesUsed[0]).toEqual(['teddy']);

    // Big Frog -> 2/3
    forceMerge(state, 0, 'frog', 2);
    expect(state.objectiveProgress).toEqual([2]);

    // Big Kitten -> 3/3 -> WON!
    forceMerge(state, 0, 'kitten', 2);
    expect(state.objectiveProgress).toEqual([3]);
    expect(isLevelWon(state)).toBe(true);
  });

  it('enforces cross-family exclusion objectives (e.g., Level 50 Finale)', () => {
    const lv50 = getLevelConfig(50);
    const { state } = createPuzzleState(lv50);

    // Find the excluded objective (Big plushies of families other than the Giant family)
    const excludedIdx = lv50.objectives.findIndex((o) => o.excludeOtherObjectiveFamilies);
    expect(excludedIdx).toBeGreaterThanOrEqual(0);

    // Make Giant Teddy first (satisfies Giant objective with family 'teddy')
    forceMerge(state, 0, 'teddy', 3);
    // Make Big Teddy — should be excluded because 'teddy' was used by the Giant objective!
    forceMerge(state, 1, 'teddy', 2);
    expect(state.objectiveProgress[excludedIdx]).toBe(0);

    // Make Big Frog — valid distinct non-Teddy family -> completes Level 50!
    expect(isLevelWon(state)).toBe(false);
    forceMerge(state, 2, 'frog', 2);
    expect(state.objectiveProgress[excludedIdx]).toBe(1);
    expect(isLevelWon(state)).toBe(true);
  });

  it('detects out_of_moves and baskets_full loss conditions, while prioritizing win on the final move', () => {
    // 1) Out of moves loss
    const { state: s1 } = createPuzzleState(makeGoalLevel({ maxMoves: 2 }));
    expect(getRemainingMoves(s1)).toBe(2);
    executePlacement(s1, { type: 'supply', index: 0 }, 0);
    expect(getRemainingMoves(s1)).toBe(1);
    expect(isLevelLost(s1)).toBeNull();

    executePlacement(s1, { type: 'supply', index: 1 }, 1);
    expect(getRemainingMoves(s1)).toBe(0);
    expect(isLevelLost(s1)).toBe('out_of_moves');

    // 2) Win on the exact last move takes priority over out_of_moves
    const { state: s2 } = createPuzzleState(
      makeGoalLevel({
        maxMoves: 1,
        objectives: [{ family: 'teddy', stage: 2, target: 1 }],
        supplyOrder: [{ family: 'teddy', stage: 1 }]
      })
    );
    s2.baskets[0].slots = [makePlushie(s2, 'teddy', 1), makePlushie(s2, 'teddy', 1)];
    const lastMove = executePlacement(s2, { type: 'supply', index: 0 }, 0);
    expect(lastMove.ok).toBe(true);
    expect(lastMove.pendingMergeBasketIdx).toBe(0);
    resolveMerge(s2, 0, CTX);
    expect(s2.movesUsed).toBe(1);
    expect(isLevelWon(s2)).toBe(true);
    expect(isLevelLost(s2)).toBeNull();

    // 3) All open baskets full loss (even with moves remaining)
    const { state: s3 } = createPuzzleState(
      makeGoalLevel({
        maxMoves: 20,
        specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 1 }]
      })
    );
    for (let b = 0; b < 4; b++) {
      s3.baskets[b].slots = [
        makePlushie(s3, 'teddy', 1),
        makePlushie(s3, 'bunny', 1),
        makePlushie(s3, 'frog', 1)
      ];
    }
    expect(isLevelLost(s3)).toBe('baskets_full');
  });

  it('calculates 3, 2, and 1 star ratings accurately from remaining moves', () => {
    const { state } = createPuzzleState(makeGoalLevel({ maxMoves: 12 }));
    // 25% of 12 = 3 moves left -> 3 stars
    state.movesUsed = 9;
    expect(calculateStars(state, 1)).toBe(3);

    // 2 moves left -> 2 stars
    state.movesUsed = 10;
    expect(calculateStars(state, 1)).toBe(2);

    // 1 or 0 moves left -> 1 star
    state.movesUsed = 11;
    expect(calculateStars(state, 1)).toBe(1);
    state.movesUsed = 12;
    expect(calculateStars(state, 1)).toBe(1);
  });
});
