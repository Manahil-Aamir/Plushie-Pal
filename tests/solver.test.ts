import { describe, expect, it } from 'vitest';
import { LEVELS, getLevelConfig } from '../src/data/levels';
import { applyEngineAction, createPuzzleState, isLevelWon } from '../src/engine';
import { findHint, solvePuzzle } from '../src/solver';
import { buildAbilityContextForLevel, verifyAllLevels } from '../src/solver/verifyLevels';

describe('100-Level Automated Solver Verification', () => {
  it('verifies all 100 levels (1-50 and 51-100) are winnable within maxMoves', () => {
    const rows = verifyAllLevels();
    expect(rows).toHaveLength(100);
    expect(LEVELS).toHaveLength(100);

    const failed = rows.filter((r) => !r.solved);
    expect(failed.map((r) => `Lv.${r.level} (${r.title})`)).toEqual([]);

    const rows51to100 = rows.filter((r) => r.level >= 51 && r.level <= 100);
    expect(rows51to100).toHaveLength(50);

    for (const row of rows) {
      expect(row.movesUsed).toBeGreaterThan(0);
      expect(row.movesUsed).toBeLessThanOrEqual(row.maxMoves);
      expect(row.slack).toBe(row.maxMoves - row.movesUsed);
      expect(row.slack).toBeGreaterThanOrEqual(0);
    }
  }, 120000);

  it('replays solver action plans end-to-end on representative levels across chapters 1–20', () => {
    // Representative levels covering all 7 special basket types, ability milestones, bonus families, and finales
    const sampleLevels = [1, 5, 10, 15, 20, 25, 35, 50, 51, 56, 61, 66, 71, 80, 90, 100];

    for (const levelNum of sampleLevels) {
      const cfg = getLevelConfig(levelNum);
      const { state } = createPuzzleState(cfg);
      const ctx = buildAbilityContextForLevel(levelNum);
      const res = solvePuzzle(state, ctx, {
        beamWidth: 45,
        maxNodes: 35000,
        timeBudgetMs: 2500,
        useAbilities: true
      });

      expect(res.solved, `Lv.${levelNum} should solve`).toBe(true);
      expect(res.actions.length).toBeGreaterThan(0);

      // Replay every action on a fresh state to guarantee legal execution
      const replay = createPuzzleState(cfg).state;
      for (const action of res.actions) {
        const step = applyEngineAction(replay, action, ctx);
        expect(step.ok, `Action ${action.type} failed on Lv.${levelNum}`).toBe(true);
      }

      expect(isLevelWon(replay), `Lv.${levelNum} replay should win`).toBe(true);
      expect(replay.movesUsed).toBe(res.movesUsed);
      expect(replay.movesUsed).toBeLessThanOrEqual(cfg.maxMoves);
    }
  }, 60000);

  it('returns actionable winning hints from findHint', () => {
    for (const levelNum of [1, 5, 12]) {
      const { state } = createPuzzleState(getLevelConfig(levelNum));
      const hint = findHint(state, buildAbilityContextForLevel(levelNum));
      expect(hint.action).not.toBeNull();
      expect(hint.leadsToWin).toBe(true);
      expect(hint.description.length).toBeGreaterThan(0);
    }
  });
});
