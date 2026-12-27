import { PlushieFamilyId } from '../types';
import {
  CARE_MINIGAMES,
  CareMiniGameKind,
  CareProgressData,
  CareSessionResult,
  getFriendshipLevelFromXp
} from './types';

const CARE_STORAGE_KEY = 'plushie_pals_care_v1';
const memoryCareStore = new Map<string, string>();

// ==================== 1. BRUSH & FLUFF STATE ====================
export interface BrushSpot {
  id: number;
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  radius: number; // normalized
  fluffed: boolean;
  sparkle: number;
}

export interface BrushGameState {
  spots: BrushSpot[];
  score: number;
  combo: number;
  maxCombo: number;
  timeLeft: number;
  nextId: number;
  fluffedCount: number;
}

export function createBrushState(rng: () => number = Math.random): BrushGameState {
  const state: BrushGameState = {
    spots: [],
    score: 0,
    combo: 0,
    maxCombo: 0,
    timeLeft: CARE_MINIGAMES.brush.durationSec,
    nextId: 1,
    fluffedCount: 0
  };
  for (let i = 0; i < 6; i++) {
    spawnBrushSpot(state, rng);
  }
  return state;
}

export function spawnBrushSpot(state: BrushGameState, rng: () => number = Math.random): void {
  const angle = rng() * Math.PI * 2;
  const dist = 0.08 + rng() * 0.24;
  state.spots.push({
    id: state.nextId++,
    x: Math.max(0.2, Math.min(0.8, 0.5 + Math.cos(angle) * dist)),
    y: Math.max(0.22, Math.min(0.78, 0.52 + Math.sin(angle) * dist)),
    radius: 0.085,
    fluffed: false,
    sparkle: 0
  });
}

export function brushAtPoint(
  state: BrushGameState,
  nx: number,
  ny: number,
  rng: () => number = Math.random
): number {
  let hit = 0;
  for (const spot of state.spots) {
    if (spot.fluffed) continue;
    const dx = spot.x - nx;
    const dy = spot.y - ny;
    if (dx * dx + dy * dy <= (spot.radius + 0.04) * (spot.radius + 0.04)) {
      spot.fluffed = true;
      spot.sparkle = 1;
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.fluffedCount += 1;
      state.score += 15 + Math.min(25, state.combo * 3);
      hit++;
    }
  }
  if (hit > 0) {
    const active = state.spots.filter((s) => !s.fluffed).length;
    if (active < 4) {
      for (let i = 0; i < 3; i++) spawnBrushSpot(state, rng);
    }
  }
  return hit;
}

export function stepBrushState(state: BrushGameState, dtSec: number): boolean {
  state.timeLeft = Math.max(0, state.timeLeft - dtSec);
  for (const s of state.spots) {
    if (s.fluffed && s.sparkle > 0) {
      s.sparkle = Math.max(0, s.sparkle - dtSec * 2.2);
    }
  }
  state.spots = state.spots.filter((s) => !s.fluffed || s.sparkle > 0);
  return state.timeLeft <= 0;
}

// ==================== 2. SNACK TIME STATE ====================
export interface FallingSnack {
  id: number;
  x: number;
  y: number;
  vy: number;
  icon: string;
  isTreat: boolean;
  caught: boolean;
}

export interface SnackGameState {
  items: FallingSnack[];
  score: number;
  combo: number;
  maxCombo: number;
  timeLeft: number;
  spawnTimer: number;
  nextId: number;
  treatsFed: number;
}

const GOOD_TREATS = ['🧁', '🍓', '🍪', '🍯', '🥛', '🍰'];
const BAD_DECOYS = ['🍋', '🌶️'];

export function createSnackState(): SnackGameState {
  return {
    items: [],
    score: 0,
    combo: 0,
    maxCombo: 0,
    timeLeft: CARE_MINIGAMES.snack.durationSec,
    spawnTimer: 0.2,
    nextId: 1,
    treatsFed: 0
  };
}

export function stepSnackState(
  state: SnackGameState,
  dtSec: number,
  rng: () => number = Math.random
): boolean {
  state.timeLeft = Math.max(0, state.timeLeft - dtSec);
  state.spawnTimer -= dtSec;
  if (state.spawnTimer <= 0 && state.timeLeft > 0.6) {
    const isTreat = rng() > 0.24;
    const pool = isTreat ? GOOD_TREATS : BAD_DECOYS;
    state.items.push({
      id: state.nextId++,
      x: 0.14 + rng() * 0.72,
      y: -0.06,
      vy: 0.34 + rng() * 0.18,
      icon: pool[Math.floor(rng() * pool.length)],
      isTreat,
      caught: false
    });
    state.spawnTimer = 0.52 + rng() * 0.25;
  }

  for (const item of state.items) {
    item.y += item.vy * dtSec;
  }
  state.items = state.items.filter((it) => !it.caught && it.y < 1.08);
  return state.timeLeft <= 0;
}

export function tapSnackAtPoint(
  state: SnackGameState,
  nx: number,
  ny: number
): 'treat' | 'decoy' | 'miss' {
  for (let i = state.items.length - 1; i >= 0; i--) {
    const it = state.items[i];
    if (it.caught) continue;
    const dx = it.x - nx;
    const dy = it.y - ny;
    if (dx * dx + dy * dy <= 0.12 * 0.12) {
      it.caught = true;
      if (it.isTreat) {
        state.combo += 1;
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        state.treatsFed += 1;
        state.score += 20 + Math.min(30, state.combo * 4);
        return 'treat';
      } else {
        state.combo = 0;
        state.score = Math.max(0, state.score - 15);
        return 'decoy';
      }
    }
  }
  return 'miss';
}

// ==================== 3. LULLABY TUCK-IN (RHYTHM) STATE ====================
export interface LullabyNote {
  id: number;
  progress: number; // 0 (outer) -> 1 (target ring) -> >1.22 (missed)
  speed: number;
  hit: boolean;
  missed: boolean;
  label: string;
}

export interface LullabyGameState {
  notes: LullabyNote[];
  score: number;
  combo: number;
  maxCombo: number;
  timeLeft: number;
  spawnTimer: number;
  nextId: number;
  perfectCount: number;
  goodCount: number;
  lastJudgement: string;
}

const NOTE_SYMBOLS = ['♪', '♫', '★', '🌙'];

export function createLullabyState(): LullabyGameState {
  return {
    notes: [],
    score: 0,
    combo: 0,
    maxCombo: 0,
    timeLeft: CARE_MINIGAMES.lullaby.durationSec,
    spawnTimer: 0.4,
    nextId: 1,
    perfectCount: 0,
    goodCount: 0,
    lastJudgement: 'Tap on the golden ring!'
  };
}

export function stepLullabyState(
  state: LullabyGameState,
  dtSec: number,
  rng: () => number = Math.random
): boolean {
  state.timeLeft = Math.max(0, state.timeLeft - dtSec);
  state.spawnTimer -= dtSec;
  if (state.spawnTimer <= 0 && state.timeLeft > 1.2) {
    state.notes.push({
      id: state.nextId++,
      progress: 0,
      speed: 0.62 + rng() * 0.14,
      hit: false,
      missed: false,
      label: NOTE_SYMBOLS[Math.floor(rng() * NOTE_SYMBOLS.length)]
    });
    state.spawnTimer = 0.95 + rng() * 0.35;
  }

  for (const n of state.notes) {
    if (n.hit || n.missed) continue;
    n.progress += n.speed * dtSec;
    if (n.progress > 1.22) {
      n.missed = true;
      state.combo = 0;
      state.lastJudgement = 'Sleepy Miss...';
    }
  }
  state.notes = state.notes.filter((n) => !n.hit && !n.missed);
  return state.timeLeft <= 0;
}

export function tapLullabyBeat(state: LullabyGameState): 'perfect' | 'good' | 'miss' {
  let bestNote: LullabyNote | null = null;
  let bestDiff = Infinity;
  for (const n of state.notes) {
    if (n.hit || n.missed) continue;
    const diff = Math.abs(n.progress - 1.0);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestNote = n;
    }
  }

  if (!bestNote || bestDiff > 0.24) {
    state.combo = 0;
    state.lastJudgement = 'Off beat!';
    return 'miss';
  }

  bestNote.hit = true;
  state.combo += 1;
  state.maxCombo = Math.max(state.maxCombo, state.combo);

  if (bestDiff <= 0.1) {
    state.perfectCount += 1;
    state.score += 35 + Math.min(35, state.combo * 5);
    state.lastJudgement = '✨ PERFECT LULLABY!';
    return 'perfect';
  }

  state.goodCount += 1;
  state.score += 20 + Math.min(20, state.combo * 3);
  state.lastJudgement = '🎵 Cozy Good!';
  return 'good';
}

// ==================== PROGRESS & REWARDS ====================
export function loadCareProgress(): CareProgressData {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(CARE_STORAGE_KEY)
        : memoryCareStore.get(CARE_STORAGE_KEY) ?? null;
    if (!raw) {
      return {
        friendshipXp: {},
        sessionsCompleted: { brush: 0, snack: 0, lullaby: 0 },
        totalSessions: 0,
        bestScores: { brush: 0, snack: 0, lullaby: 0 },
        favoriteFamily: null
      };
    }
    const p = JSON.parse(raw) as Partial<CareProgressData>;
    return {
      friendshipXp: p.friendshipXp && typeof p.friendshipXp === 'object' ? { ...p.friendshipXp } : {},
      sessionsCompleted: {
        brush: p.sessionsCompleted?.brush ?? 0,
        snack: p.sessionsCompleted?.snack ?? 0,
        lullaby: p.sessionsCompleted?.lullaby ?? 0
      },
      totalSessions: Number.isFinite(p.totalSessions) ? Math.max(0, Math.floor(p.totalSessions!)) : 0,
      bestScores: {
        brush: p.bestScores?.brush ?? 0,
        snack: p.bestScores?.snack ?? 0,
        lullaby: p.bestScores?.lullaby ?? 0
      },
      favoriteFamily: p.favoriteFamily ?? null
    };
  } catch {
    return {
      friendshipXp: {},
      sessionsCompleted: { brush: 0, snack: 0, lullaby: 0 },
      totalSessions: 0,
      bestScores: { brush: 0, snack: 0, lullaby: 0 },
      favoriteFamily: null
    };
  }
}

export function saveCareProgress(data: CareProgressData): void {
  const serialized = JSON.stringify(data);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CARE_STORAGE_KEY, serialized);
      return;
    }
  } catch {
    // fallback
  }
  memoryCareStore.set(CARE_STORAGE_KEY, serialized);
}

export function completeCareSession(
  game: CareMiniGameKind,
  family: PlushieFamilyId,
  score: number,
  maxCombo: number
): CareSessionResult {
  const def = CARE_MINIGAMES[game];
  const progress = loadCareProgress();
  const prevXp = progress.friendshipXp[family] ?? 0;
  const prevLevel = getFriendshipLevelFromXp(prevXp).level;

  const rating: CareSessionResult['rating'] =
    score >= 220 ? 'Super Cuddly!' : score >= 110 ? 'Fluffy' : 'Cozy';
  const mult = rating === 'Super Cuddly!' ? 1.6 : rating === 'Fluffy' ? 1.25 : 1.0;

  const xpEarned = Math.round(def.baseXp * mult + Math.min(40, score / 8));
  const tokensEarned = Math.round(def.baseTokens * mult + Math.min(25, maxCombo * 2));

  progress.friendshipXp[family] = prevXp + xpEarned;
  progress.sessionsCompleted[game] = (progress.sessionsCompleted[game] ?? 0) + 1;
  progress.totalSessions += 1;
  if (score > (progress.bestScores[game] ?? 0)) {
    progress.bestScores[game] = score;
  }
  progress.favoriteFamily = family;
  saveCareProgress(progress);

  const newLevel = getFriendshipLevelFromXp(progress.friendshipXp[family]).level;
  return {
    game,
    family,
    score,
    maxCombo,
    rating,
    xpEarned,
    tokensEarned,
    newLevel,
    leveledUp: newLevel > prevLevel
  };
}
