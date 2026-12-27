import { PlushieFamilyId } from '../types';

export type CareMiniGameKind = 'brush' | 'snack' | 'lullaby';

export interface CareMiniGameDef {
  id: CareMiniGameKind;
  name: string;
  icon: string;
  tagline: string;
  instructions: string;
  durationSec: number;
  baseXp: number;
  baseTokens: number;
}

export interface CareProgressData {
  friendshipXp: Record<string, number>;
  sessionsCompleted: Record<CareMiniGameKind, number>;
  totalSessions: number;
  bestScores: Record<CareMiniGameKind, number>;
  favoriteFamily: PlushieFamilyId | null;
}

export interface CareSessionResult {
  game: CareMiniGameKind;
  family: PlushieFamilyId;
  score: number;
  maxCombo: number;
  rating: 'Cozy' | 'Fluffy' | 'Super Cuddly!';
  xpEarned: number;
  tokensEarned: number;
  newLevel: number;
  leveledUp: boolean;
}

export const CARE_MINIGAMES: Record<CareMiniGameKind, CareMiniGameDef> = {
  brush: {
    id: 'brush',
    name: 'Brush & Fluff',
    icon: '🪥',
    tagline: 'Gently brush away lint puffs and fluff up soft fleece!',
    instructions: 'Tap or drag across the floating lint puffs before time runs out!',
    durationSec: 18,
    baseXp: 25,
    baseTokens: 15
  },
  snack: {
    id: 'snack',
    name: 'Snack Time',
    icon: '🍓',
    tagline: 'Serve yummy pastel treats and dodge bitter lemons!',
    instructions: 'Tap falling cupcakes, berries & cookies to feed your pal. Avoid sour lemons!',
    durationSec: 20,
    baseXp: 30,
    baseTokens: 18
  },
  lullaby: {
    id: 'lullaby',
    name: 'Lullaby Tuck-In',
    icon: '🎵',
    tagline: 'Tap gentle music-box notes on the beat for sweet dreams!',
    instructions: 'Tap the glowing star button (or press Space) when a note ring reaches the golden star!',
    durationSec: 20,
    baseXp: 35,
    baseTokens: 20
  }
};

export const CARE_MINIGAME_ORDER: CareMiniGameKind[] = ['brush', 'snack', 'lullaby'];

export function xpRequiredForLevel(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  return 50 + (lv - 1) * 45;
}

export function getFriendshipLevelFromXp(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  let xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < 10) {
    const req = xpRequiredForLevel(level);
    if (xp < req) {
      return {
        level,
        currentLevelXp: xp,
        nextLevelXp: req,
        progressPct: Math.round((xp / req) * 100)
      };
    }
    xp -= req;
    level++;
  }
  return { level: 10, currentLevelXp: xp, nextLevelXp: xpRequiredForLevel(10), progressPct: 100 };
}
