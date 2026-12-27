import { describe, expect, it } from 'vitest';
import {
  BONUS_FAMILY_ORDER,
  COLORBLIND_BADGES,
  PLACEHOLDER_ASSET_MANIFEST,
  isBasketFrozen
} from '../src/baskets';
import {
  BOSS_CHALLENGES,
  buildBossLevelConfig,
  checkAndAdvanceBossPhase,
  createBossRun,
  loadBossProgress,
  recordBossVictory,
  saveBossProgress
} from '../src/boss';
import { EXTENDED_FAMILY_ORDER, PLUSHIE_FAMILIES, TOTAL_ALL_COLLECTIBLES } from '../src/data/plushies';
import {
  AbilityContext,
  createPuzzleState,
  executePlacement,
  makePlushie,
  resolveMerge
} from '../src/engine';
import { LevelConfig } from '../src/types';

const CTX: AbilityContext = {
  highestUnlockedLevel: 25,
  unlockedAbilities: ['hug', 'hop', 'swap', 'float', 'reveal'],
  upgradedAbilities: []
};

function makeExtendedConfig(overrides: Partial<LevelConfig> = {}): LevelConfig {
  return {
    level: 500,
    chapter: 11,
    chapterTitle: 'Extended Test',
    title: 'Special Baskets',
    families: ['panda', 'piglet', 'whale'],
    objectives: [{ family: 'panda', stage: 2, target: 2 }],
    maxMoves: 25,
    rewardTokens: 50,
    supplyOrder: [
      { family: 'panda', stage: 1 },
      { family: 'piglet', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'panda', stage: 1 }
    ],
    ...overrides
  };
}

describe('Feature 5 — New Basket Types, Bonus Plushie Families & Boss Challenges', () => {
  it('registers 5 bonus plushie families (40 total collectibles) with colorblind symbols and placeholder specs', () => {
    expect(BONUS_FAMILY_ORDER).toEqual(['panda', 'piglet', 'whale', 'dino', 'puppy']);
    expect(EXTENDED_FAMILY_ORDER).toHaveLength(10);
    expect(TOTAL_ALL_COLLECTIBLES).toBe(40);

    for (const famId of EXTENDED_FAMILY_ORDER) {
      expect(PLUSHIE_FAMILIES[famId]).toBeDefined();
      expect(COLORBLIND_BADGES[famId]?.symbol).toBeTruthy();
      expect(Object.keys(PLUSHIE_FAMILIES[famId].stages)).toHaveLength(4);
    }

    expect(PLACEHOLDER_ASSET_MANIFEST.length).toBeGreaterThanOrEqual(5);
  });

  it('handles Icy Basket freezing and thawing after adjacent merges', () => {
    const { state } = createPuzzleState(
      makeExtendedConfig({
        specialBaskets: [{ index: 1, kind: 'icy', iceLayers: 2 }]
      })
    );

    expect(isBasketFrozen(state.baskets[1])).toBe(true);

    // Blocked while frozen
    const blocked = executePlacement(state, { type: 'supply', index: 0 }, 1);
    expect(blocked.ok).toBe(false);

    // Adjacent merge in basket 0 thaws 1 layer (2 -> 1)
    state.baskets[0].slots = [
      makePlushie(state, 'panda', 1),
      makePlushie(state, 'panda', 1),
      makePlushie(state, 'panda', 1)
    ];
    const m1 = resolveMerge(state, 0, CTX);
    expect(m1?.thawedBaskets).toContain(1);
    expect(state.baskets[1].iceLayers).toBe(1);
    expect(isBasketFrozen(state.baskets[1])).toBe(true);

    // 2nd adjacent merge in basket 2 thaws final layer (1 -> 0)
    state.baskets[2].slots = [
      makePlushie(state, 'whale', 1),
      makePlushie(state, 'whale', 1),
      makePlushie(state, 'whale', 1)
    ];
    const m2 = resolveMerge(state, 2, CTX);
    expect(m2?.thawedBaskets).toContain(1);
    expect(isBasketFrozen(state.baskets[1])).toBe(false);

    // Now placement succeeds
    const placed = executePlacement(state, { type: 'supply', index: 0 }, 1);
    expect(placed.ok).toBe(true);
  });

  it('handles Conveyor Basket shifting and Golden Basket bonus tokens/combo', () => {
    const { state } = createPuzzleState(
      makeExtendedConfig({
        specialBaskets: [
          { index: 1, kind: 'conveyor', conveyorDir: 1 },
          { index: 0, kind: 'golden', goldenBonus: 16 }
        ]
      })
    );

    const rider = makePlushie(state, 'piglet', 1);
    state.baskets[1].slots = [rider];

    // Merge inside Golden Basket 0
    state.baskets[0].slots = [
      makePlushie(state, 'panda', 1),
      makePlushie(state, 'panda', 1),
      makePlushie(state, 'panda', 1)
    ];
    const res = resolveMerge(state, 0, CTX);
    expect(res?.goldenBonusTokens).toBe(16);
    expect(res?.goldenComboBoost).toBe(1);

    // Conveyor basket 1 should have shifted its top plushie to basket 2 (dir = +1)
    expect(res?.conveyorShifts).toHaveLength(1);
    expect(res?.conveyorShifts[0].fromIdx).toBe(1);
    expect(res?.conveyorShifts[0].toIdx).toBe(2);
    expect(state.baskets[1].slots).toHaveLength(0);
    expect(state.baskets[2].slots[0]?.uid).toBe(rider.uid);
  });

  it('runs multi-phase Boss Challenges with phase transitions, hazards, and victory tracking', () => {
    expect(BOSS_CHALLENGES.length).toBeGreaterThanOrEqual(5);
    const boss = BOSS_CHALLENGES[0]; // King Frostpaw (2 phases)
    const run = createBossRun(boss);
    const config = buildBossLevelConfig(boss);
    const { state } = createPuzzleState(config);

    expect(run.currentPhaseIdx).toBe(0);
    const initialMaxMoves = state.config.maxMoves;

    // Complete Phase 1 objectives
    state.objectiveProgress = state.config.objectives.map((o) => o.target);
    const trans1 = checkAndAdvanceBossPhase(run, state);
    expect(trans1.advanced).toBe(true);
    expect(trans1.bossDefeated).toBe(false);
    expect(run.currentPhaseIdx).toBe(1);
    expect(state.config.maxMoves).toBeGreaterThan(initialMaxMoves);
    // Hazard froze basket 3
    expect(isBasketFrozen(state.baskets[3])).toBe(true);

    // Complete Phase 2 objectives -> Boss defeated!
    state.objectiveProgress = state.config.objectives.map((o) => o.target);
    const trans2 = checkAndAdvanceBossPhase(run, state);
    expect(trans2.advanced).toBe(false);
    expect(trans2.bossDefeated).toBe(true);
    expect(run.defeated).toBe(true);

    saveBossProgress({ defeatedIds: [], bestStars: {}, attempts: {} });
    const rec = recordBossVictory(boss.id, 3);
    expect(rec.firstClear).toBe(true);
    expect(loadBossProgress().defeatedIds).toContain(boss.id);
    expect(loadBossProgress().bestStars[boss.id]).toBe(3);
  });

  it('verifies all 5 Boss Challenges build valid playable initial states and multi-phase configs', () => {
    for (const boss of BOSS_CHALLENGES) {
      expect(boss.phases.length).toBeGreaterThanOrEqual(2);
      expect(boss.families.length).toBeGreaterThanOrEqual(3);
      const cfg = buildBossLevelConfig(boss);
      const { state } = createPuzzleState(cfg);
      expect(state.baskets).toHaveLength(5);
      expect(state.supplySlots.filter(Boolean)).toHaveLength(4);
      expect(state.config.objectives.length).toBeGreaterThanOrEqual(1);
      expect(state.config.maxMoves).toBeGreaterThanOrEqual(20);
    }
  });
});
