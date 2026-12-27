import { audioManager } from '../audio';
import { saveManager } from '../platform';
import { ACHIEVEMENTS_CATALOG, AchievementDef, AchievementStats } from './catalog';

export interface AchievementProgressData {
  stats: AchievementStats;
  unlockedAt: Record<string, number>;
  claimedIds: string[];
}

const ACH_STORAGE_KEY = 'plushie_pals_achievements_v1';
const memoryAchStore = new Map<string, string>();

export function createEmptyStats(): AchievementStats {
  return {
    totalMerges: 0,
    bigEvolutions: 0,
    giantEvolutions: 0,
    goldenMerges: 0,
    icyThaws: 0,
    maxCombo: 0,
    cuddleCombos: 0,
    abilitiesUsed: 0,
    hintsUsed: 0,
    levelsCompleted: 0,
    threeStarLevels: 0,
    dailyCompleted: 0,
    bestDailyStreak: 0,
    endlessBestWave: 0,
    endlessWavesCleared: 0,
    bossesDefeated: 0,
    careSessions: 0,
    maxFriendshipLevel: 1,
    decorUnlocked: 1,
    themesUnlocked: 1,
    plushiesDiscovered: 1,
    customLevelsSaved: 0
  };
}

class AchievementTracker {
  private data: AchievementProgressData;
  private toastQueue: AchievementDef[] = [];
  private toastShowing = false;

  constructor() {
    this.data = this.load();
  }

  getData(): AchievementProgressData {
    return this.data;
  }

  resetForTest(): void {
    this.data = { stats: createEmptyStats(), unlockedAt: {}, claimedIds: [] };
    memoryAchStore.delete(ACH_STORAGE_KEY);
  }

  load(): AchievementProgressData {
    try {
      const raw =
        typeof window !== 'undefined' && window.localStorage
          ? window.localStorage.getItem(ACH_STORAGE_KEY)
          : memoryAchStore.get(ACH_STORAGE_KEY) ?? null;
      if (!raw) {
        return { stats: createEmptyStats(), unlockedAt: {}, claimedIds: [] };
      }
      const p = JSON.parse(raw) as Partial<AchievementProgressData>;
      return {
        stats: { ...createEmptyStats(), ...(p.stats ?? {}) },
        unlockedAt: p.unlockedAt && typeof p.unlockedAt === 'object' ? { ...p.unlockedAt } : {},
        claimedIds: Array.isArray(p.claimedIds) ? Array.from(new Set(p.claimedIds)) : []
      };
    } catch {
      return { stats: createEmptyStats(), unlockedAt: {}, claimedIds: [] };
    }
  }

  private save(): void {
    const serialized = JSON.stringify(this.data);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(ACH_STORAGE_KEY, serialized);
        return;
      }
    } catch {
      // fallback
    }
    memoryAchStore.set(ACH_STORAGE_KEY, serialized);
  }

  increment(key: keyof AchievementStats, amount = 1): AchievementDef[] {
    this.data.stats[key] = (this.data.stats[key] ?? 0) + amount;
    return this.evaluateUnlocks();
  }

  setMax(key: keyof AchievementStats, value: number): AchievementDef[] {
    if (value > (this.data.stats[key] ?? 0)) {
      this.data.stats[key] = value;
      return this.evaluateUnlocks();
    }
    return [];
  }

  syncFromSave(): AchievementDef[] {
    const save = saveManager.getData();
    const completedCount = Object.keys(save.levelStars).length;
    const threeStarCount = Object.values(save.levelStars).filter((s) => s >= 3).length;
    this.data.stats.levelsCompleted = Math.max(this.data.stats.levelsCompleted, completedCount);
    this.data.stats.threeStarLevels = Math.max(this.data.stats.threeStarLevels, threeStarCount);
    this.data.stats.decorUnlocked = Math.max(this.data.stats.decorUnlocked, save.roomDecorUnlocked.length);
    this.data.stats.plushiesDiscovered = Math.max(this.data.stats.plushiesDiscovered, save.discovered.length);
    return this.evaluateUnlocks();
  }

  evaluateUnlocks(): AchievementDef[] {
    const newlyUnlocked: AchievementDef[] = [];
    const now = Date.now();

    for (const def of ACHIEVEMENTS_CATALOG) {
      if (this.data.unlockedAt[def.id]) continue;
      const val = this.data.stats[def.statKey] ?? 0;
      if (val >= def.target) {
        this.data.unlockedAt[def.id] = now;
        newlyUnlocked.push(def);
      }
    }

    this.save();
    if (newlyUnlocked.length > 0) {
      for (const ach of newlyUnlocked) {
        this.enqueueToast(ach);
      }
    }
    return newlyUnlocked;
  }

  claimReward(id: string): { ok: boolean; tokens: number } {
    const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
    if (!def) return { ok: false, tokens: 0 };
    if (!this.data.unlockedAt[id] || this.data.claimedIds.includes(id)) {
      return { ok: false, tokens: 0 };
    }
    this.data.claimedIds.push(id);
    saveManager.getData().tokens += def.rewardTokens;
    saveManager.save();
    this.save();
    return { ok: true, tokens: def.rewardTokens };
  }

  claimAllRewards(): number {
    let total = 0;
    for (const def of ACHIEVEMENTS_CATALOG) {
      if (this.data.unlockedAt[def.id] && !this.data.claimedIds.includes(def.id)) {
        this.data.claimedIds.push(def.id);
        total += def.rewardTokens;
      }
    }
    if (total > 0) {
      saveManager.getData().tokens += total;
      saveManager.save();
      this.save();
    }
    return total;
  }

  getUnclaimedCount(): number {
    return ACHIEVEMENTS_CATALOG.filter(
      (a) => Boolean(this.data.unlockedAt[a.id]) && !this.data.claimedIds.includes(a.id)
    ).length;
  }

  private enqueueToast(ach: AchievementDef): void {
    if (typeof document === 'undefined') return;
    this.toastQueue.push(ach);
    if (!this.toastShowing) {
      this.showNextToast();
    }
  }

  private showNextToast(): void {
    if (typeof document === 'undefined') return;
    const next = this.toastQueue.shift();
    if (!next) {
      this.toastShowing = false;
      return;
    }
    this.toastShowing = true;
    audioManager.playSfx('unlock');

    let el = document.getElementById('achievement-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'achievement-toast';
      el.className = 'achievement-toast';
      document.body.appendChild(el);
    }
    el.innerHTML = `
      <span class="ach-toast-icon">${next.icon}</span>
      <div>
        <div class="ach-toast-title">🏅 Achievement Unlocked!</div>
        <div class="ach-toast-sub">${next.title} (+${next.rewardTokens}★)</div>
      </div>
    `;
    el.classList.add('visible');

    window.setTimeout(() => {
      el?.classList.remove('visible');
      window.setTimeout(() => this.showNextToast(), 260);
    }, 2600);
  }
}

export const achievementTracker = new AchievementTracker();
