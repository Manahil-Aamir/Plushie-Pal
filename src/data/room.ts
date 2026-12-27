import { RoomDecorDef } from '../types';

export const ROOM_DECORATIONS: RoomDecorDef[] = [
  {
    id: 'shelf',
    name: 'Cloud Plushie Shelf',
    category: 'Plushie Shelves',
    cost: 0,
    icon: '☁️',
    description: 'A cozy wooden wall shelf for showing off your favorite plushies.'
  },
  {
    id: 'rug',
    name: 'Fluffy Pastel Rug',
    category: 'Rugs',
    cost: 40,
    icon: '🧶',
    description: 'A soft pink-and-cream woven rug right in the center of the playroom.'
  },
  {
    id: 'fairy_lights',
    name: 'Twinkling Fairy Lights',
    category: 'Fairy Lights',
    cost: 55,
    icon: '✨',
    description: 'Warm golden star lights strung gently along the ceiling molding.'
  },
  {
    id: 'curtains',
    name: 'Lace Window Curtains',
    category: 'Curtains',
    cost: 65,
    icon: '🎀',
    description: 'Dreamy lavender-and-cream curtains tied back with satin bows.'
  },
  {
    id: 'pillows',
    name: 'Heart & Star Pillows',
    category: 'Pillows',
    cost: 75,
    icon: '🩷',
    description: 'Squishy velvet cushions stacked for plushie slumber parties.'
  },
  {
    id: 'bed',
    name: 'Dreamy Canopy Bed',
    category: 'Beds',
    cost: 110,
    icon: '🛏️',
    description: 'A plump butter-yellow and pastel-pink quilt bed for sleepy pals.'
  },
  {
    id: 'toy_basket',
    name: 'Woven Toy Basket',
    category: 'Toy Baskets',
    cost: 85,
    icon: '🧺',
    description: 'A quilted ribbon basket overflowing with extra soft yarn and toys.'
  },
  {
    id: 'plant',
    name: 'Mint Potted Plant',
    category: 'Decorative Plants',
    cost: 60,
    icon: '🪴',
    description: 'A cheerful potted nursery fern in a pastel ceramic planter.'
  },
  {
    id: 'nightstand',
    name: 'Bunny Lamp Stand',
    category: 'Small Furniture',
    cost: 95,
    icon: '🛋️',
    description: 'A honey-wood nightstand topped with a warm glowing bunny nightlight.'
  },
  {
    id: 'wallpaper',
    name: 'Starry Dream Wallpaper',
    category: 'Wallpapers',
    cost: 120,
    icon: '🌟',
    description: 'Adds shimmering pastel golden stars and clouds to your cozy walls.'
  },
  {
    id: 'friendship_banner',
    name: 'Friendship Bunting',
    category: 'Special Reward',
    cost: 0,
    icon: '🎊',
    description: "Awarded for completing Level 35: Teddy's Friendship Festival!",
    specialUnlock: 'Complete Level 35'
  },
  {
    id: 'party_arch',
    name: 'Grand Party Garland',
    category: 'Finale Decor',
    cost: 0,
    icon: '🎉',
    description: 'Special toy-room celebration garland awarded for completing Level 50!',
    specialUnlock: 'Complete Level 50'
  },
  {
    id: 'grand_trophy',
    name: 'Grand Plushie Trophy',
    category: 'Finale Trophy',
    cost: 0,
    icon: '🏆',
    description: 'Awarded for completing Level 50: The Grand Plushie Party!',
    specialUnlock: 'Complete Level 50'
  }
];

import { EXPANDED_ROOM_DECOR } from '../room/themes';

export const ALL_ROOM_DECORATIONS: RoomDecorDef[] = [
  ...ROOM_DECORATIONS,
  ...EXPANDED_ROOM_DECOR
];

export interface RoomDisplaySpot {
  id: number;
  label: string;
  leftPct: number;
  topPct: number;
  scale: number;
}

export const ROOM_PLUSHIE_SPOTS: RoomDisplaySpot[] = [
  { id: 0, label: 'Left Shelf', leftPct: 60, topPct: 16, scale: 1.0 },
  { id: 1, label: 'Right Shelf', leftPct: 79, topPct: 16, scale: 1.0 },
  { id: 2, label: 'Window Sill', leftPct: 26, topPct: 50, scale: 0.95 },
  { id: 3, label: 'Center Floor', leftPct: 50, topPct: 81, scale: 1.1 },
  { id: 4, label: 'Cozy Corner', leftPct: 79, topPct: 79, scale: 1.05 }
];
