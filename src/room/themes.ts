import { RoomDecorDef } from '../types';

export interface RoomThemeDef {
  id: string;
  name: string;
  icon: string;
  cost: number;
  description: string;
  overlayGradient: string;
  borderColor: string;
  filterCss: string;
  accentColor: string;
}

export const ROOM_THEMES: RoomThemeDef[] = [
  {
    id: 'pastel_nursery',
    name: 'Pastel Nursery',
    icon: '🌸',
    cost: 0,
    description: 'Warm sunlit butter-yellow and rose playroom.',
    overlayGradient: 'linear-gradient(180deg, rgba(255,244,250,0.06) 0%, rgba(255,224,236,0.12) 100%)',
    borderColor: '#d9b5ff',
    filterCss: 'none',
    accentColor: '#ff5c93'
  },
  {
    id: 'slumber_party',
    name: 'Starry Slumber',
    icon: '🌙',
    cost: 80,
    description: 'Dreamy twilight lavender glow for bedtime pajama parties!',
    overlayGradient: 'linear-gradient(180deg, rgba(46,28,92,0.34) 0%, rgba(108,74,168,0.22) 100%)',
    borderColor: '#8f6cff',
    filterCss: 'hue-rotate(-14deg) brightness(0.92)',
    accentColor: '#9c7aff'
  },
  {
    id: 'mint_sunroom',
    name: 'Mint Sunroom',
    icon: '🌿',
    cost: 90,
    description: 'Breezy mint-and-cream botanical conservatory.',
    overlayGradient: 'linear-gradient(180deg, rgba(168,245,212,0.22) 0%, rgba(235,255,245,0.16) 100%)',
    borderColor: '#4ad49e',
    filterCss: 'hue-rotate(18deg) saturate(1.06)',
    accentColor: '#2ec98b'
  },
  {
    id: 'buttercream_bakery',
    name: 'Buttercream Loft',
    icon: '🧁',
    cost: 100,
    description: 'Warm honey-vanilla glow with strawberry frosting trim.',
    overlayGradient: 'linear-gradient(180deg, rgba(255,232,168,0.26) 0%, rgba(255,198,218,0.18) 100%)',
    borderColor: '#ffb84d',
    filterCss: 'sepia(0.12) saturate(1.14)',
    accentColor: '#f0a800'
  },
  {
    id: 'sky_cloud_attic',
    name: 'Cloud Nine Attic',
    icon: '☁️',
    cost: 110,
    description: 'Airy baby-blue sky loft floating among fluffy pillows.',
    overlayGradient: 'linear-gradient(180deg, rgba(154,218,255,0.28) 0%, rgba(242,248,255,0.16) 100%)',
    borderColor: '#5cb8ff',
    filterCss: 'hue-rotate(-8deg) brightness(1.03)',
    accentColor: '#3898ff'
  },
  {
    id: 'music_box_velvet',
    name: 'Velvet Music Box',
    icon: '🎶',
    cost: 140,
    description: 'Enchanted midnight-berry parlor with golden starlight.',
    overlayGradient: 'linear-gradient(180deg, rgba(72,26,84,0.36) 0%, rgba(255,168,208,0.18) 100%)',
    borderColor: '#ff7eb3',
    filterCss: 'contrast(1.05) saturate(1.1)',
    accentColor: '#ff4f8b'
  }
];

export const EXPANDED_ROOM_DECOR: RoomDecorDef[] = [
  {
    id: 'rainbow_shelf',
    name: 'Rainbow Display Shelf',
    category: 'Plushie Shelves',
    cost: 70,
    icon: '🌈',
    description: 'A pastel arched wall shelf that adds extra sparkle behind your plushies.',
    defaultLeftPct: 50,
    defaultTopPct: 30
  },
  {
    id: 'plush_hammock',
    name: 'Corner Plush Hammock',
    category: 'Plushie Shelves',
    cost: 85,
    icon: '🕸️',
    description: 'A woven macrame net slung across the corner for sleepy plushies.',
    defaultLeftPct: 84,
    defaultTopPct: 36
  },
  {
    id: 'tea_table',
    name: 'Pastel Tea Table',
    category: 'Furniture',
    cost: 90,
    icon: '🫖',
    description: 'A tiny round table set with porcelain teacups and frosted cupcakes.',
    defaultLeftPct: 52,
    defaultTopPct: 68
  },
  {
    id: 'beanbag_chair',
    name: 'Fleece Beanbag',
    category: 'Furniture',
    cost: 65,
    icon: '🪑',
    description: 'A giant squishy lavender beanbag cushion for afternoon reading.',
    defaultLeftPct: 18,
    defaultTopPct: 74
  },
  {
    id: 'star_mobile',
    name: 'Twinkle Star Mobile',
    category: 'Ceiling Decor',
    cost: 55,
    icon: '🎐',
    description: 'Felt stars and crescent moons gently spinning above the playroom.',
    defaultLeftPct: 30,
    defaultTopPct: 14
  },
  {
    id: 'moon_nightlight',
    name: 'Crescent Nightlight',
    category: 'Lighting',
    cost: 80,
    icon: '🌜',
    description: 'A soft warm butter-yellow moon lamp for cozy slumber parties.',
    defaultLeftPct: 72,
    defaultTopPct: 54
  },
  {
    id: 'snow_globe',
    name: 'Frosty Panda Globe',
    category: 'Collectible Decor',
    cost: 75,
    icon: '🔮',
    description: 'A shimmering snow globe featuring tiny stitched snowflakes.',
    defaultLeftPct: 26,
    defaultTopPct: 44
  },
  {
    id: 'music_box',
    name: 'Golden Music Box',
    category: 'Collectible Decor',
    cost: 120,
    icon: '🎼',
    description: 'An heirloom wind-up music box that chimes soothing nursery melodies.',
    defaultLeftPct: 64,
    defaultTopPct: 62
  }
];

export interface SnapPoint {
  id: string;
  label: string;
  leftPct: number;
  topPct: number;
}

export const ROOM_SNAP_POINTS: SnapPoint[] = [
  { id: 'shelf_left', label: 'Left Shelf', leftPct: 60, topPct: 16 },
  { id: 'shelf_right', label: 'Right Shelf', leftPct: 79, topPct: 16 },
  { id: 'upper_left', label: 'Top Wall Left', leftPct: 22, topPct: 20 },
  { id: 'mid_shelf', label: 'Center Wall', leftPct: 48, topPct: 34 },
  { id: 'window_sill', label: 'Window Sill', leftPct: 26, topPct: 50 },
  { id: 'hammock', label: 'Right Corner', leftPct: 82, topPct: 44 },
  { id: 'left_floor', label: 'Left Floor', leftPct: 22, topPct: 78 },
  { id: 'center_floor', label: 'Center Rug', leftPct: 50, topPct: 81 },
  { id: 'right_floor', label: 'Cozy Corner', leftPct: 79, topPct: 79 }
];

export function getRoomThemeById(id: string): RoomThemeDef {
  return ROOM_THEMES.find((t) => t.id === id) ?? ROOM_THEMES[0];
}
