import { CustomLevelDraft } from './types';

const CUSTOM_LEVELS_KEY = 'plushie_pals_custom_levels_v1';
const memoryCustomLevels = new Map<string, string>();

export function createStarterDraft(id?: string): CustomLevelDraft {
  return {
    id: id ?? `custom_${Date.now().toString(36)}`,
    title: 'My Cozy Sorting Box',
    maxMoves: 16,
    families: ['teddy', 'bunny', 'panda'],
    baskets: [
      { kind: 'normal', items: [{ family: 'teddy', stage: 1 }, { family: 'teddy', stage: 1 }] },
      { kind: 'normal', items: [] },
      { kind: 'golden', goldenBonus: 12, items: [] },
      { kind: 'normal', items: [{ family: 'bunny', stage: 1 }] },
      { kind: 'icy', iceLayers: 1, items: [] }
    ],
    supplyOrder: [
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'panda', stage: 1 },
      { family: 'panda', stage: 1 },
      { family: 'panda', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 }
    ],
    objectives: [
      { family: 'teddy', stage: 2, target: 1 },
      { family: 'bunny', stage: 2, target: 1 }
    ],
    updatedAt: Date.now()
  };
}

export function loadCustomLevels(): CustomLevelDraft[] {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(CUSTOM_LEVELS_KEY)
        : memoryCustomLevels.get(CUSTOM_LEVELS_KEY) ?? null;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CustomLevelDraft[]) : [];
  } catch {
    return [];
  }
}

export function persistCustomLevels(levels: CustomLevelDraft[]): void {
  const serialized = JSON.stringify(levels);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CUSTOM_LEVELS_KEY, serialized);
      return;
    }
  } catch {
    // fallback
  }
  memoryCustomLevels.set(CUSTOM_LEVELS_KEY, serialized);
}

export function saveCustomLevel(draft: CustomLevelDraft): CustomLevelDraft[] {
  const list = loadCustomLevels();
  const updated: CustomLevelDraft = { ...structuredClone(draft), updatedAt: Date.now() };
  const idx = list.findIndex((l) => l.id === updated.id);
  if (idx >= 0) {
    list[idx] = updated;
  } else {
    list.unshift(updated);
  }
  persistCustomLevels(list);
  return list;
}

export function deleteCustomLevel(id: string): CustomLevelDraft[] {
  const next = loadCustomLevels().filter((l) => l.id !== id);
  persistCustomLevels(next);
  return next;
}
