import { AbilityId, LevelConfig, SaveData } from './types';
import { isValidFamilyId } from './data/plushies';
import { ABILITY_ORDER } from './data/abilities';
import { ALL_ROOM_DECORATIONS } from './data/room';
import { LEVELS } from './data/levels';

export const SAVE_KEY = 'plushie_pals_save_v1';
export const MAX_LEVEL = LEVELS.length;

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 2,
  highestUnlockedLevel: 1,
  currentLevel: 1,
  tokens: 50,
  discovered: ['teddy_1'],
  levelStars: {},
  unlockedAbilities: [],
  upgradedAbilities: [],
  roomDecorUnlocked: ['shelf'],
  roomDecorPlaced: ['shelf'],
  roomPlushieSlots: ['teddy_1', null, null, null, null],
  grandTrophyUnlocked: false,
  boosters: {
    undo: 5,
    shuffle: 5,
    extraBasket: 3
  },
  settings: {
    musicVolume: 0.65,
    sfxVolume: 0.85,
    reducedMotion: false
  }
};

const memoryFallback = new Map<string, string>();

function readLocalFallback(): unknown {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    }
  } catch {
    // fall through to in-memory map
  }
  const raw = memoryFallback.get(SAVE_KEY);
  return raw ? JSON.parse(raw) : null;
}

function writeLocalFallback(data: SaveData): void {
  const serialized = JSON.stringify(data);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SAVE_KEY, serialized);
      return;
    }
  } catch {
    // fall through to in-memory map
  }
  memoryFallback.set(SAVE_KEY, serialized);
}

export function isValidPlushieKey(key: unknown): key is string {
  if (typeof key !== 'string') return false;
  const parts = key.split('_');
  if (parts.length !== 2) return false;
  const stage = Number(parts[1]);
  return isValidFamilyId(parts[0]) && stage >= 1 && stage <= 4;
}

export function hydrateSave(raw: unknown): SaveData {
  const base: SaveData = structuredClone(DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<SaveData>;

  const highest = Number.isFinite(r.highestUnlockedLevel)
    ? Math.max(1, Math.min(MAX_LEVEL, Math.floor(r.highestUnlockedLevel!)))
    : base.highestUnlockedLevel;
  const current = Number.isFinite(r.currentLevel)
    ? Math.max(1, Math.min(MAX_LEVEL, Math.floor(r.currentLevel!)))
    : base.currentLevel;

  const discovered = Array.isArray(r.discovered)
    ? Array.from(new Set(r.discovered.filter(isValidPlushieKey)))
    : [...base.discovered];
  if (discovered.length === 0) discovered.push('teddy_1');

  const levelStars: Record<number, number> = {};
  if (r.levelStars && typeof r.levelStars === 'object') {
    for (const [k, v] of Object.entries(r.levelStars)) {
      const lv = Number(k);
      if (lv >= 1 && lv <= MAX_LEVEL && Number.isFinite(v)) {
        levelStars[lv] = Math.max(1, Math.min(3, Math.floor(v)));
      }
    }
  }

  const validAbility = (a: unknown): a is AbilityId =>
    typeof a === 'string' && (ABILITY_ORDER as string[]).includes(a);

  const unlockedAbilities = Array.isArray(r.unlockedAbilities)
    ? Array.from(new Set(r.unlockedAbilities.filter(validAbility)))
    : [];
  const upgradedAbilities = Array.isArray(r.upgradedAbilities)
    ? Array.from(new Set(r.upgradedAbilities.filter(validAbility)))
    : [];

  const roomDecorUnlocked = Array.isArray(r.roomDecorUnlocked)
    ? Array.from(new Set(['shelf', ...r.roomDecorUnlocked.filter((x): x is string => typeof x === 'string')]))
    : [...base.roomDecorUnlocked];

  const roomDecorPlaced = Array.isArray(r.roomDecorPlaced)
    ? Array.from(new Set(r.roomDecorPlaced.filter((x): x is string => typeof x === 'string' && roomDecorUnlocked.includes(x))))
    : [...base.roomDecorPlaced];

  const roomPlushieSlots: (string | null)[] = Array(5).fill(null);
  if (Array.isArray(r.roomPlushieSlots)) {
    for (let i = 0; i < 5; i++) {
      const v = r.roomPlushieSlots[i];
      roomPlushieSlots[i] = isValidPlushieKey(v) ? v : null;
    }
  } else {
    roomPlushieSlots[0] = discovered[0] ?? 'teddy_1';
  }

  const boosters = r.boosters && typeof r.boosters === 'object' ? r.boosters : base.boosters;
  const settings = r.settings && typeof r.settings === 'object' ? r.settings : base.settings;

  return {
    schemaVersion: 2,
    highestUnlockedLevel: highest,
    currentLevel: current,
    tokens: Number.isFinite(r.tokens) ? Math.max(0, Math.floor(r.tokens!)) : base.tokens,
    discovered,
    levelStars,
    unlockedAbilities,
    upgradedAbilities,
    roomDecorUnlocked,
    roomDecorPlaced,
    roomPlushieSlots,
    grandTrophyUnlocked: Boolean(r.grandTrophyUnlocked),
    boosters: {
      undo: Number.isFinite(boosters.undo) ? Math.max(0, Math.floor(boosters.undo)) : base.boosters.undo,
      shuffle: Number.isFinite(boosters.shuffle) ? Math.max(0, Math.floor(boosters.shuffle)) : base.boosters.shuffle,
      extraBasket: Number.isFinite(boosters.extraBasket)
        ? Math.max(0, Math.floor(boosters.extraBasket))
        : base.boosters.extraBasket
    },
    settings: {
      musicVolume: Number.isFinite(settings.musicVolume)
        ? Math.max(0, Math.min(1, settings.musicVolume))
        : base.settings.musicVolume,
      sfxVolume: Number.isFinite(settings.sfxVolume)
        ? Math.max(0, Math.min(1, settings.sfxVolume))
        : base.settings.sfxVolume,
      reducedMotion: Boolean(settings.reducedMotion)
    }
  };
}

export class SaveManager {
  private data: SaveData = structuredClone(DEFAULT_SAVE);
  private hydrated = false;

  getData(): SaveData {
    return this.data;
  }

  resetForTest(): void {
    this.data = structuredClone(DEFAULT_SAVE);
    this.hydrated = false;
  }

  async hydrate(): Promise<SaveData> {
    if (this.hydrated) return this.data;
    this.hydrated = true;

    const storage = typeof window !== 'undefined' ? window.pillowfort?.storage : undefined;
    if (storage) {
      try {
        const loaded = await Promise.race([
          storage.get<SaveData>(SAVE_KEY, null as unknown as SaveData),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 600))
        ]);
        this.data = hydrateSave(loaded);
        storage.onAutoSave?.(() => ({ [SAVE_KEY]: this.data }), { intervalMs: 12000 });
        return this.data;
      } catch {
        this.data = hydrateSave(readLocalFallback());
        return this.data;
      }
    }

    this.data = hydrateSave(readLocalFallback());
    return this.data;
  }

  save(): void {
    const storage = typeof window !== 'undefined' ? window.pillowfort?.storage : undefined;
    if (storage) {
      storage.set(SAVE_KEY, this.data).catch(() => writeLocalFallback(this.data));
    } else {
      writeLocalFallback(this.data);
    }
  }

  discover(key: string): boolean {
    if (!isValidPlushieKey(key)) return false;
    if (!this.data.discovered.includes(key)) {
      this.data.discovered.push(key);
      this.save();
      return true;
    }
    return false;
  }

  recordLevelStars(levelNum: number, stars: number): void {
    const clamped = Math.max(1, Math.min(3, Math.floor(stars)));
    const prev = this.data.levelStars[levelNum] ?? 0;
    if (clamped > prev) {
      this.data.levelStars[levelNum] = clamped;
      this.save();
    }
  }

  recordLevelCompletion(
    config: Pick<LevelConfig, 'level' | 'rewardTokens' | 'abilityMilestone' | 'rewardDecorId' | 'isFinale'>,
    stars: number
  ): void {
    this.data.tokens += Math.max(0, Math.floor(config.rewardTokens));
    this.recordLevelStars(config.level, stars);

    if (config.level >= this.data.highestUnlockedLevel && config.level < MAX_LEVEL) {
      this.data.highestUnlockedLevel = config.level + 1;
    }

    if (config.abilityMilestone) {
      this.unlockAbility(config.abilityMilestone.abilityId, config.abilityMilestone.isUpgrade);
    }

    if (config.rewardDecorId) {
      this.unlockDecor(config.rewardDecorId, true);
    }

    if (config.isFinale) {
      this.data.grandTrophyUnlocked = true;
      this.unlockDecor('grand_trophy', true);
      this.unlockDecor('party_arch', true);
    }

    this.save();
  }

  unlockAbility(id: AbilityId, isUpgrade: boolean): boolean {
    if (isUpgrade) {
      if (!this.data.unlockedAbilities.includes(id)) {
        this.data.unlockedAbilities.push(id);
      }
      if (!this.data.upgradedAbilities.includes(id)) {
        this.data.upgradedAbilities.push(id);
        this.save();
        return true;
      }
      return false;
    } else {
      if (!this.data.unlockedAbilities.includes(id)) {
        this.data.unlockedAbilities.push(id);
        this.save();
        return true;
      }
      return false;
    }
  }

  unlockDecor(decorId: string, autoPlace = true): boolean {
    let changed = false;
    if (!this.data.roomDecorUnlocked.includes(decorId)) {
      this.data.roomDecorUnlocked.push(decorId);
      changed = true;
    }
    if (autoPlace && !this.data.roomDecorPlaced.includes(decorId)) {
      this.data.roomDecorPlaced.push(decorId);
      changed = true;
    }
    if (changed) this.save();
    return changed;
  }

  purchaseDecor(decorId: string): { ok: boolean; reason?: string; shortfall?: number } {
    const item = ALL_ROOM_DECORATIONS.find((d) => d.id === decorId);
    if (!item) return { ok: false, reason: 'Unknown decoration' };
    if (this.data.roomDecorUnlocked.includes(decorId)) {
      return { ok: false, reason: 'Already unlocked' };
    }
    if (item.specialUnlock) {
      return { ok: false, reason: item.specialUnlock };
    }
    if (this.data.tokens < item.cost) {
      return { ok: false, reason: 'Not enough tokens', shortfall: item.cost - this.data.tokens };
    }
    this.data.tokens -= item.cost;
    this.unlockDecor(decorId, true);
    return { ok: true };
  }

  toggleDecorPlacement(decorId: string): { ok: boolean; placed: boolean } {
    if (!this.data.roomDecorUnlocked.includes(decorId)) {
      return { ok: false, placed: false };
    }
    const isPlaced = this.data.roomDecorPlaced.includes(decorId);
    if (isPlaced) {
      this.data.roomDecorPlaced = this.data.roomDecorPlaced.filter((id) => id !== decorId);
      this.save();
      return { ok: true, placed: false };
    }
    this.data.roomDecorPlaced.push(decorId);
    this.save();
    return { ok: true, placed: true };
  }

  placeRoomPlushie(spotIdx: number, key: string | null): boolean {
    if (spotIdx < 0 || spotIdx >= this.data.roomPlushieSlots.length) return false;
    if (key === null) {
      this.data.roomPlushieSlots[spotIdx] = null;
      this.save();
      return true;
    }
    if (!isValidPlushieKey(key) || !this.data.discovered.includes(key)) {
      return false;
    }
    this.data.roomPlushieSlots[spotIdx] = key;
    this.save();
    return true;
  }
}

export const saveManager = new SaveManager();
