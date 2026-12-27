import { applyIceHazard } from '../baskets';
import { PuzzleState, isLevelWon } from '../engine';
import { BossConfig, BossHazardKind, BossPhaseConfig, BossProgressData, BossRunState } from './types';

const BOSS_STORAGE_KEY = 'plushie_pals_boss_v1';

export function createBossRun(boss: BossConfig): BossRunState {
  return {
    boss,
    currentPhaseIdx: 0,
    phasesCleared: 0,
    hazardsTriggered: [],
    defeated: false
  };
}

export function getCurrentBossPhase(run: BossRunState): BossPhaseConfig {
  return run.boss.phases[Math.min(run.currentPhaseIdx, run.boss.phases.length - 1)];
}

export function applyBossHazard(
  state: PuzzleState,
  hazard: BossHazardKind,
  targetBasketIdx?: number,
  intensity = 1
): string {
  switch (hazard) {
    case 'freeze_basket': {
      const idx =
        targetBasketIdx !== undefined && state.baskets[targetBasketIdx]
          ? targetBasketIdx
          : state.baskets.findIndex((b) => !b.locked && b.kind === 'normal');
      if (idx >= 0 && state.baskets[idx]) {
        applyIceHazard(state.baskets[idx], intensity);
        return `❄️ Boss froze Basket ${idx + 1}! Merge beside it to thaw!`;
      }
      return '❄️ Frosty gust swept across the board!';
    }
    case 'sleep_basket': {
      const idx =
        targetBasketIdx !== undefined && state.baskets[targetBasketIdx]
          ? targetBasketIdx
          : state.baskets.findIndex((b) => !b.locked && b.kind !== 'icy');
      if (idx >= 0 && state.baskets[idx]) {
        const b = state.baskets[idx];
        b.kind = 'sleepy';
        b.sleepTurnsLeft = Math.max(1, intensity);
        return `💤 Boss lulled Basket ${idx + 1} to sleep (${b.sleepTurnsLeft} merges to wake)!`;
      }
      return '💤 Sleepy mist drifted over the baskets!';
    }
    case 'hide_random': {
      let hiddenCount = 0;
      for (const b of state.baskets) {
        if (b.locked) continue;
        for (const item of b.slots) {
          if (!item.hidden && hiddenCount < Math.max(1, intensity)) {
            item.hidden = true;
            b.kind = 'mystery';
            hiddenCount++;
          }
        }
      }
      return hiddenCount > 0
        ? `❓ Boss hid ${hiddenCount} plushie${hiddenCount > 1 ? 's' : ''} under velvet blankets!`
        : '❓ Velvet mist swirled around the baskets!';
    }
    case 'conveyor_surge': {
      let shifted = 0;
      for (const b of state.baskets) {
        if (b.kind === 'conveyor') {
          b.conveyorDir = (b.conveyorDir ?? 1) === 1 ? -1 : 1;
          shifted++;
        }
      }
      return shifted > 0
        ? '🔄 Conveyor Surge! Belts reversed direction!'
        : '🔄 Conveyor Surge! Watch the gliding baskets!';
    }
    case 'golden_blessing':
    default:
      return '✨ Boss Phase Started! Aim for Golden & Combo merges!';
  }
}

export interface BossPhaseTransitionResult {
  advanced: boolean;
  bossDefeated: boolean;
  newPhase?: BossPhaseConfig;
  hazardMessage?: string;
}

/**
 * Checks if the current Boss phase objectives are complete; if so, either advances to the next phase
 * (updating PuzzleState objectives, granting bonus moves, injecting phase supply, and triggering the boss hazard)
 * or marks the boss defeated.
 */
export function checkAndAdvanceBossPhase(
  run: BossRunState,
  state: PuzzleState
): BossPhaseTransitionResult {
  if (run.defeated || !isLevelWon(state)) {
    return { advanced: false, bossDefeated: run.defeated };
  }

  run.phasesCleared = run.currentPhaseIdx + 1;

  if (run.currentPhaseIdx + 1 >= run.boss.phases.length) {
    run.defeated = true;
    return { advanced: false, bossDefeated: true };
  }

  run.currentPhaseIdx += 1;
  const nextPhase = run.boss.phases[run.currentPhaseIdx];

  // Update puzzle config objectives and reset progress for the new phase
  state.config.objectives = nextPhase.objectives.map((o) => ({ ...o }));
  state.objectiveProgress = nextPhase.objectives.map(() => 0);
  state.objectiveFamiliesUsed = nextPhase.objectives.map(() => []);

  // Grant phase bonus moves
  if (nextPhase.bonusMovesOnEnter > 0) {
    state.config.maxMoves += nextPhase.bonusMovesOnEnter;
  }

  // Prepend phase helper supply so the next phase is always fair and winnable
  if (nextPhase.extraSupply && nextPhase.extraSupply.length > 0) {
    state.supplyQueue.unshift(...nextPhase.extraSupply.map((s) => ({ ...s })));
  }

  const hazardMessage = applyBossHazard(
    state,
    nextPhase.hazardOnEnter,
    nextPhase.hazardTargetBasket,
    nextPhase.hazardIntensity ?? 1
  );
  run.hazardsTriggered.push(hazardMessage);

  return {
    advanced: true,
    bossDefeated: false,
    newPhase: nextPhase,
    hazardMessage
  };
}

// ==================== BOSS PROGRESS PERSISTENCE ====================
const memoryBossStore = new Map<string, string>();

export function loadBossProgress(): BossProgressData {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(BOSS_STORAGE_KEY)
        : memoryBossStore.get(BOSS_STORAGE_KEY) ?? null;
    if (!raw) return { defeatedIds: [], bestStars: {}, attempts: {} };
    const parsed = JSON.parse(raw) as Partial<BossProgressData>;
    return {
      defeatedIds: Array.isArray(parsed.defeatedIds) ? Array.from(new Set(parsed.defeatedIds)) : [],
      bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? { ...parsed.bestStars } : {},
      attempts: parsed.attempts && typeof parsed.attempts === 'object' ? { ...parsed.attempts } : {}
    };
  } catch {
    return { defeatedIds: [], bestStars: {}, attempts: {} };
  }
}

export function saveBossProgress(data: BossProgressData): void {
  const serialized = JSON.stringify(data);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(BOSS_STORAGE_KEY, serialized);
      return;
    }
  } catch {
    // ignore storage errors
  }
  memoryBossStore.set(BOSS_STORAGE_KEY, serialized);
}

export function recordBossVictory(bossId: string, stars: number): { firstClear: boolean; progress: BossProgressData } {
  const progress = loadBossProgress();
  const firstClear = !progress.defeatedIds.includes(bossId);
  if (firstClear) {
    progress.defeatedIds.push(bossId);
  }
  const clamped = Math.max(1, Math.min(3, Math.floor(stars)));
  if (clamped > (progress.bestStars[bossId] ?? 0)) {
    progress.bestStars[bossId] = clamped;
  }
  progress.attempts[bossId] = (progress.attempts[bossId] ?? 0) + 1;
  saveBossProgress(progress);
  return { firstClear, progress };
}
