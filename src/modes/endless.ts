import { EXTENDED_FAMILY_ORDER, PLUSHIE_FAMILIES } from '../data/plushies';
import { BasketKind, LevelConfig, LevelObjective, PlushieFamilyId, SpecialBasketConfig, SupplySpec } from '../types';
import { mulberry32, pickShuffled } from './rng';

export interface EndlessProgressData {
  bestWave: number;
  bestScore: number;
  totalWavesCleared: number;
  totalRuns: number;
}

const ENDLESS_STORAGE_KEY = 'plushie_pals_endless_v1';
const memoryEndlessStore = new Map<string, string>();

const WAVE_SPECIAL_KINDS: BasketKind[] = ['golden', 'bouncy', 'conveyor', 'icy', 'sleepy', 'mystery'];

/**
 * Generates an escalating Endless Mode wave configuration.
 * Difficulty increases smoothly with wave number: more families, higher evolution targets,
 * and progressively introduced special baskets (golden, bouncy, conveyor, icy, sleepy).
 */
export function generateEndlessWave(waveNum: number, runSeed = 1337): LevelConfig {
  const wave = Math.max(1, Math.floor(waveNum));
  const rng = mulberry32((runSeed ^ Math.imul(wave, 2654435761)) >>> 0);

  const familyCount = wave <= 2 ? 3 : wave <= 5 ? 4 : 5;
  const families = pickShuffled(EXTENDED_FAMILY_ORDER, familyCount, rng);

  const specialBaskets: SpecialBasketConfig[] = [];
  // Wave 1 gets a welcoming Golden basket; higher waves add 1-2 hazards
  if (wave === 1) {
    specialBaskets.push({ index: 4, kind: 'golden', goldenBonus: 10 });
  } else {
    const hazardCount = wave >= 6 ? 2 : 1;
    const usedIndices = new Set<number>();
    for (let h = 0; h < hazardCount; h++) {
      let idx = 1 + Math.floor(rng() * 4);
      while (usedIndices.has(idx)) idx = (idx + 1) % 5;
      usedIndices.add(idx);
      const kind = WAVE_SPECIAL_KINDS[(wave + h + Math.floor(rng() * 3)) % WAVE_SPECIAL_KINDS.length];
      specialBaskets.push({
        index: idx,
        kind,
        sleepTurns: kind === 'sleepy' ? 2 : undefined,
        iceLayers: kind === 'icy' ? (wave >= 8 ? 2 : 1) : undefined,
        conveyorDir: kind === 'conveyor' ? (h % 2 === 0 ? 1 : -1) : undefined,
        goldenBonus: kind === 'golden' ? 12 + Math.min(18, wave * 2) : undefined
      });
    }
  }

  // Escalating objectives
  const objectives: LevelObjective[] = [];
  const f0 = families[0];
  const f1 = families[1] ?? families[0];

  if (wave <= 2) {
    objectives.push({
      family: f0,
      stage: 2,
      target: wave === 1 ? 1 : 2,
      label: `${wave === 1 ? '' : '2x '}Medium ${PLUSHIE_FAMILIES[f0].name}`
    });
  } else if (wave <= 4) {
    objectives.push({
      family: f0,
      stage: 2,
      target: 2,
      label: `2x Medium ${PLUSHIE_FAMILIES[f0].name}`
    });
    objectives.push({
      family: f1,
      stage: 2,
      target: 1,
      label: `Medium ${PLUSHIE_FAMILIES[f1].name}`
    });
  } else {
    objectives.push({
      family: f0,
      stage: 3,
      target: 1,
      label: `Big ${PLUSHIE_FAMILIES[f0].name}`
    });
    if (wave >= 7) {
      objectives.push({
        family: f1,
        stage: 2,
        target: 1,
        label: `Medium ${PLUSHIE_FAMILIES[f1].name}`
      });
    }
  }

  // Starting board gives a friendly pair to kick off momentum
  const initialBaskets: NonNullable<LevelConfig['initialBaskets']> = [
    {
      index: 0,
      items: [
        { family: f0, stage: 1 },
        { family: f0, stage: 1 }
      ]
    }
  ];

  // Generous balanced supply tailored to wave targets
  const supplyOrder: SupplySpec[] = [];
  const pushMany = (fam: PlushieFamilyId, stage: 1 | 2, n: number) => {
    for (let i = 0; i < n; i++) supplyOrder.push({ family: fam, stage });
  };

  if (wave >= 5) {
    pushMany(f0, 2, 2);
    pushMany(f0, 1, 5);
  } else {
    pushMany(f0, 1, 6);
  }
  pushMany(f1, 1, 5);
  for (let i = 2; i < families.length; i++) {
    pushMany(families[i], 1, 3);
  }

  for (let i = supplyOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = supplyOrder[i];
    supplyOrder[i] = supplyOrder[j];
    supplyOrder[j] = tmp;
  }

  const maxMoves = Math.max(14, 24 - Math.floor(wave / 3) + (wave >= 5 ? 4 : 0));
  const rewardTokens = 20 + Math.min(60, wave * 5);

  return {
    level: 700 + wave,
    chapter: 14,
    chapterTitle: 'Endless Mode',
    title: `Endless Wave ${wave}`,
    difficulty: wave <= 3 ? 'Cozy' : wave <= 6 ? 'Tricky' : 'Master',
    hint: `Clear Wave ${wave} to advance! Unused moves boost your score!`,
    families,
    objectives,
    specialBaskets,
    initialBaskets,
    supplyOrder,
    maxMoves,
    rewardTokens
  };
}

export function calculateEndlessWaveScore(
  waveNum: number,
  movesLeft: number,
  maxCombo: number,
  mergesDone: number
): number {
  const base = waveNum * 250;
  const moveBonus = Math.max(0, movesLeft) * 45;
  const comboBonus = Math.max(0, maxCombo) * 80;
  const mergeBonus = mergesDone * 35;
  return base + moveBonus + comboBonus + mergeBonus;
}

export function loadEndlessProgress(): EndlessProgressData {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(ENDLESS_STORAGE_KEY)
        : memoryEndlessStore.get(ENDLESS_STORAGE_KEY) ?? null;
    if (!raw) {
      return { bestWave: 0, bestScore: 0, totalWavesCleared: 0, totalRuns: 0 };
    }
    const p = JSON.parse(raw) as Partial<EndlessProgressData>;
    return {
      bestWave: Number.isFinite(p.bestWave) ? Math.max(0, Math.floor(p.bestWave!)) : 0,
      bestScore: Number.isFinite(p.bestScore) ? Math.max(0, Math.floor(p.bestScore!)) : 0,
      totalWavesCleared: Number.isFinite(p.totalWavesCleared)
        ? Math.max(0, Math.floor(p.totalWavesCleared!))
        : 0,
      totalRuns: Number.isFinite(p.totalRuns) ? Math.max(0, Math.floor(p.totalRuns!)) : 0
    };
  } catch {
    return { bestWave: 0, bestScore: 0, totalWavesCleared: 0, totalRuns: 0 };
  }
}

export function saveEndlessProgress(data: EndlessProgressData): void {
  const serialized = JSON.stringify(data);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ENDLESS_STORAGE_KEY, serialized);
      return;
    }
  } catch {
    // fallback
  }
  memoryEndlessStore.set(ENDLESS_STORAGE_KEY, serialized);
}

export function recordEndlessWaveCleared(
  waveCleared: number,
  totalScore: number
): { isNewBestWave: boolean; isNewBestScore: boolean; progress: EndlessProgressData } {
  const progress = loadEndlessProgress();
  const isNewBestWave = waveCleared > progress.bestWave;
  const isNewBestScore = totalScore > progress.bestScore;
  if (isNewBestWave) progress.bestWave = waveCleared;
  if (isNewBestScore) progress.bestScore = totalScore;
  progress.totalWavesCleared += 1;
  saveEndlessProgress(progress);
  return { isNewBestWave, isNewBestScore, progress };
}
