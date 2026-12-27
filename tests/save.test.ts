import { afterEach, describe, expect, it } from 'vitest';
import { getLevelConfig } from '../src/data/levels';
import { ALL_STAGES, FAMILY_ORDER, TOTAL_COLLECTIBLES, plushieKey } from '../src/data/plushies';
import { ROOM_DECORATIONS, ROOM_PLUSHIE_SPOTS } from '../src/data/room';
import {
  DEFAULT_SAVE,
  MAX_LEVEL,
  SAVE_KEY,
  SaveManager,
  hydrateSave,
  isValidPlushieKey
} from '../src/platform';
import { SaveData } from '../src/types';

function createMockLocalStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    _store: store
  };
}

const originalWindow = (globalThis as Record<string, unknown>).window;

afterEach(() => {
  if (originalWindow === undefined) {
    delete (globalThis as Record<string, unknown>).window;
  } else {
    (globalThis as Record<string, unknown>).window = originalWindow;
  }
});

describe('Save System, Migration, Collection Book & Cozy Room', () => {
  it('saves and loads state round-trip through localStorage and pillowfort.storage', async () => {
    const ls = createMockLocalStorage();
    (globalThis as Record<string, unknown>).window = { localStorage: ls };

    const writer = new SaveManager();
    await writer.hydrate();
    writer.getData().tokens = 180;
    writer.getData().highestUnlockedLevel = 14;
    writer.discover('bunny_2');
    writer.recordLevelStars(3, 3);
    writer.save();

    expect(ls._store.has(SAVE_KEY)).toBe(true);

    const reader = new SaveManager();
    const loaded = await reader.hydrate();
    expect(loaded.tokens).toBe(180);
    expect(loaded.highestUnlockedLevel).toBe(14);
    expect(loaded.discovered).toContain('bunny_2');
    expect(loaded.levelStars[3]).toBe(3);

    // Also verify window.pillowfort.storage integration
    const hostStore = new Map<string, unknown>();
    let autoSaveRegistered = false;
    (globalThis as Record<string, unknown>).window = {
      localStorage: createMockLocalStorage(),
      pillowfort: {
        storage: {
          get: async (key: string) => hostStore.get(key) ?? null,
          set: async (key: string, val: unknown) => {
            hostStore.set(key, structuredClone(val));
          },
          onAutoSave: () => {
            autoSaveRegistered = true;
          }
        }
      }
    };

    const hostWriter = new SaveManager();
    await hostWriter.hydrate();
    expect(autoSaveRegistered).toBe(true);
    hostWriter.getData().tokens = 320;
    hostWriter.save();

    const hostReader = new SaveManager();
    const hostLoaded = await hostReader.hydrate();
    expect(hostLoaded.tokens).toBe(320);
  });

  it('migrates legacy v1/partial/corrupt saves cleanly with clamping and sanitization', () => {
    // Null / invalid input -> defaults
    expect(hydrateSave(null)).toEqual(DEFAULT_SAVE);
    expect(hydrateSave('corrupt')).toEqual(DEFAULT_SAVE);

    // Legacy v1 save missing newer fields + containing out-of-range/invalid values
    const legacyRaw = {
      schemaVersion: 1,
      highestUnlockedLevel: 999,
      currentLevel: -5,
      tokens: -40,
      discovered: ['teddy_1', 'teddy_1', 'dragon_2', 'bunny_5', 'frog_3'],
      levelStars: { 1: 5, 2: 0, 199: 3, 12: 2.9 },
      unlockedAbilities: ['hug', 'hug', 'laser_beam'],
      upgradedAbilities: ['swap', 'invalid'],
      roomDecorUnlocked: ['rug'], // missing default 'shelf'
      roomDecorPlaced: ['rug', 'bed'], // 'bed' not unlocked -> should be stripped
      roomPlushieSlots: ['frog_3', 'invalid_9', null], // shorter than 5
      boosters: { undo: -2, shuffle: 4.8 },
      settings: { musicVolume: 2.5, sfxVolume: -1, reducedMotion: 1 }
    };

    const migrated: SaveData = hydrateSave(legacyRaw);
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.highestUnlockedLevel).toBe(MAX_LEVEL);
    expect(migrated.currentLevel).toBe(1);
    expect(migrated.tokens).toBe(0);
    expect(migrated.discovered).toEqual(['teddy_1', 'frog_3']);
    expect(migrated.levelStars).toEqual({ 1: 3, 2: 1, 12: 2 });
    expect(migrated.unlockedAbilities).toEqual(['hug']);
    expect(migrated.upgradedAbilities).toEqual(['swap']);
    expect(migrated.roomDecorUnlocked).toEqual(['shelf', 'rug']);
    expect(migrated.roomDecorPlaced).toEqual(['rug']);
    expect(migrated.roomPlushieSlots).toEqual(['frog_3', null, null, null, null]);
    expect(migrated.boosters).toEqual({ undo: 0, shuffle: 4, extraBasket: DEFAULT_SAVE.boosters.extraBasket });
    expect(migrated.settings).toEqual({ musicVolume: 1, sfxVolume: 0, reducedMotion: true });
  });

  it('tracks all 20 Collection Book entries (5 families x 4 stages) without duplicates or invalid keys', () => {
    expect(TOTAL_COLLECTIBLES).toBe(20);
    expect(FAMILY_ORDER).toHaveLength(5);
    expect(ALL_STAGES).toHaveLength(4);

    const mgr = new SaveManager();
    // Default save starts with teddy_1
    expect(mgr.getData().discovered).toEqual(['teddy_1']);

    // Rejects invalid keys
    expect(isValidPlushieKey('unicorn_1')).toBe(false);
    expect(isValidPlushieKey('teddy_5')).toBe(false);
    expect(isValidPlushieKey('teddy_0')).toBe(false);
    expect(mgr.discover('unicorn_1')).toBe(false);
    expect(mgr.discover('teddy_5')).toBe(false);

    // Duplicate discovery returns false
    expect(mgr.discover('teddy_1')).toBe(false);

    // Discover all 20 entries
    let newlyDiscovered = 0;
    for (const fam of FAMILY_ORDER) {
      for (const st of ALL_STAGES) {
        if (mgr.discover(plushieKey(fam, st))) {
          newlyDiscovered++;
        }
      }
    }
    expect(newlyDiscovered).toBe(19);
    expect(mgr.getData().discovered).toHaveLength(TOTAL_COLLECTIBLES);
  });

  it('handles Cozy Room token spending, decor toggling, special rewards, and plushie spot placement', () => {
    const mgr = new SaveManager();
    expect(ROOM_PLUSHIE_SPOTS).toHaveLength(5);
    expect(mgr.getData().tokens).toBe(50);

    // Can afford 'rug' (cost 40)
    const rugCost = ROOM_DECORATIONS.find((d) => d.id === 'rug')!.cost;
    expect(rugCost).toBe(40);
    const buyRug = mgr.purchaseDecor('rug');
    expect(buyRug.ok).toBe(true);
    expect(mgr.getData().tokens).toBe(10);
    expect(mgr.getData().roomDecorUnlocked).toContain('rug');
    expect(mgr.getData().roomDecorPlaced).toContain('rug');

    // Cannot buy 'rug' again
    expect(mgr.purchaseDecor('rug').ok).toBe(false);

    // Cannot afford 'fairy_lights' (cost 55) with 10 tokens
    const buyLights = mgr.purchaseDecor('fairy_lights');
    expect(buyLights.ok).toBe(false);
    expect(buyLights.shortfall).toBe(45);
    expect(mgr.getData().tokens).toBe(10);

    // Cannot purchase special-unlock decor with tokens even when rich
    mgr.getData().tokens = 999;
    expect(mgr.purchaseDecor('friendship_banner').ok).toBe(false);
    expect(mgr.purchaseDecor('grand_trophy').ok).toBe(false);

    // Toggle placement hides and re-places owned decor; rejects unowned decor
    expect(mgr.toggleDecorPlacement('rug')).toEqual({ ok: true, placed: false });
    expect(mgr.getData().roomDecorPlaced).not.toContain('rug');
    expect(mgr.toggleDecorPlacement('rug')).toEqual({ ok: true, placed: true });
    expect(mgr.getData().roomDecorPlaced).toContain('rug');
    expect(mgr.toggleDecorPlacement('bed')).toEqual({ ok: false, placed: false });

    // Plushie display placement: only discovered plushies can be placed in valid spots 0..4
    expect(mgr.placeRoomPlushie(1, 'bunny_2')).toBe(false); // not discovered yet
    mgr.discover('bunny_2');
    expect(mgr.placeRoomPlushie(1, 'bunny_2')).toBe(true);
    expect(mgr.getData().roomPlushieSlots[1]).toBe('bunny_2');
    expect(mgr.placeRoomPlushie(1, null)).toBe(true);
    expect(mgr.getData().roomPlushieSlots[1]).toBeNull();
    expect(mgr.placeRoomPlushie(9, 'bunny_2')).toBe(false);
  });

  it('persists level progress, best star ratings, ability milestones, and Level 35/50 finale rewards', () => {
    const mgr = new SaveManager();
    const lv1 = getLevelConfig(1);
    const startTokens = mgr.getData().tokens;

    // Complete Level 1 with 2 stars -> unlocks Level 2
    mgr.recordLevelCompletion(lv1, 2);
    expect(mgr.getData().highestUnlockedLevel).toBe(2);
    expect(mgr.getData().levelStars[1]).toBe(2);
    expect(mgr.getData().tokens).toBe(startTokens + lv1.rewardTokens);

    // Replay Level 1 with 1 star -> keeps higher 2-star record
    mgr.recordLevelStars(1, 1);
    expect(mgr.getData().levelStars[1]).toBe(2);

    // Replay Level 1 with 3 stars -> upgrades to 3 stars
    mgr.recordLevelStars(1, 3);
    expect(mgr.getData().levelStars[1]).toBe(3);

    // Complete Level 5 (Teddy Hug milestone)
    mgr.getData().highestUnlockedLevel = 5;
    mgr.recordLevelCompletion(getLevelConfig(5), 3);
    expect(mgr.getData().highestUnlockedLevel).toBe(6);
    expect(mgr.getData().unlockedAbilities).toContain('hug');

    // Complete Level 30 (Super Hug upgrade milestone)
    mgr.getData().highestUnlockedLevel = 30;
    mgr.recordLevelCompletion(getLevelConfig(30), 3);
    expect(mgr.getData().upgradedAbilities).toContain('hug');

    // Complete Level 35 (Friendship Bunting reward)
    mgr.getData().highestUnlockedLevel = 35;
    mgr.recordLevelCompletion(getLevelConfig(35), 3);
    expect(mgr.getData().roomDecorUnlocked).toContain('friendship_banner');

    // Complete Level 50 (Chapter 10 Finale: trophy + party arch, unlocks Level 51)
    mgr.getData().highestUnlockedLevel = 50;
    mgr.recordLevelCompletion(getLevelConfig(50), 3);
    expect(mgr.getData().highestUnlockedLevel).toBe(51);
    expect(mgr.getData().grandTrophyUnlocked).toBe(true);
    expect(mgr.getData().roomDecorUnlocked).toContain('grand_trophy');
    expect(mgr.getData().roomDecorUnlocked).toContain('party_arch');

    // Complete Level 100 (Centennial Finale: highestUnlockedLevel stays capped at MAX_LEVEL = 100)
    mgr.getData().highestUnlockedLevel = MAX_LEVEL;
    mgr.recordLevelCompletion(getLevelConfig(MAX_LEVEL), 3);
    expect(mgr.getData().highestUnlockedLevel).toBe(MAX_LEVEL);
    expect(MAX_LEVEL).toBe(100);
  });
});
