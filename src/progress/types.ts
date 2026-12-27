import { GameRunMode, LevelConfig } from '../types';
import type { ChapterMeta } from '../data/levels';

export type ChapterTerrainPattern =
  | 'meadow'
  | 'clouds'
  | 'ribbon'
  | 'stars'
  | 'snow'
  | 'workshop'
  | 'party'
  | 'castle';

export interface ChapterTheme {
  chapter: number;
  motif: string;
  tagline: string;
  terrainPattern: ChapterTerrainPattern;
  bgStart: string;
  bgEnd: string;
  border: string;
  pathColor: string;
  pathPending: string;
  nodeFill: string;
  nodeBorder: string;
  nodeDoneFill: string;
  nodeDoneBorder: string;
  badgeBg: string;
  badgeText: string;
  accent: string;
}

export interface ChapterProgressSummary {
  chapter: number;
  title: string;
  startLevel: number;
  endLevel: number;
  totalLevels: number;
  completedLevels: number;
  unlockedLevels: number;
  earnedStars: number;
  maxStars: number;
  threeStarLevels: number;
  completionPct: number;
  isCurrentChapter: boolean;
  isUnlocked: boolean;
}

export interface OverallMapSummary {
  completedLevels: number;
  totalLevels: number;
  earnedStars: number;
  maxStars: number;
  currentLevel: number;
  currentChapter: number;
  highestUnlockedLevel: number;
}

export interface LevelPreviewInfo {
  config: LevelConfig;
  chapterMeta: ChapterMeta;
  theme: ChapterTheme;
  unlocked: boolean;
  completed: boolean;
  isCurrent: boolean;
  bestStars: number;
  fewestMoves: number | null;
  attempts: number;
  wins: number;
  goalSummaries: string[];
  specialBasketSummaries: string[];
}

export interface MapNodePoint {
  level: number;
  x: number;
  y: number;
}

export interface GameResultRecord {
  id: string;
  timestamp: number;
  mode: GameRunMode;
  won: boolean;
  level?: number;
  chapter?: number;
  movesUsed: number;
  maxMoves: number;
  stars: number;
  mergesDone: number;
  maxCombo: number;
  score?: number;
  label: string;
}

export interface RecordGameInput {
  mode: GameRunMode;
  won: boolean;
  level?: number;
  chapter?: number;
  movesUsed: number;
  maxMoves: number;
  stars?: number;
  mergesDone?: number;
  maxCombo?: number;
  score?: number;
  label?: string;
  timestamp?: number;
}

export interface ModeStatTotals {
  gamesPlayed: number;
  wins: number;
  losses: number;
  totalMoves: number;
  totalMerges: number;
  totalStars: number;
  bestMoves: number | null;
  bestScore: number;
  bestCombo: number;
}

export interface ChapterStatTotals {
  chapter: number;
  title: string;
  motif: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  totalMoves: number;
  totalMerges: number;
  earnedStars: number;
  maxStars: number;
  completedLevels: number;
  totalLevels: number;
}

export interface EfficiencyRecord {
  level: number;
  title: string;
  chapter: number;
  fewestMoves: number;
  maxMoves: number;
  stars: number;
  savedMoves: number;
}

export interface RecentChartPoint {
  index: number;
  label: string;
  mode: GameRunMode;
  won: boolean;
  movesUsed: number;
  maxMoves: number;
  stars: number;
  efficiencyPct: number;
}

export interface PlayerStatsData {
  schemaVersion: number;
  currentWinStreak: number;
  bestWinStreak: number;
  totalGamesPlayed: number;
  totalWins: number;
  totalLosses: number;
  totalMoves: number;
  totalMerges: number;
  bestCombo: number;
  fewestMovesByLevel: Record<number, number>;
  attemptsByLevel: Record<number, number>;
  winsByLevel: Record<number, number>;
  byMode: Record<GameRunMode, ModeStatTotals>;
  recentGames: GameResultRecord[];
}
