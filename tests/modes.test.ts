import { describe, expect, it } from 'vitest';
import {
  calculateEndlessWaveScore,
  generateDailyChallenge,
  generateEndlessWave,
  getPreviousDateKey,
  isDailyCompleted,
  loadDailyProgress,
  loadEndlessProgress,
  recordDailyCompletion,
  recordEndlessWaveCleared,
  saveDailyProgress,
  saveEndlessProgress
} from '../src/modes';
import { createPuzzleState } from '../src/engine';
import { solvePuzzle } from '../src/solver';

describe('Feature 4 — Daily Challenge & Endless Mode', () => {
  it('generates deterministic, date-seeded, solver-verified Daily Challenges', () => {
    const d1 = generateDailyChallenge('2026-12-26');
    const d1Again = generateDailyChallenge('2026-12-26');
    const d2 = generateDailyChallenge('2026-12-27');

    // Deterministic for same date
    expect(d1.config.families).toEqual(d1Again.config.families);
    expect(d1.config.objectives).toEqual(d1Again.config.objectives);
    expect(d1.verifiedMinMoves).toBe(d1Again.verifiedMinMoves);

    // Different date produces a distinct puzzle
    expect(d1.dateKey).not.toBe(d2.dateKey);

    // Explicitly confirm solver verifies winnability within maxMoves
    const { state } = createPuzzleState(d1.config);
    const solved = solvePuzzle(
      state,
      { highestUnlockedLevel: 1, unlockedAbilities: [], upgradedAbilities: [] },
      { maxNodes: 8000, timeBudgetMs: 500, useAbilities: false }
    );
    expect(solved.solved).toBe(true);
    expect(solved.movesUsed).toBeLessThanOrEqual(d1.config.maxMoves);
  });

  it('tracks Daily Challenge streaks across consecutive days, resets on gaps, and avoids duplicate rewards', () => {
    saveDailyProgress({
      completedDates: [],
      currentStreak: 0,
      bestStreak: 0,
      lastCompletedDate: null,
      bestMovesByDate: {}
    });

    expect(getPreviousDateKey('2026-03-01')).toBe('2026-02-28');
    expect(isDailyCompleted('2026-12-20')).toBe(false);

    // Day 1
    const r1 = recordDailyCompletion('2026-12-20', 12);
    expect(r1.firstTimeToday).toBe(true);
    expect(r1.tokensAwarded).toBe(75);
    expect(r1.progress.currentStreak).toBe(1);
    expect(isDailyCompleted('2026-12-20')).toBe(true);

    // Replay same day -> no extra tokens, improves bestMoves
    const r1Replay = recordDailyCompletion('2026-12-20', 9);
    expect(r1Replay.firstTimeToday).toBe(false);
    expect(r1Replay.tokensAwarded).toBe(0);
    expect(r1Replay.progress.bestMovesByDate['2026-12-20']).toBe(9);

    // Consecutive Day 2 -> streak 2 & higher reward
    const r2 = recordDailyCompletion('2026-12-21', 11);
    expect(r2.progress.currentStreak).toBe(2);
    expect(r2.progress.bestStreak).toBe(2);
    expect(r2.tokensAwarded).toBe(90);

    // Skip a day -> Day 4 resets streak to 1 while preserving bestStreak 2
    const r4 = recordDailyCompletion('2026-12-23', 10);
    expect(r4.progress.currentStreak).toBe(1);
    expect(r4.progress.bestStreak).toBe(2);
    expect(loadDailyProgress().completedDates).toHaveLength(3);
  });

  it('scales Endless Mode waves cleanly and tracks best wave & high score', () => {
    saveEndlessProgress({ bestWave: 0, bestScore: 0, totalWavesCleared: 0, totalRuns: 0 });

    const w1 = generateEndlessWave(1, 999);
    const w4 = generateEndlessWave(4, 999);
    const w8 = generateEndlessWave(8, 999);

    expect(w1.families.length).toBe(3);
    expect(w4.families.length).toBe(4);
    expect(w8.families.length).toBe(5);
    expect(w1.specialBaskets?.[0]?.kind).toBe('golden');
    expect((w8.specialBaskets?.length ?? 0)).toBe(2);
    expect(w8.objectives[0].stage).toBe(3);

    const sc1 = calculateEndlessWaveScore(1, 6, 2, 4);
    const sc5 = calculateEndlessWaveScore(5, 6, 3, 6);
    expect(sc5).toBeGreaterThan(sc1);

    const rec1 = recordEndlessWaveCleared(1, sc1);
    expect(rec1.isNewBestWave).toBe(true);
    expect(rec1.isNewBestScore).toBe(true);

    const rec2 = recordEndlessWaveCleared(5, sc1 + sc5);
    expect(rec2.progress.bestWave).toBe(5);
    expect(rec2.progress.bestScore).toBe(sc1 + sc5);
    expect(loadEndlessProgress().totalWavesCleared).toBe(2);
  });
});
