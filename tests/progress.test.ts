import { beforeEach, describe, expect, it } from 'vitest';
import { CHAPTERS, LEVELS } from '../src/data/levels';
import { DEFAULT_SAVE, hydrateSave } from '../src/platform';
import {
  CHAPTER_THEMES,
  MAX_RECENT_GAMES,
  buildLevelPreview,
  buildSmoothSegmentPath,
  computeAllChaptersProgress,
  computeChapterPathPoints,
  computeChapterProgress,
  computeChapterStats,
  computeOverallMapSummary,
  computeOverallWinRate,
  getChapterForLevel,
  getChapterTheme,
  getFewestMovesRecords,
  getRecentChartSeries,
  hydrateStats,
  statsStore
} from '../src/progress';

describe('Progress — Chapter Themes & Level Map Logic', () => {
  beforeEach(() => {
    statsStore.resetForTest();
  });

  it('defines distinct chapter themes for all 20 chapters and resolves every level 1..100', () => {
    expect(CHAPTERS.length).toBe(20);
    const seenTaglines = new Set<string>();

    for (const ch of CHAPTERS) {
      const theme = getChapterTheme(ch.chapter);
      expect(CHAPTER_THEMES[ch.chapter]).toBeDefined();
      expect(theme.chapter).toBe(ch.chapter);
      expect(theme.motif.length).toBeGreaterThan(0);
      expect(theme.pathColor).toMatch(/^#[0-9a-f]{6}$/i);
      seenTaglines.add(theme.tagline);
    }

    expect(seenTaglines.size).toBe(20);
    expect(getChapterForLevel(1).chapter).toBe(1);
    expect(getChapterForLevel(5).chapter).toBe(1);
    expect(getChapterForLevel(51).chapter).toBe(11);
    expect(getChapterForLevel(100).chapter).toBe(20);
  });

  it('computes accurate chapter progress and overall map summary from SaveData', () => {
    const save = hydrateSave({
      ...DEFAULT_SAVE,
      highestUnlockedLevel: 8,
      currentLevel: 7,
      levelStars: {
        1: 3,
        2: 2,
        3: 3,
        4: 1,
        5: 3,
        6: 2
      }
    });

    const ch1 = computeChapterProgress(CHAPTERS[0], save);
    expect(ch1.completedLevels).toBe(5);
    expect(ch1.totalLevels).toBe(5);
    expect(ch1.earnedStars).toBe(12);
    expect(ch1.maxStars).toBe(15);
    expect(ch1.threeStarLevels).toBe(3);
    expect(ch1.completionPct).toBe(100);
    expect(ch1.isCurrentChapter).toBe(false);
    expect(ch1.isUnlocked).toBe(true);

    const ch2 = computeChapterProgress(CHAPTERS[1], save);
    expect(ch2.completedLevels).toBe(1);
    expect(ch2.unlockedLevels).toBe(3);
    expect(ch2.earnedStars).toBe(2);
    expect(ch2.isCurrentChapter).toBe(true);

    const all = computeAllChaptersProgress(save);
    expect(all.length).toBe(20);
    expect(all[2].isUnlocked).toBe(false);

    const overall = computeOverallMapSummary(save);
    expect(overall.completedLevels).toBe(6);
    expect(overall.totalLevels).toBe(LEVELS.length);
    expect(overall.earnedStars).toBe(14);
    expect(overall.currentLevel).toBe(7);
    expect(overall.currentChapter).toBe(2);
  });

  it('builds complete level preview with goals, move limit, best stars, and fewest moves', () => {
    const save = hydrateSave({
      ...DEFAULT_SAVE,
      highestUnlockedLevel: 5,
      currentLevel: 3,
      levelStars: { 1: 3, 2: 2 }
    });
    statsStore.recordGameResult({
      mode: 'campaign',
      won: true,
      level: 1,
      movesUsed: 4,
      maxMoves: 7,
      stars: 3,
      mergesDone: 2
    });

    const p1 = buildLevelPreview(1, save, statsStore.getData());
    expect(p1).not.toBeNull();
    expect(p1!.unlocked).toBe(true);
    expect(p1!.completed).toBe(true);
    expect(p1!.bestStars).toBe(3);
    expect(p1!.fewestMoves).toBe(4);
    expect(p1!.config.maxMoves).toBe(7);
    expect(p1!.goalSummaries.length).toBeGreaterThan(0);

    const pLocked = buildLevelPreview(51, save, statsStore.getData());
    expect(pLocked).not.toBeNull();
    expect(pLocked!.unlocked).toBe(false);
    expect(pLocked!.specialBasketSummaries.some((s) => s.includes('Icy'))).toBe(true);
  });

  it('computes bounded winding path points and valid cubic-bezier SVG segments', () => {
    const pts = computeChapterPathPoints(1, 5, 420, 210, 1);
    expect(pts.length).toBe(5);
    for (let i = 0; i < pts.length; i++) {
      expect(pts[i].level).toBe(i + 1);
      expect(pts[i].x).toBeGreaterThan(0);
      expect(pts[i].x).toBeLessThan(420);
      expect(pts[i].y).toBeGreaterThan(0);
      expect(pts[i].y).toBeLessThan(210);
      if (i > 0) {
        expect(pts[i].x).toBeGreaterThan(pts[i - 1].x);
        const d = buildSmoothSegmentPath(pts[i - 1], pts[i]);
        expect(d.startsWith('M ')).toBe(true);
        expect(d.includes(' C ')).toBe(true);
      }
    }
  });
});

describe('Progress — Statistics Aggregation, Records, History & Reset', () => {
  beforeEach(() => {
    statsStore.resetForTest();
  });

  it('tracks wins, losses, streaks, mode totals, and fewest moves per level', () => {
    statsStore.recordGameResult({
      mode: 'campaign',
      won: true,
      level: 1,
      movesUsed: 6,
      maxMoves: 7,
      stars: 2,
      mergesDone: 2,
      maxCombo: 2
    });
    statsStore.recordGameResult({
      mode: 'campaign',
      won: true,
      level: 1,
      movesUsed: 4,
      maxMoves: 7,
      stars: 3,
      mergesDone: 3,
      maxCombo: 4
    });
    statsStore.recordGameResult({
      mode: 'daily',
      won: true,
      movesUsed: 11,
      maxMoves: 18,
      stars: 3,
      mergesDone: 6,
      maxCombo: 3,
      label: 'Daily 2026-12-26'
    });
    statsStore.recordGameResult({
      mode: 'endless',
      won: false,
      movesUsed: 14,
      maxMoves: 14,
      stars: 0,
      mergesDone: 5,
      maxCombo: 2,
      score: 420,
      label: 'Endless Wave 2'
    });
    statsStore.recordGameResult({
      mode: 'boss',
      won: true,
      movesUsed: 15,
      maxMoves: 22,
      stars: 2,
      mergesDone: 7,
      maxCombo: 3,
      label: 'King Grizzly'
    });

    const data = statsStore.getData();
    expect(data.totalGamesPlayed).toBe(5);
    expect(data.totalWins).toBe(4);
    expect(data.totalLosses).toBe(1);
    expect(computeOverallWinRate(data)).toBe(80);
    expect(data.bestWinStreak).toBe(3);
    expect(data.currentWinStreak).toBe(1);
    expect(data.bestCombo).toBe(4);
    expect(data.fewestMovesByLevel[1]).toBe(4);
    expect(data.attemptsByLevel[1]).toBe(2);
    expect(data.winsByLevel[1]).toBe(2);

    expect(data.byMode.campaign.wins).toBe(2);
    expect(data.byMode.daily.wins).toBe(1);
    expect(data.byMode.endless.losses).toBe(1);
    expect(data.byMode.endless.bestScore).toBe(420);
    expect(data.byMode.boss.wins).toBe(1);

    const save = hydrateSave({ ...DEFAULT_SAVE, levelStars: { 1: 3 } });
    const chapterStats = computeChapterStats(data, save);
    expect(chapterStats[0].gamesPlayed).toBe(2);
    expect(chapterStats[0].wins).toBe(2);
    expect(chapterStats[0].earnedStars).toBe(3);

    const fewest = getFewestMovesRecords(data, save);
    expect(fewest.length).toBe(1);
    expect(fewest[0].level).toBe(1);
    expect(fewest[0].fewestMoves).toBe(4);
    expect(fewest[0].savedMoves).toBe(3);

    const chart = getRecentChartSeries(data, 10);
    expect(chart.length).toBe(5);
    expect(chart[chart.length - 1].mode).toBe('boss');
  });

  it('caps recentGames history at MAX_RECENT_GAMES and hydrates partial legacy data safely', () => {
    for (let i = 0; i < MAX_RECENT_GAMES + 8; i++) {
      statsStore.recordGameResult({
        mode: 'campaign',
        won: i % 2 === 0,
        level: (i % 10) + 1,
        movesUsed: 5 + (i % 4),
        maxMoves: 12,
        stars: i % 2 === 0 ? 3 : 0
      });
    }
    expect(statsStore.getData().recentGames.length).toBe(MAX_RECENT_GAMES);

    const hydrated = hydrateStats({
      totalGamesPlayed: 9,
      bestWinStreak: -5,
      fewestMovesByLevel: { 1: 4, 999: 2, '-1': 3 },
      byMode: { campaign: { gamesPlayed: 9, wins: 7 } }
    });
    expect(hydrated.totalGamesPlayed).toBe(9);
    expect(hydrated.bestWinStreak).toBe(0);
    expect(hydrated.fewestMovesByLevel[1]).toBe(4);
    expect(hydrated.fewestMovesByLevel[999]).toBeUndefined();
    expect(hydrated.byMode.campaign.wins).toBe(7);
    expect(hydrated.byMode.daily.gamesPlayed).toBe(0);
  });

  it('resets all statistics cleanly without touching SaveData', () => {
    statsStore.recordGameResult({
      mode: 'campaign',
      won: true,
      level: 2,
      movesUsed: 6,
      maxMoves: 10,
      stars: 3,
      mergesDone: 4
    });
    expect(statsStore.getData().totalGamesPlayed).toBe(1);

    statsStore.resetStats();
    const after = statsStore.getData();
    expect(after.totalGamesPlayed).toBe(0);
    expect(after.totalWins).toBe(0);
    expect(after.bestWinStreak).toBe(0);
    expect(after.recentGames).toEqual([]);
    expect(Object.keys(after.fewestMovesByLevel)).toEqual([]);
  });
});
