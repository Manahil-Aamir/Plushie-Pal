import { RoomPoint, loadRoomCustomization, saveRoomCustomization } from './placement';

export interface RoomLayoutPreset {
  id: string;
  name: string;
  icon: string;
  description: string;
  plushiePositions: Record<number, RoomPoint>;
  decorPositions: Record<string, RoomPoint>;
}

export const ROOM_LAYOUT_PRESETS: RoomLayoutPreset[] = [
  {
    id: 'layout_classic',
    name: 'Classic Nursery',
    icon: '🏡',
    description: 'Balanced shelves, window sill, and cozy floor spots.',
    plushiePositions: {
      0: { leftPct: 60, topPct: 16 },
      1: { leftPct: 79, topPct: 16 },
      2: { leftPct: 26, topPct: 50 },
      3: { leftPct: 50, topPct: 81 },
      4: { leftPct: 79, topPct: 79 }
    },
    decorPositions: {
      tea_table: { leftPct: 52, topPct: 68 },
      beanbag_chair: { leftPct: 18, topPct: 74 },
      star_mobile: { leftPct: 30, topPct: 14 },
      moon_nightlight: { leftPct: 72, topPct: 54 }
    }
  },
  {
    id: 'layout_slumber_circle',
    name: 'Slumber Circle',
    icon: '🌙',
    description: 'Gathers all 5 plushies around the center rug for a bedtime story!',
    plushiePositions: {
      0: { leftPct: 26, topPct: 76 },
      1: { leftPct: 40, topPct: 82 },
      2: { leftPct: 54, topPct: 82 },
      3: { leftPct: 68, topPct: 78 },
      4: { leftPct: 80, topPct: 72 }
    },
    decorPositions: {
      moon_nightlight: { leftPct: 50, topPct: 48 },
      star_mobile: { leftPct: 50, topPct: 16 },
      music_box: { leftPct: 22, topPct: 56 },
      tea_table: { leftPct: 78, topPct: 54 }
    }
  },
  {
    id: 'layout_shelf_gallery',
    name: 'Collector Shelf Gallery',
    icon: '✨',
    description: 'Showcases plushies across the upper shelves and window ledge.',
    plushiePositions: {
      0: { leftPct: 22, topPct: 20 },
      1: { leftPct: 48, topPct: 34 },
      2: { leftPct: 60, topPct: 16 },
      3: { leftPct: 79, topPct: 16 },
      4: { leftPct: 82, topPct: 44 }
    },
    decorPositions: {
      rainbow_shelf: { leftPct: 48, topPct: 28 },
      plush_hammock: { leftPct: 82, topPct: 38 },
      snow_globe: { leftPct: 26, topPct: 50 },
      beanbag_chair: { leftPct: 50, topPct: 78 }
    }
  }
];

export function applyRoomLayoutPreset(presetId: string): boolean {
  const preset = ROOM_LAYOUT_PRESETS.find((p) => p.id === presetId);
  if (!preset) return false;
  const custom = loadRoomCustomization();
  custom.plushiePositions = structuredClone(preset.plushiePositions);
  custom.decorPositions = { ...custom.decorPositions, ...structuredClone(preset.decorPositions) };
  saveRoomCustomization(custom);
  return true;
}
