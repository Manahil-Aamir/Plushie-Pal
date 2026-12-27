import { CHAPTERS, LEVELS } from '../data/levels';
import { GameRunMode, SaveData } from '../types';
import { getChapterForLevel, getChapterTheme } from './chapterThemes';
import {
  ChapterStatTotals,
  EfficiencyRecord,
  GameResultRecord,
  ModeStatTotals,
  PlayerStatsData,
  RecentChartPoint,
  RecordGameInput
} from './types';

export const STATS_STORAGE_KEY = 'plushie_pals_stats_v1';
export const MAX_RECENT_GAMES = 30;
export const GAME_MODES_ORDER: GameRunMode[] = ['campaign', 'daily', 'endless', 'boss', 'custom'];

export const GAME_MODE_LABELS: Record<GameRunMode, { label: string; icon: string; color: string }> = {
  campaign: { label: 'Campaign', icon: '🗺️', color: '#ff5c93' },
  daily: { label: 'Daily Challenge', icon: '📅', color: '#f0a500' },
  endless: { label: 'Endless Waves', icon: '♾️', color: '#2ec98b' },
  boss: { label: 'Boss Battles', icon: '👑', color: '#8f5ce6' },
  custom: { label: 'Custom Levels', icon: '🛠️', color: '#3b9ee8' }
};

const memoryStatsStore = new Map<string, string>();

export function createEmptyModeTotals(): ModeStatTotals {
  return {
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    totalMoves: 0,
    totalMerges: 0,
    totalStars: 0,
    bestMoves: null,
    bestScore: 0,
    bestCombo: 0
  };
}

export function createEmptyStatsData(): PlayerStatsData {
  return {
    schemaVersion: 1,
    currentWinStreak: 0,
    bestWinStreak: 0,
    totalGamesPlayed: 0,
    totalWins: 0,
    totalLosses: 0,
    totalMoves: 0,
    totalMerges: 0,
    bestCombo: 0,
    fewestMovesByLevel: {},
    attemptsByLevel: {},
    winsByLevel: {},
    byMode: {
      campaign: createEmptyModeTotals(),
      daily: createEmptyModeTotals(),
      endless: createEmptyModeTotals(),
      boss: createEmptyModeTotals(),
      custom: createEmptyModeTotals()
    },
    recentGames: []
  };
}

function isValidMode(mode: unknown): mode is GameRunMode {
  return typeof mode === 'string' && (GAME_MODES_ORDER as string[]).includes(mode);
}

function safeNonNegInt(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.floor(val)) : fallback;
}

function sanitizeLevelMap(raw: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const lv = Number(k);
    if (Number.isInteger(lv) && lv >= 1 && lv <= LEVELS.length && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      out[lv] = Math.floor(v);
    }
  }
  return out;
}

function sanitizeModeTotals(raw: unknown): ModeStatTotals {
  const base = createEmptyModeTotals();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<ModeStatTotals>;
  return {
    gamesPlayed: safeNonNegInt(r.gamesPlayed),
    wins: safeNonNegInt(r.wins),
    losses: safeNonNegInt(r.losses),
    totalMoves: safeNonNegInt(r.totalMoves),
    totalMerges: safeNonNegInt(r.totalMerges),
    totalStars: safeNonNegInt(r.totalStars),
    bestMoves:
      typeof r.bestMoves === 'number' && Number.isFinite(r.bestMoves) && r.bestMoves > 0
        ? Math.floor(r.bestMoves)
        : null,
    bestScore: safeNonNegInt(r.bestScore),
    bestCombo: safeNonNegInt(r.bestCombo)
  };
}

function sanitizeRecentGames(raw: unknown): GameResultRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: GameResultRecord[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Partial<GameResultRecord>;
    if (!isValidMode(e.mode)) continue;
    out.push({
      id: typeof e.id === 'string' && e.id.length > 0 ? e.id : `g_${out.length}_${Date.now()}`,
      timestamp: typeof e.timestamp === 'number' && Number.isFinite(e.timestamp) ? e.timestamp : Date.now(),
      mode: e.mode,
      won: Boolean(e.won),
      level: typeof e.level === 'number' && Number.isFinite(e.level) ? Math.floor(e.level) : undefined,
      chapter: typeof e.chapter === 'number' && Number.isFinite(e.chapter) ? Math.floor(e.chapter) : undefined,
      movesUsed: safeNonNegInt(e.movesUsed),
      maxMoves: Math.max(1, safeNonNegInt(e.maxMoves, 1)),
      stars: Math.min(3, safeNonNegInt(e.stars)),
      mergesDone: safeNonNegInt(e.mergesDone),
      maxCombo: safeNonNegInt(e.maxCombo),
      score: typeof e.score === 'number' && Number.isFinite(e.score) ? Math.max(0, Math.floor(e.score)) : undefined,
      label: typeof e.label === 'string' && e.label.trim().length > 0 ? e.label.trim() : GAME_MODE_LABELS[e.mode].label
    });
    if (out.length >= MAX_RECENT_GAMES) break;
  }
  return out;
}

export function hydrateStats(raw: unknown): PlayerStatsData {
  const base = createEmptyStatsData();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<PlayerStatsData>;
  const rawModes = r.byMode && typeof r.byMode === 'object' ? r.byMode : ({} as Partial<Record<GameRunMode, ModeStatTotals>>);

  return {
    schemaVersion: 1,
    currentWinStreak: safeNonNegInt(r.currentWinStreak),
    bestWinStreak: safeNonNegInt(r.bestWinStreak),
    totalGamesPlayed: safeNonNegInt(r.totalGamesPlayed),
    totalWins: safeNonNegInt(r.totalWins),
    totalLosses: safeNonNegInt(r.totalLosses),
    totalMoves: safeNonNegInt(r.totalMoves),
    totalMerges: safeNonNegInt(r.totalMerges),
    bestCombo: safeNonNegInt(r.bestCombo),
    fewestMovesByLevel: sanitizeLevelMap(r.fewestMovesByLevel),
    attemptsByLevel: sanitizeLevelMap(r.attemptsByLevel),
    winsByLevel: sanitizeLevelMap(r.winsByLevel),
    byMode: {
      campaign: sanitizeModeTotals(rawModes.campaign),
      daily: sanitizeModeTotals(rawModes.daily),
      endless: sanitizeModeTotals(rawModes.endless),
      boss: sanitizeModeTotals(rawModes.boss),
      custom: sanitizeModeTotals(rawModes.custom)
    },
    recentGames: sanitizeRecentGames(r.recentGames)
  };
}

function readLocalStats(): unknown {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    }
  } catch {
    // fallback to memory map
  }
  const raw = memoryStatsStore.get(STATS_STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

function writeLocalStats(data: PlayerStatsData): void {
  const serialized = JSON.stringify(data);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STATS_STORAGE_KEY, serialized);
      return;
    }
  } catch {
    // fallback to memory map
  }
  memoryStatsStore.set(STATS_STORAGE_KEY, serialized);
}

export class StatsStore {
  private data: PlayerStatsData = createEmptyStatsData();
  private hydrated = false;

  constructor() {
    this.data = hydrateStats(readLocalStats());
  }

  getData(): PlayerStatsData {
    return this.data;
  }

  async hydrate(): Promise<PlayerStatsData> {
    if (this.hydrated) return this.data;
    this.hydrated = true;

    const storage = typeof window !== 'undefined' ? window.pillowfort?.storage : undefined;
    if (storage) {
      try {
        const loaded = await Promise.race([
          storage.get<PlayerStatsData>(STATS_STORAGE_KEY, null as unknown as PlayerStatsData),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 600))
        ]);
        if (loaded) {
          this.data = hydrateStats(loaded);
        }
        return this.data;
      } catch {
        this.data = hydrateStats(readLocalStats());
        return this.data;
      }
    }
    this.data = hydrateStats(readLocalStats());
    return this.data;
  }

  save(): void {
    const storage = typeof window !== 'undefined' ? window.pillowfort?.storage : undefined;
    if (storage) {
      storage.set(STATS_STORAGE_KEY, this.data).catch(() => writeLocalStats(this.data));
    }
    writeLocalStats(this.data);
  }

  recordGameResult(input: RecordGameInput): GameResultRecord {
    const mode = input.mode;
    const movesUsed = Math.max(0, Math.floor(input.movesUsed));
    const maxMoves = Math.max(1, Math.floor(input.maxMoves));
    const stars = input.won ? Math.max(0, Math.min(3, Math.floor(input.stars ?? 0))) : 0;
    const mergesDone = Math.max(0, Math.floor(input.mergesDone ?? 0));
    const maxCombo = Math.max(0, Math.floor(input.maxCombo ?? 0));
    const score = input.score !== undefined ? Math.max(0, Math.floor(input.score)) : undefined;
    const timestamp = input.timestamp ?? Date.now();

    const levelNum =
      mode === 'campaign' && typeof input.level === 'number' && input.level >= 1 && input.level <= LEVELS.length
        ? Math.floor(input.level)
        : undefined;
    const chapterNum =
      input.chapter ?? (levelNum !== undefined ? getChapterForLevel(levelNum).chapter : undefined);

    const label =
      input.label?.trim() ||
      (levelNum !== undefined
        ? `Lv.${levelNum} ${LEVELS[levelNum - 1]?.title ?? ''}`.trim()
        : GAME_MODE_LABELS[mode].label);

    this.data.totalGamesPlayed += 1;
    this.data.totalMoves += movesUsed;
    this.data.totalMerges += mergesDone;
    if (maxCombo > this.data.bestCombo) {
      this.data.bestCombo = maxCombo;
    }

    if (input.won) {
      this.data.totalWins += 1;
      this.data.currentWinStreak += 1;
      if (this.data.currentWinStreak > this.data.bestWinStreak) {
        this.data.bestWinStreak = this.data.currentWinStreak;
      }
    } else {
      this.data.totalLosses += 1;
      this.data.currentWinStreak = 0;
    }

    const modeBucket = this.data.byMode[mode];
    modeBucket.gamesPlayed += 1;
    if (input.won) modeBucket.wins += 1;
    else modeBucket.losses += 1;
    modeBucket.totalMoves += movesUsed;
    modeBucket.totalMerges += mergesDone;
    modeBucket.totalStars += stars;
    if (maxCombo > modeBucket.bestCombo) modeBucket.bestCombo = maxCombo;
    if (score !== undefined && score > modeBucket.bestScore) modeBucket.bestScore = score;
    if (input.won && movesUsed > 0) {
      if (modeBucket.bestMoves === null || movesUsed < modeBucket.bestMoves) {
        modeBucket.bestMoves = movesUsed;
      }
    }

    if (levelNum !== undefined) {
      this.data.attemptsByLevel[levelNum] = (this.data.attemptsByLevel[levelNum] ?? 0) + 1;
      if (input.won) {
        this.data.winsByLevel[levelNum] = (this.data.winsByLevel[levelNum] ?? 0) + 1;
        if (movesUsed > 0) {
          const prevBest = this.data.fewestMovesByLevel[levelNum];
          if (prevBest === undefined || movesUsed < prevBest) {
            this.data.fewestMovesByLevel[levelNum] = movesUsed;
          }
        }
      }
    }

    const record: GameResultRecord = {
      id: `g_${timestamp}_${this.data.totalGamesPlayed}`,
      timestamp,
      mode,
      won: input.won,
      level: levelNum,
      chapter: chapterNum,
      movesUsed,
      maxMoves,
      stars,
      mergesDone,
      maxCombo,
      score,
      label
    };

    this.data.recentGames.unshift(record);
    if (this.data.recentGames.length > MAX_RECENT_GAMES) {
      this.data.recentGames.length = MAX_RECENT_GAMES;
    }

    this.save();
    return record;
  }

  resetStats(): void {
    this.data = createEmptyStatsData();
    this.save();
  }

  resetForTest(): void {
    this.data = createEmptyStatsData();
    this.hydrated = false;
    memoryStatsStore.delete(STATS_STORAGE_KEY);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(STATS_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }
}

export function computeOverallWinRate(stats: PlayerStatsData): number {
  if (stats.totalGamesPlayed <= 0) return 0;
  return Math.round((stats.totalWins / stats.totalGamesPlayed) * 100);
}

export function computeChapterStats(stats: PlayerStatsData, save: SaveData): ChapterStatTotals[] {
  const recentByChapter = new Map<number, { moves: number; merges: number }>();
  for (const g of stats.recentGames) {
    if (g.mode === 'campaign' && g.chapter !== undefined) {
      const cur = recentByChapter.get(g.chapter) ?? { moves: 0, merges: 0 };
      cur.moves += g.movesUsed;
      cur.merges += g.mergesDone;
      recentByChapter.set(g.chapter, cur);
    }
  }

  return CHAPTERS.map((ch) => {
    const theme = getChapterTheme(ch.chapter);
    let gamesPlayed = 0;
    let wins = 0;
    let earnedStars = 0;
    let completedLevels = 0;
    const totalLevels = ch.endLevel - ch.startLevel + 1;

    for (let lv = ch.startLevel; lv <= ch.endLevel; lv++) {
      const att = stats.attemptsByLevel[lv] ?? 0;
      const w = stats.winsByLevel[lv] ?? 0;
      const st = save.levelStars[lv] ?? 0;
      gamesPlayed += att;
      wins += w;
      if (st > 0) {
        earnedStars += st;
        completedLevels += 1;
      }
    }

    const extra = recentByChapter.get(ch.chapter);
    return {
      chapter: ch.chapter,
      title: ch.title,
      motif: theme.motif,
      gamesPlayed,
      wins,
      losses: Math.max(0, gamesPlayed - wins),
      totalMoves: extra?.moves ?? 0,
      totalMerges: extra?.merges ?? 0,
      earnedStars,
      maxStars: totalLevels * 3,
      completedLevels,
      totalLevels
    };
  });
}

export function getFewestMovesRecords(
  stats: PlayerStatsData,
  save: SaveData,
  limit = 20
): EfficiencyRecord[] {
  const records: EfficiencyRecord[] = [];
  for (const [lvStr, moves] of Object.entries(stats.fewestMovesByLevel)) {
    const lv = Number(lvStr);
    const cfg = LEVELS[lv - 1];
    if (!cfg || !Number.isFinite(moves) || moves <= 0) continue;
    records.push({
      level: lv,
      title: cfg.title,
      chapter: cfg.chapter,
      fewestMoves: moves,
      maxMoves: cfg.maxMoves,
      stars: save.levelStars[lv] ?? 0,
      savedMoves: Math.max(0, cfg.maxMoves - moves)
    });
  }
  records.sort((a, b) => a.level - b.level);
  return records.slice(0, limit);
}

export function getRecentChartSeries(stats: PlayerStatsData, count = 12): RecentChartPoint[] {
  const slice = stats.recentGames.slice(0, count).reverse();
  return slice.map((g, idx) => {
    const ratio = g.maxMoves > 0 ? Math.min(1, g.movesUsed / g.maxMoves) : 0;
    const efficiencyPct = g.won ? Math.max(10, Math.round((1 - ratio * 0.7) * 100)) : Math.round(ratio * 60);
    return {
      index: idx,
      label: g.level ? `L${g.level}` : GAME_MODE_LABELS[g.mode].icon,
      mode: g.mode,
      won: g.won,
      movesUsed: g.movesUsed,
      maxMoves: g.maxMoves,
      stars: g.stars,
      efficiencyPct
    };
  });
}

export const statsStore = new StatsStore();
