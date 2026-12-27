import { CHAPTERS, ChapterMeta, LEVELS } from '../data/levels';
import { PLUSHIE_FAMILIES } from '../data/plushies';
import { BasketKind, LevelObjective, SaveData } from '../types';
import { getChapterForLevel, getChapterTheme } from './chapterThemes';
import {
  ChapterProgressSummary,
  LevelPreviewInfo,
  MapNodePoint,
  OverallMapSummary,
  PlayerStatsData
} from './types';

const STAGE_NAMES: Record<number, string> = {
  1: 'Mini',
  2: 'Medium',
  3: 'Big',
  4: 'Giant'
};

const SPECIAL_BASKET_LABELS: Record<BasketKind, string> = {
  normal: 'Cozy Basket',
  locked: '🔒 Locked',
  mystery: '🎁 Mystery',
  sleepy: '😴 Sleepy',
  bouncy: '🦘 Bouncy',
  icy: '❄️ Icy',
  conveyor: '🔄 Conveyor',
  golden: '✨ Golden'
};

export function formatObjectiveSummary(obj: LevelObjective): string {
  if (obj.label) return obj.label;
  const stageName = STAGE_NAMES[obj.stage] ?? `Stage ${obj.stage}`;
  if (obj.family === 'any') {
    const suffix = obj.distinctFamilies ? 'different plushies' : 'any plushie';
    return `${obj.target}× ${stageName} (${suffix})`;
  }
  const fam = PLUSHIE_FAMILIES[obj.family];
  const famName = fam ? fam.name : obj.family;
  return `${obj.target}× ${stageName} ${famName}`;
}

export function computeChapterProgress(chapter: ChapterMeta, save: SaveData): ChapterProgressSummary {
  const totalLevels = Math.max(1, chapter.endLevel - chapter.startLevel + 1);
  let completedLevels = 0;
  let unlockedLevels = 0;
  let earnedStars = 0;
  let threeStarLevels = 0;

  for (let lv = chapter.startLevel; lv <= chapter.endLevel; lv++) {
    if (lv <= save.highestUnlockedLevel) {
      unlockedLevels += 1;
    }
    const stars = save.levelStars[lv] ?? 0;
    if (stars > 0) {
      completedLevels += 1;
      earnedStars += stars;
      if (stars >= 3) threeStarLevels += 1;
    }
  }

  const maxStars = totalLevels * 3;
  const completionPct = Math.round((completedLevels / totalLevels) * 100);
  const isCurrentChapter =
    save.currentLevel >= chapter.startLevel && save.currentLevel <= chapter.endLevel;
  const isUnlocked = save.highestUnlockedLevel >= chapter.startLevel;

  return {
    chapter: chapter.chapter,
    title: chapter.title,
    startLevel: chapter.startLevel,
    endLevel: chapter.endLevel,
    totalLevels,
    completedLevels,
    unlockedLevels,
    earnedStars,
    maxStars,
    threeStarLevels,
    completionPct,
    isCurrentChapter,
    isUnlocked
  };
}

export function computeAllChaptersProgress(save: SaveData): ChapterProgressSummary[] {
  return CHAPTERS.map((ch) => computeChapterProgress(ch, save));
}

export function computeOverallMapSummary(save: SaveData): OverallMapSummary {
  const totalLevels = LEVELS.length;
  let completedLevels = 0;
  let earnedStars = 0;

  for (let lv = 1; lv <= totalLevels; lv++) {
    const st = save.levelStars[lv] ?? 0;
    if (st > 0) {
      completedLevels += 1;
      earnedStars += st;
    }
  }

  const currentChapter = getChapterForLevel(save.currentLevel).chapter;
  return {
    completedLevels,
    totalLevels,
    earnedStars,
    maxStars: totalLevels * 3,
    currentLevel: save.currentLevel,
    currentChapter,
    highestUnlockedLevel: save.highestUnlockedLevel
  };
}

export function buildLevelPreview(
  levelNum: number,
  save: SaveData,
  stats: PlayerStatsData
): LevelPreviewInfo | null {
  const config = LEVELS[levelNum - 1];
  if (!config) return null;

  const chapterMeta = getChapterForLevel(levelNum);
  const theme = getChapterTheme(chapterMeta.chapter);
  const unlocked = levelNum <= save.highestUnlockedLevel;
  const bestStars = save.levelStars[levelNum] ?? 0;
  const completed = bestStars > 0;
  const isCurrent = levelNum === save.currentLevel;

  const specialKinds = new Set<BasketKind>();
  if (config.lockedBaskets && config.lockedBaskets.length > 0) {
    specialKinds.add('locked');
  }
  if (config.specialBaskets) {
    for (const sb of config.specialBaskets) {
      if (sb.kind !== 'normal') specialKinds.add(sb.kind);
    }
  }

  return {
    config,
    chapterMeta,
    theme,
    unlocked,
    completed,
    isCurrent,
    bestStars,
    fewestMoves: stats.fewestMovesByLevel[levelNum] ?? null,
    attempts: stats.attemptsByLevel[levelNum] ?? 0,
    wins: stats.winsByLevel[levelNum] ?? 0,
    goalSummaries: config.objectives.map(formatObjectiveSummary),
    specialBasketSummaries: Array.from(specialKinds).map((k) => SPECIAL_BASKET_LABELS[k])
  };
}

/**
 * Generates winding S-curve node coordinates for levels in a chapter.
 * Returns coordinates in a virtual SVG space of [0..width] x [0..height].
 */
export function computeChapterPathPoints(
  startLevel: number,
  endLevel: number,
  width = 360,
  height = 240,
  chapterIndex = 1
): MapNodePoint[] {
  const count = Math.max(1, endLevel - startLevel + 1);
  const padX = 52;
  const padY = 44;
  const usableW = Math.max(60, width - padX * 2);
  const usableH = Math.max(60, height - padY * 2);
  const flip = chapterIndex % 2 === 0 ? -1 : 1;

  const points: MapNodePoint[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const wave = Math.sin(t * Math.PI * 1.65) * 0.34 * flip;
    const x = Math.round(padX + t * usableW);
    const y = Math.round(padY + (0.5 + wave) * usableH);
    points.push({ level: startLevel + i, x, y });
  }
  return points;
}

/**
 * Builds a smooth cubic-bezier SVG path segment between two consecutive map nodes.
 */
export function buildSmoothSegmentPath(a: MapNodePoint, b: MapNodePoint): string {
  const midX = Math.round((a.x + b.x) / 2);
  return `M ${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}`;
}
