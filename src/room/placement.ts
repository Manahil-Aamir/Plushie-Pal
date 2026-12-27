import { ROOM_PLUSHIE_SPOTS } from '../data/room';
import { ROOM_SNAP_POINTS, ROOM_THEMES, SnapPoint } from './themes';

export interface RoomPoint {
  leftPct: number;
  topPct: number;
}

export interface RoomCustomizationData {
  activeThemeId: string;
  unlockedThemeIds: string[];
  plushiePositions: Record<number, RoomPoint>;
  decorPositions: Record<string, RoomPoint>;
}

const ROOM_CUSTOM_KEY = 'plushie_pals_room_custom_v1';
const memoryRoomStore = new Map<string, string>();

export const SNAP_RADIUS_PCT = 10;

export function clampRoomPoint(leftPct: number, topPct: number): RoomPoint {
  return {
    leftPct: Math.max(10, Math.min(90, Math.round(leftPct * 10) / 10)),
    topPct: Math.max(12, Math.min(88, Math.round(topPct * 10) / 10))
  };
}

/**
 * Snaps a dragged room coordinate to the nearest predefined cozy snap point if within `SNAP_RADIUS_PCT`,
 * otherwise clamps it cleanly inside the room stage bounds.
 */
export function snapRoomCoordinate(
  leftPct: number,
  topPct: number,
  snapPoints: SnapPoint[] = ROOM_SNAP_POINTS
): { point: RoomPoint; snappedTo: SnapPoint | null } {
  const clamped = clampRoomPoint(leftPct, topPct);
  let nearest: SnapPoint | null = null;
  let nearestDist = Infinity;

  for (const sp of snapPoints) {
    const dx = sp.leftPct - clamped.leftPct;
    const dy = sp.topPct - clamped.topPct;
    const dist = Math.hypot(dx, dy);
    if (dist <= SNAP_RADIUS_PCT && dist < nearestDist) {
      nearestDist = dist;
      nearest = sp;
    }
  }

  if (nearest) {
    return {
      point: { leftPct: nearest.leftPct, topPct: nearest.topPct },
      snappedTo: nearest
    };
  }
  return { point: clamped, snappedTo: null };
}

export function loadRoomCustomization(): RoomCustomizationData {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(ROOM_CUSTOM_KEY)
        : memoryRoomStore.get(ROOM_CUSTOM_KEY) ?? null;
    if (!raw) {
      return {
        activeThemeId: 'pastel_nursery',
        unlockedThemeIds: ['pastel_nursery'],
        plushiePositions: {},
        decorPositions: {}
      };
    }
    const p = JSON.parse(raw) as Partial<RoomCustomizationData>;
    const unlocked = Array.isArray(p.unlockedThemeIds)
      ? Array.from(new Set(['pastel_nursery', ...p.unlockedThemeIds]))
      : ['pastel_nursery'];
    const active =
      typeof p.activeThemeId === 'string' && unlocked.includes(p.activeThemeId)
        ? p.activeThemeId
        : 'pastel_nursery';
    return {
      activeThemeId: active,
      unlockedThemeIds: unlocked,
      plushiePositions: p.plushiePositions && typeof p.plushiePositions === 'object' ? { ...p.plushiePositions } : {},
      decorPositions: p.decorPositions && typeof p.decorPositions === 'object' ? { ...p.decorPositions } : {}
    };
  } catch {
    return {
      activeThemeId: 'pastel_nursery',
      unlockedThemeIds: ['pastel_nursery'],
      plushiePositions: {},
      decorPositions: {}
    };
  }
}

export function saveRoomCustomization(data: RoomCustomizationData): void {
  const serialized = JSON.stringify(data);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ROOM_CUSTOM_KEY, serialized);
      return;
    }
  } catch {
    // fallback
  }
  memoryRoomStore.set(ROOM_CUSTOM_KEY, serialized);
}

export function getPlushieSpotCoords(spotId: number, custom: RoomCustomizationData): RoomPoint {
  const override = custom.plushiePositions[spotId];
  if (override) return clampRoomPoint(override.leftPct, override.topPct);
  const def = ROOM_PLUSHIE_SPOTS.find((s) => s.id === spotId) ?? ROOM_PLUSHIE_SPOTS[0];
  return { leftPct: def.leftPct, topPct: def.topPct };
}

export function setPlushieSpotPosition(
  spotId: number,
  leftPct: number,
  topPct: number
): { point: RoomPoint; snappedLabel: string | null } {
  const custom = loadRoomCustomization();
  const { point, snappedTo } = snapRoomCoordinate(leftPct, topPct);
  custom.plushiePositions[spotId] = point;
  saveRoomCustomization(custom);
  return { point, snappedLabel: snappedTo?.label ?? null };
}

export function setDecorCustomPosition(
  decorId: string,
  leftPct: number,
  topPct: number
): { point: RoomPoint; snappedLabel: string | null } {
  const custom = loadRoomCustomization();
  const { point, snappedTo } = snapRoomCoordinate(leftPct, topPct);
  custom.decorPositions[decorId] = point;
  saveRoomCustomization(custom);
  return { point, snappedLabel: snappedTo?.label ?? null };
}

export function unlockOrSelectTheme(
  themeId: string,
  currentTokens: number
): { ok: boolean; costSpent: number; reason?: string; data: RoomCustomizationData } {
  const custom = loadRoomCustomization();
  const theme = ROOM_THEMES.find((t) => t.id === themeId);
  if (!theme) return { ok: false, costSpent: 0, reason: 'Unknown theme', data: custom };

  if (custom.unlockedThemeIds.includes(themeId)) {
    custom.activeThemeId = themeId;
    saveRoomCustomization(custom);
    return { ok: true, costSpent: 0, data: custom };
  }

  if (currentTokens < theme.cost) {
    return {
      ok: false,
      costSpent: 0,
      reason: `Need ${theme.cost - currentTokens} more ★ Tokens!`,
      data: custom
    };
  }

  custom.unlockedThemeIds.push(themeId);
  custom.activeThemeId = themeId;
  saveRoomCustomization(custom);
  return { ok: true, costSpent: theme.cost, data: custom };
}
