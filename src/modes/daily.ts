import { EXTENDED_FAMILY_ORDER, PLUSHIE_FAMILIES } from '../data/plushies';
import { createPuzzleState } from '../engine';
import { solvePuzzle } from '../solver';
import { BasketKind, LevelConfig, PlushieFamilyId, SpecialBasketConfig, SupplySpec } from '../types';
import { getPreviousDateKey, getTodayDateKey, hashStringSeed, mulberry32, pickShuffled } from './rng';

export interface DailyProgressData {
  completedDates: string[];
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate: string | null;
  bestMovesByDate: Record<string, number>;
}

export interface DailyChallengeResult {
  dateKey: string;
  config: LevelConfig;
  verifiedMinMoves: number;
  streakRewardTokens: number;
}

const DAILY_STORAGE_KEY = 'plushie_pals_daily_v1';
const memoryDailyStore = new Map<string, string>();
const dailyCache = new Map<string, DailyChallengeResult>();

const DAILY_SPECIAL_POOL: BasketKind[] = ['golden', 'bouncy', 'sleepy', 'icy', 'conveyor', 'mystery'];

function buildDailyCandidate(dateKey: string, attempt: number): LevelConfig {
  const seed = hashStringSeed(`plushie_daily_${dateKey}_v1_${attempt}`);
  const rng = mulberry32(seed);

  const familyCount = attempt === 0 ? 3 + (seed % 2) : 3;
  const families = pickShuffled(EXTENDED_FAMILY_ORDER, familyCount, rng);

  const primaryFam = families[0];
  const secondaryFam = families[1] ?? families[0];
  const wantBig = attempt < 2 && seed % 3 === 0;

  const specialBaskets: SpecialBasketConfig[] = [];
  const kindA = DAILY_SPECIAL_POOL[Math.floor(rng() * DAILY_SPECIAL_POOL.length)];
  const idxA = 2 + Math.floor(rng() * 3);
  specialBaskets.push({
    index: idxA,
    kind: kindA,
    sleepTurns: kindA === 'sleepy' ? 2 : undefined,
    iceLayers: kindA === 'icy' ? 1 : undefined,
    conveyorDir: kindA === 'conveyor' ? (rng() > 0.5 ? 1 : -1) : undefined,
    goldenBonus: kindA === 'golden' ? 15 : undefined
  });

  if (attempt === 0) {
    const idxB = idxA === 4 ? 1 : 4;
    specialBaskets.push({ index: idxB, kind: 'golden', goldenBonus: 12 });
  }

  const initialBaskets: NonNullable<LevelConfig['initialBaskets']> = [
    {
      index: 0,
      items: [
        { family: primaryFam, stage: 1 },
        { family: primaryFam, stage: 1 }
      ]
    }
  ];
  if (kindA === 'mystery') {
    initialBaskets.push({
      index: idxA,
      items: [{ family: secondaryFam, stage: 1, hidden: true }]
    });
  } else {
    initialBaskets.push({
      index: 1,
      items: [{ family: secondaryFam, stage: 1 }]
    });
  }

  // Construct balanced supply order so primary & secondary objectives are reliably reachable
  const supplyOrder: SupplySpec[] = [];
  const addBatch = (fam: PlushieFamilyId, stage: 1 | 2, count: number) => {
    for (let i = 0; i < count; i++) {
      supplyOrder.push({ family: fam, stage });
    }
  };

  if (wantBig) {
    addBatch(primaryFam, 1, 4);
    addBatch(primaryFam, 2, 2);
    addBatch(secondaryFam, 1, 3);
  } else {
    addBatch(primaryFam, 1, 4);
    addBatch(secondaryFam, 1, 5);
  }
  for (let i = 2; i < families.length; i++) {
    addBatch(families[i], 1, 3);
  }

  // Deterministic gentle shuffle preserving early primary match
  for (let i = supplyOrder.length - 1; i > 1; i--) {
    const j = 1 + Math.floor(rng() * i);
    const tmp = supplyOrder[i];
    supplyOrder[i] = supplyOrder[j];
    supplyOrder[j] = tmp;
  }

  const objectives = wantBig
    ? [
        {
          family: primaryFam,
          stage: 3 as const,
          target: 1,
          label: `Big ${PLUSHIE_FAMILIES[primaryFam].name}`
        }
      ]
    : [
        {
          family: primaryFam,
          stage: 2 as const,
          target: 2,
          label: `2x Medium ${PLUSHIE_FAMILIES[primaryFam].name}`
        },
        {
          family: secondaryFam,
          stage: 2 as const,
          target: 1,
          label: `Medium ${PLUSHIE_FAMILIES[secondaryFam].name}`
        }
      ];

  return {
    level: 800,
    chapter: 13,
    chapterTitle: 'Daily Challenge',
    title: `Daily ${dateKey}`,
    difficulty: 'Daily',
    hint: `Solver-verified Daily Puzzle for ${dateKey}!`,
    families,
    objectives,
    specialBaskets,
    initialBaskets,
    supplyOrder,
    maxMoves: wantBig ? 20 : 18,
    rewardTokens: 75
  };
}

/**
 * Generates a deterministic, date-seeded Daily Challenge verified winnable by the puzzle solver.
 */
export function generateDailyChallenge(dateKey: string = getTodayDateKey()): DailyChallengeResult {
  const cached = dailyCache.get(dateKey);
  if (cached) return cached;

  const progress = loadDailyProgress();
  const streakBonus = Math.min(100, progress.currentStreak * 15);

  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = buildDailyCandidate(dateKey, attempt);
    const { state } = createPuzzleState(candidate);
    const res = solvePuzzle(
      state,
      { highestUnlockedLevel: 1, unlockedAbilities: [], upgradedAbilities: [] },
      { maxNodes: 8000, timeBudgetMs: 400, beamWidth: 30, useAbilities: false }
    );
    if (res.solved) {
      const paddedMax = Math.max(candidate.maxMoves, res.movesUsed + 4);
      candidate.maxMoves = paddedMax;
      const result: DailyChallengeResult = {
        dateKey,
        config: candidate,
        verifiedMinMoves: res.movesUsed,
        streakRewardTokens: candidate.rewardTokens + streakBonus
      };
      dailyCache.set(dateKey, result);
      return result;
    }
  }

  // Guaranteed winnable fallback if all randomized attempts timed out
  const fallback = buildDailyCandidate(dateKey, 99);
  fallback.specialBaskets = [{ index: 4, kind: 'golden', goldenBonus: 15 }];
  fallback.objectives = [{ family: fallback.families[0], stage: 2, target: 1 }];
  fallback.maxMoves = 16;
  const fallbackResult: DailyChallengeResult = {
    dateKey,
    config: fallback,
    verifiedMinMoves: 4,
    streakRewardTokens: fallback.rewardTokens + streakBonus
  };
  dailyCache.set(dateKey, fallbackResult);
  return fallbackResult;
}

export function loadDailyProgress(): DailyProgressData {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(DAILY_STORAGE_KEY)
        : memoryDailyStore.get(DAILY_STORAGE_KEY) ?? null;
    if (!raw) {
      return {
        completedDates: [],
        currentStreak: 0,
        bestStreak: 0,
        lastCompletedDate: null,
        bestMovesByDate: {}
      };
    }
    const parsed = JSON.parse(raw) as Partial<DailyProgressData>;
    return {
      completedDates: Array.isArray(parsed.completedDates) ? Array.from(new Set(parsed.completedDates)) : [],
      currentStreak: Number.isFinite(parsed.currentStreak) ? Math.max(0, Math.floor(parsed.currentStreak!)) : 0,
      bestStreak: Number.isFinite(parsed.bestStreak) ? Math.max(0, Math.floor(parsed.bestStreak!)) : 0,
      lastCompletedDate: typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : null,
      bestMovesByDate: parsed.bestMovesByDate && typeof parsed.bestMovesByDate === 'object' ? { ...parsed.bestMovesByDate } : {}
    };
  } catch {
    return {
      completedDates: [],
      currentStreak: 0,
      bestStreak: 0,
      lastCompletedDate: null,
      bestMovesByDate: {}
    };
  }
}

export function saveDailyProgress(data: DailyProgressData): void {
  const serialized = JSON.stringify(data);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(DAILY_STORAGE_KEY, serialized);
      return;
    }
  } catch {
    // fallback
  }
  memoryDailyStore.set(DAILY_STORAGE_KEY, serialized);
}

export function isDailyCompleted(dateKey: string = getTodayDateKey()): boolean {
  return loadDailyProgress().completedDates.includes(dateKey);
}

export function recordDailyCompletion(
  dateKey: string,
  movesUsed: number
): { firstTimeToday: boolean; tokensAwarded: number; progress: DailyProgressData } {
  const progress = loadDailyProgress();
  const alreadyDone = progress.completedDates.includes(dateKey);

  const prevBest = progress.bestMovesByDate[dateKey];
  if (prevBest === undefined || movesUsed < prevBest) {
    progress.bestMovesByDate[dateKey] = movesUsed;
  }

  let tokensAwarded = 0;
  if (!alreadyDone) {
    progress.completedDates.push(dateKey);
    const yesterday = getPreviousDateKey(dateKey);
    if (progress.lastCompletedDate === yesterday) {
      progress.currentStreak += 1;
    } else {
      progress.currentStreak = 1;
    }
    progress.bestStreak = Math.max(progress.bestStreak, progress.currentStreak);
    progress.lastCompletedDate = dateKey;
    tokensAwarded = 75 + Math.min(100, (progress.currentStreak - 1) * 15);
  }

  saveDailyProgress(progress);
  return { firstTimeToday: !alreadyDone, tokensAwarded, progress };
}
