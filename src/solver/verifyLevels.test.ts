import { describe, expect, it } from 'vitest';
import { getLevelConfig } from '../data/levels';
import { createPuzzleState } from '../engine';
import { findHint } from './solver';
import { buildAbilityContextForLevel, verifyAllLevels } from './verifyLevels';

describe('Plushie Pals Headless Engine & Solver', () => {
  it('solves all 100 levels within maxMoves', () => {
    const rows = verifyAllLevels();
    const failed = rows.filter((r) => !r.solved);
    expect(failed.map((r) => `Lv.${r.level}`)).toEqual([]);
    expect(rows.length).toBe(100);
  }, 120000);

  it('produces an actionable winning hint on Level 1', () => {
    const { state } = createPuzzleState(getLevelConfig(1));
    const hint = findHint(state, buildAbilityContextForLevel(1));
    expect(hint.action).not.toBeNull();
    expect(hint.leadsToWin).toBe(true);
  });
});
