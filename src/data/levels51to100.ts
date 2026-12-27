import { LevelConfig } from '../types';
import type { ChapterMeta } from './levels';

export const CHAPTERS_11_TO_20: ChapterMeta[] = [
  { chapter: 11, title: 'Frosty Fleece Meadows', startLevel: 51, endLevel: 55 },
  { chapter: 12, title: 'Toybox Express', startLevel: 56, endLevel: 60 },
  { chapter: 13, title: 'Golden Stitch Studio', startLevel: 61, endLevel: 65 },
  { chapter: 14, title: 'Dino Bounce Park', startLevel: 66, endLevel: 70 },
  { chapter: 15, title: "Puppy's Mystery Attic", startLevel: 71, endLevel: 75 },
  { chapter: 16, title: 'Cozy Combo Carnival', startLevel: 76, endLevel: 80 },
  { chapter: 17, title: 'Winter Slumber Lodge', startLevel: 81, endLevel: 85 },
  { chapter: 18, title: 'Ribbon Factory Rush', startLevel: 86, endLevel: 90 },
  { chapter: 19, title: "Plushie Masters' Gala", startLevel: 91, endLevel: 95 },
  { chapter: 20, title: 'The Centennial Cuddle Jubilee', startLevel: 96, endLevel: 100 }
];

export const LEVELS_51_TO_100: LevelConfig[] = [
  // ==================== CHAPTER 11: FROSTY FLEECE MEADOWS (51-55) ====================
  {
    level: 51,
    chapter: 11,
    chapterTitle: 'Frosty Fleece Meadows',
    title: "Panda's First Frost",
    difficulty: 'Hard',
    hint: 'Meet Panda & Icy Baskets! Merge in an adjacent basket to thaw the frost.',
    families: ['panda', 'teddy', 'bunny'],
    objectives: [
      { family: 'panda', stage: 3, target: 1 },
      { family: 'teddy', stage: 2, target: 1 }
    ],
    maxMoves: 26,
    specialBaskets: [{ index: 4, kind: 'icy', iceLayers: 1 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'panda', stage: 2 }] },
      { index: 1, items: [{ family: 'panda', stage: 1 }, { family: 'teddy', stage: 1 }] },
      { index: 2, items: [{ family: 'panda', stage: 1 }] }
    ],
    rewardTokens: 140
  },
  {
    level: 52,
    chapter: 11,
    chapterTitle: 'Frosty Fleece Meadows',
    title: 'Snowflake Thaw',
    difficulty: 'Hard',
    hint: 'Thaw the center Icy Basket by merging in any neighboring basket!',
    families: ['panda', 'frog', 'duck'],
    objectives: [
      { family: 'panda', stage: 3, target: 1 },
      { family: 'frog', stage: 3, target: 1 }
    ],
    maxMoves: 34,
    specialBaskets: [{ index: 2, kind: 'icy', iceLayers: 1 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'panda', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 1, items: [{ family: 'frog', stage: 2 }, { family: 'panda', stage: 1 }] },
      { index: 3, items: [{ family: 'frog', stage: 1 }] }
    ],
    rewardTokens: 145
  },
  {
    level: 53,
    chapter: 11,
    chapterTitle: 'Frosty Fleece Meadows',
    title: 'Double Frostbite',
    difficulty: 'Hard',
    families: ['panda', 'kitten', 'teddy', 'bunny'],
    objectives: [
      { family: 'panda', stage: 4, target: 1 },
      { family: 'kitten', stage: 2, target: 1 }
    ],
    maxMoves: 40,
    specialBaskets: [{ index: 4, kind: 'icy', iceLayers: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'panda', stage: 3 }] },
      { index: 1, items: [{ family: 'panda', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 2, items: [{ family: 'panda', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 3, items: [{ family: 'panda', stage: 1 }] }
    ],
    rewardTokens: 150
  },
  {
    level: 54,
    chapter: 11,
    chapterTitle: 'Frosty Fleece Meadows',
    title: 'Icy Ribbon Wrap',
    difficulty: 'Hard',
    families: ['teddy', 'panda', 'frog', 'duck'],
    objectives: [
      { family: 'teddy', stage: 4, target: 1 },
      { family: 'panda', stage: 3, target: 1 }
    ],
    maxMoves: 44,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 2 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'teddy', stage: 3 }, { family: 'panda', stage: 2 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'panda', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 2 }, { family: 'panda', stage: 1 }] }
    ],
    rewardTokens: 155
  },
  {
    level: 55,
    chapter: 11,
    chapterTitle: 'Frosty Fleece Meadows',
    title: 'Bamboo Blizzard',
    difficulty: 'Hard',
    hint: 'Two frosted baskets chill the corners — melt them with mid-row merges!',
    families: ['panda', 'bunny', 'frog', 'kitten'],
    objectives: [
      { family: 'panda', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 2, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 42,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 2 },
      { index: 4, kind: 'icy', iceLayers: 1 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'panda', stage: 3 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'panda', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 3, items: [{ family: 'panda', stage: 2 }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 165
  },

  // ==================== CHAPTER 12: TOYBOX EXPRESS (56-60) ====================
  {
    level: 56,
    chapter: 12,
    chapterTitle: 'Toybox Express',
    title: "Piglet's Parcel Belt",
    difficulty: 'Hard',
    hint: 'Meet Piglet & Conveyor Baskets! Its top plushie glides right after every merge.',
    families: ['piglet', 'bunny', 'teddy'],
    objectives: [
      { family: 'piglet', stage: 3, target: 1 },
      { family: 'bunny', stage: 2, target: 1 }
    ],
    maxMoves: 26,
    specialBaskets: [{ index: 2, kind: 'conveyor', conveyorDir: 1 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'piglet', stage: 2 }] },
      { index: 1, items: [{ family: 'piglet', stage: 1 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'piglet', stage: 1 }] }
    ],
    rewardTokens: 155
  },
  {
    level: 57,
    chapter: 12,
    chapterTitle: 'Toybox Express',
    title: 'Left-Right Express',
    difficulty: 'Hard',
    families: ['piglet', 'duck', 'frog'],
    objectives: [
      { family: 'piglet', stage: 3, target: 1 },
      { family: 'duck', stage: 3, target: 1 }
    ],
    maxMoves: 35,
    specialBaskets: [
      { index: 1, kind: 'conveyor', conveyorDir: 1 },
      { index: 3, kind: 'conveyor', conveyorDir: -1 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'piglet', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 1, items: [{ family: 'piglet', stage: 1 }] },
      { index: 2, items: [{ family: 'duck', stage: 2 }, { family: 'piglet', stage: 1 }] },
      { index: 3, items: [{ family: 'duck', stage: 1 }] }
    ],
    rewardTokens: 160
  },
  {
    level: 58,
    chapter: 12,
    chapterTitle: 'Toybox Express',
    title: 'Strawberry Sorting Line',
    difficulty: 'Hard',
    families: ['piglet', 'kitten', 'teddy', 'bunny'],
    objectives: [
      { family: 'piglet', stage: 4, target: 1 },
      { family: 'teddy', stage: 2, target: 1 }
    ],
    maxMoves: 40,
    specialBaskets: [
      { index: 2, kind: 'conveyor', conveyorDir: 1 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'piglet', stage: 3 }] },
      { index: 1, items: [{ family: 'piglet', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 2, items: [{ family: 'piglet', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'piglet', stage: 1 }] }
    ],
    rewardTokens: 165
  },
  {
    level: 59,
    chapter: 12,
    chapterTitle: 'Toybox Express',
    title: 'Frost on the Tracks',
    difficulty: 'Hard',
    families: ['piglet', 'panda', 'frog', 'duck'],
    objectives: [
      { family: 'piglet', stage: 4, target: 1 },
      { family: 'panda', stage: 3, target: 1 }
    ],
    maxMoves: 44,
    specialBaskets: [
      { index: 1, kind: 'conveyor', conveyorDir: 1 },
      { index: 4, kind: 'icy', iceLayers: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'piglet', stage: 3 }, { family: 'panda', stage: 2 }] },
      { index: 1, items: [{ family: 'piglet', stage: 2 }, { family: 'panda', stage: 1 }] },
      { index: 2, items: [{ family: 'piglet', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 3, items: [{ family: 'piglet', stage: 1 }, { family: 'panda', stage: 1 }] }
    ],
    rewardTokens: 170
  },
  {
    level: 60,
    chapter: 12,
    chapterTitle: 'Toybox Express',
    title: 'Express Delivery Quartet',
    difficulty: 'Hard',
    hint: 'Craft 4 Big plushies from 4 different families on the Conveyor & Bouncy line!',
    families: ['piglet', 'teddy', 'bunny', 'panda'],
    objectives: [
      { family: 'any', stage: 3, target: 4, distinctFamilies: true, label: '4 Diff Big' }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 2, kind: 'conveyor', conveyorDir: -1 },
      { index: 4, kind: 'bouncy' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'piglet', stage: 2 }, { family: 'teddy', stage: 2 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'panda', stage: 2 }] },
      { index: 2, items: [{ family: 'piglet', stage: 1 }, { family: 'bunny', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 1 }, { family: 'panda', stage: 1 }] }
    ],
    rewardTokens: 180
  },

  // ==================== CHAPTER 13: GOLDEN STITCH STUDIO (61-65) ====================
  {
    level: 61,
    chapter: 13,
    chapterTitle: 'Golden Stitch Studio',
    title: "Whaley's Golden Wave",
    difficulty: 'Hard',
    hint: 'Meet Whaley & Golden Baskets! Merging inside grants bonus ★ Tokens & +1 combo.',
    families: ['whale', 'duck', 'teddy'],
    objectives: [
      { family: 'whale', stage: 3, target: 1 },
      { family: 'duck', stage: 2, target: 1 }
    ],
    maxMoves: 26,
    specialBaskets: [{ index: 2, kind: 'golden', goldenBonus: 12 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'whale', stage: 2 }] },
      { index: 1, items: [{ family: 'whale', stage: 1 }, { family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'whale', stage: 1 }] }
    ],
    rewardTokens: 165
  },
  {
    level: 62,
    chapter: 13,
    chapterTitle: 'Golden Stitch Studio',
    title: 'Shimmering Lagoon',
    difficulty: 'Hard',
    families: ['whale', 'kitten', 'bunny'],
    objectives: [
      { family: 'whale', stage: 3, target: 1 },
      { family: 'kitten', stage: 3, target: 1 }
    ],
    maxMoves: 35,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 2 },
      { index: 2, kind: 'golden', goldenBonus: 15 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'whale', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 1, items: [{ family: 'kitten', stage: 2 }, { family: 'whale', stage: 1 }] },
      { index: 2, items: [{ family: 'whale', stage: 1 }] },
      { index: 3, items: [{ family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 170
  },
  {
    level: 63,
    chapter: 13,
    chapterTitle: 'Golden Stitch Studio',
    title: 'Gilded Mystery Box',
    difficulty: 'Hard',
    families: ['whale', 'panda', 'frog', 'duck'],
    objectives: [
      { family: 'whale', stage: 4, target: 1 },
      { family: 'frog', stage: 2, target: 1 }
    ],
    maxMoves: 40,
    specialBaskets: [
      { index: 1, kind: 'golden', goldenBonus: 15 },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'whale', stage: 3 }] },
      { index: 1, items: [{ family: 'whale', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 2, items: [{ family: 'whale', stage: 2 }, { family: 'panda', stage: 1 }] },
      { index: 4, items: [{ family: 'whale', stage: 1, hidden: true }, { family: 'frog', stage: 1 }] }
    ],
    rewardTokens: 175
  },
  {
    level: 64,
    chapter: 13,
    chapterTitle: 'Golden Stitch Studio',
    title: 'Golden Frost Vault',
    difficulty: 'Hard',
    families: ['whale', 'piglet', 'teddy', 'kitten'],
    objectives: [
      { family: 'whale', stage: 4, target: 1 },
      { family: 'piglet', stage: 3, target: 1 }
    ],
    maxMoves: 44,
    specialBaskets: [
      { index: 2, kind: 'golden', goldenBonus: 18 },
      { index: 4, kind: 'icy', iceLayers: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'whale', stage: 3 }, { family: 'piglet', stage: 2 }] },
      { index: 1, items: [{ family: 'whale', stage: 2 }, { family: 'piglet', stage: 1 }] },
      { index: 2, items: [{ family: 'whale', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'whale', stage: 1 }, { family: 'piglet', stage: 1 }] }
    ],
    rewardTokens: 180
  },
  {
    level: 65,
    chapter: 13,
    chapterTitle: 'Golden Stitch Studio',
    title: 'Starlight Seamstress',
    difficulty: 'Hard',
    families: ['whale', 'duck', 'bunny', 'panda'],
    objectives: [
      { family: 'whale', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 2, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 42,
    specialBaskets: [
      { index: 1, kind: 'golden', goldenBonus: 18 },
      { index: 3, kind: 'conveyor', conveyorDir: 1 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'whale', stage: 3 }, { family: 'duck', stage: 1 }] },
      { index: 1, items: [{ family: 'whale', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'whale', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 3, items: [{ family: 'whale', stage: 1 }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 190
  },

  // ==================== CHAPTER 14: DINO BOUNCE PARK (66-70) ====================
  {
    level: 66,
    chapter: 14,
    chapterTitle: 'Dino Bounce Park',
    title: "Dino's Springy Stomp",
    difficulty: 'Very Hard',
    hint: 'Meet Dino! Evolving Dino charges Froggy Hop to bounce plushies anywhere.',
    families: ['dino', 'frog', 'teddy'],
    objectives: [
      { family: 'dino', stage: 3, target: 1 },
      { family: 'frog', stage: 3, target: 1 }
    ],
    maxMoves: 35,
    specialBaskets: [
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'golden', goldenBonus: 15 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'dino', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 1, items: [{ family: 'frog', stage: 2 }, { family: 'dino', stage: 1 }] },
      { index: 2, items: [{ family: 'dino', stage: 1 }, { family: 'frog', stage: 1 }] }
    ],
    rewardTokens: 185
  },
  {
    level: 67,
    chapter: 14,
    chapterTitle: 'Dino Bounce Park',
    title: 'Jurassic Conveyor',
    difficulty: 'Very Hard',
    families: ['dino', 'panda', 'bunny', 'duck'],
    objectives: [
      { family: 'dino', stage: 4, target: 1 },
      { family: 'bunny', stage: 2, target: 1 }
    ],
    maxMoves: 40,
    specialBaskets: [
      { index: 1, kind: 'conveyor', conveyorDir: 1 },
      { index: 2, kind: 'bouncy' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'dino', stage: 3 }] },
      { index: 1, items: [{ family: 'dino', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'dino', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 3, items: [{ family: 'dino', stage: 1 }] }
    ],
    rewardTokens: 190
  },
  {
    level: 68,
    chapter: 14,
    chapterTitle: 'Dino Bounce Park',
    title: 'Glacier Trampoline',
    difficulty: 'Very Hard',
    families: ['dino', 'whale', 'frog', 'kitten'],
    objectives: [
      { family: 'dino', stage: 4, target: 1 },
      { family: 'whale', stage: 3, target: 1 }
    ],
    maxMoves: 44,
    specialBaskets: [
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'icy', iceLayers: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'dino', stage: 3 }, { family: 'whale', stage: 2 }] },
      { index: 1, items: [{ family: 'dino', stage: 2 }, { family: 'whale', stage: 1 }] },
      { index: 2, items: [{ family: 'dino', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 3, items: [{ family: 'dino', stage: 1 }, { family: 'whale', stage: 1 }] }
    ],
    rewardTokens: 195
  },
  {
    level: 69,
    chapter: 14,
    chapterTitle: 'Dino Bounce Park',
    title: 'Prehistoric Trio',
    difficulty: 'Very Hard',
    families: ['dino', 'piglet', 'panda', 'teddy'],
    objectives: [
      { family: 'any', stage: 3, target: 3, distinctFamilies: true, label: '3 Diff Big' },
      { family: 'dino', stage: 2, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'bouncy' },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'dino', stage: 2 }, { family: 'piglet', stage: 2 }] },
      { index: 1, items: [{ family: 'panda', stage: 2 }, { family: 'dino', stage: 1 }] },
      { index: 2, items: [{ family: 'piglet', stage: 1 }, { family: 'panda', stage: 1 }] },
      { index: 3, items: [{ family: 'dino', stage: 2 }] }
    ],
    rewardTokens: 200
  },
  {
    level: 70,
    chapter: 14,
    chapterTitle: 'Dino Bounce Park',
    title: 'King of the Bounce',
    difficulty: 'Very Hard',
    families: ['dino', 'frog', 'bunny', 'whale'],
    objectives: [
      { family: 'dino', stage: 4, target: 1 },
      { family: 'dino', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 2 },
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'golden', goldenBonus: 18 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'dino', stage: 3 }, { family: 'frog', stage: 1 }] },
      { index: 1, items: [{ family: 'dino', stage: 3 }, { family: 'dino', stage: 2 }] },
      { index: 2, items: [{ family: 'dino', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 4, items: [{ family: 'dino', stage: 2 }, { family: 'dino', stage: 1 }] }
    ],
    rewardTokens: 210
  },

  // ==================== CHAPTER 15: PUPPY'S MYSTERY ATTIC (71-75) ====================
  {
    level: 71,
    chapter: 15,
    chapterTitle: "Puppy's Mystery Attic",
    title: "Puppy's Hidden Bone",
    difficulty: 'Very Hard',
    hint: 'Meet Puppy! Evolving Puppy charges Kitty Reveal to peek inside Mystery Baskets.',
    families: ['puppy', 'kitten', 'teddy'],
    objectives: [
      { family: 'puppy', stage: 3, target: 1 },
      { family: 'kitten', stage: 3, target: 1 }
    ],
    maxMoves: 35,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'golden', goldenBonus: 15 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'puppy', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 1, items: [{ family: 'kitten', stage: 2 }, { family: 'puppy', stage: 1 }] },
      { index: 2, items: [{ family: 'puppy', stage: 1, hidden: true }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 205
  },
  {
    level: 72,
    chapter: 15,
    chapterTitle: "Puppy's Mystery Attic",
    title: 'Attic Naptime',
    difficulty: 'Very Hard',
    families: ['puppy', 'bunny', 'panda', 'duck'],
    objectives: [
      { family: 'puppy', stage: 4, target: 1 },
      { family: 'panda', stage: 2, target: 1 }
    ],
    maxMoves: 40,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'sleepy', sleepTurns: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'puppy', stage: 3 }] },
      { index: 1, items: [{ family: 'puppy', stage: 2 }, { family: 'panda', stage: 1 }] },
      { index: 2, items: [{ family: 'puppy', stage: 2, hidden: true }, { family: 'panda', stage: 1 }] },
      { index: 4, items: [{ family: 'puppy', stage: 1 }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 210
  },
  {
    level: 73,
    chapter: 15,
    chapterTitle: "Puppy's Mystery Attic",
    title: 'Double Blanket Peek',
    difficulty: 'Very Hard',
    families: ['puppy', 'piglet', 'kitten', 'whale'],
    objectives: [
      { family: 'puppy', stage: 4, target: 1 },
      { family: 'piglet', stage: 3, target: 1 }
    ],
    maxMoves: 44,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'puppy', stage: 3 }, { family: 'piglet', stage: 2 }] },
      { index: 1, items: [{ family: 'puppy', stage: 2 }, { family: 'piglet', stage: 1 }] },
      { index: 2, items: [{ family: 'puppy', stage: 2, hidden: true }, { family: 'kitten', stage: 1 }] },
      { index: 4, items: [{ family: 'piglet', stage: 1, hidden: true }, { family: 'puppy', stage: 1 }] }
    ],
    rewardTokens: 215
  },
  {
    level: 74,
    chapter: 15,
    chapterTitle: "Puppy's Mystery Attic",
    title: 'Frosty Attic Trunk',
    difficulty: 'Very Hard',
    families: ['puppy', 'dino', 'teddy', 'frog'],
    objectives: [
      { family: 'puppy', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 3, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 2 },
      { index: 2, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'puppy', stage: 3 }, { family: 'dino', stage: 1 }] },
      { index: 2, items: [{ family: 'puppy', stage: 2, hidden: true }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'puppy', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 4, items: [{ family: 'puppy', stage: 1 }, { family: 'dino', stage: 1 }] }
    ],
    rewardTokens: 220
  },
  {
    level: 75,
    chapter: 15,
    chapterTitle: "Puppy's Mystery Attic",
    title: 'All-Star Bonus Pack',
    difficulty: 'Very Hard',
    hint: 'All 5 bonus plushie families unite — craft 4 Big plushies from 4 different families!',
    families: ['panda', 'piglet', 'whale', 'dino', 'puppy'],
    objectives: [
      { family: 'any', stage: 3, target: 4, distinctFamilies: true, label: '4 Diff Big' }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'golden', goldenBonus: 20 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'panda', stage: 2 }, { family: 'piglet', stage: 2 }] },
      { index: 1, items: [{ family: 'whale', stage: 2 }, { family: 'dino', stage: 2 }] },
      { index: 2, items: [{ family: 'puppy', stage: 2, hidden: true }, { family: 'panda', stage: 1 }] },
      { index: 3, items: [{ family: 'piglet', stage: 1 }, { family: 'whale', stage: 1 }] }
    ],
    rewardTokens: 235
  },

  // ==================== CHAPTER 16: COZY COMBO CARNIVAL (76-80) ====================
  {
    level: 76,
    chapter: 16,
    chapterTitle: 'Cozy Combo Carnival',
    title: 'Carousel of Cuddles',
    difficulty: 'Very Hard',
    hint: 'Use the Golden Basket for extra combo boosts while crafting 2 Big + 3 Diff Med!',
    families: ['teddy', 'bunny', 'piglet', 'puppy'],
    objectives: [
      { family: 'any', stage: 3, target: 2, label: 'Any Big' },
      { family: 'any', stage: 2, target: 3, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 44,
    specialBaskets: [
      { index: 0, kind: 'bouncy' },
      { index: 2, kind: 'golden', goldenBonus: 18 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'piglet', stage: 1 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'puppy', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'piglet', stage: 1 }] },
      { index: 3, items: [{ family: 'bunny', stage: 1 }, { family: 'puppy', stage: 1 }] }
    ],
    rewardTokens: 225
  },
  {
    level: 77,
    chapter: 16,
    chapterTitle: 'Cozy Combo Carnival',
    title: 'Ribbon Ring Toss',
    difficulty: 'Very Hard',
    families: ['frog', 'duck', 'dino', 'whale'],
    objectives: [
      { family: 'frog', stage: 4, target: 1 },
      { family: 'dino', stage: 3, target: 1 }
    ],
    maxMoves: 44,
    specialBaskets: [
      { index: 2, kind: 'golden', goldenBonus: 18 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'frog', stage: 3 }, { family: 'dino', stage: 2 }] },
      { index: 1, items: [{ family: 'frog', stage: 2 }, { family: 'dino', stage: 1 }] },
      { index: 2, items: [{ family: 'frog', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 3, items: [{ family: 'frog', stage: 1 }, { family: 'dino', stage: 1 }] }
    ],
    rewardTokens: 230
  },
  {
    level: 78,
    chapter: 16,
    chapterTitle: 'Cozy Combo Carnival',
    title: 'Golden Ferris Wheel',
    difficulty: 'Very Hard',
    families: ['bunny', 'kitten', 'piglet', 'panda'],
    objectives: [
      { family: 'bunny', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 3, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 44,
    specialBaskets: [
      { index: 1, kind: 'conveyor', conveyorDir: 1 },
      { index: 2, kind: 'golden', goldenBonus: 20 },
      { index: 4, kind: 'bouncy' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'bunny', stage: 3 }, { family: 'kitten', stage: 1 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'piglet', stage: 1 }] },
      { index: 2, items: [{ family: 'bunny', stage: 2 }, { family: 'panda', stage: 1 }] },
      { index: 3, items: [{ family: 'bunny', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 235
  },
  {
    level: 79,
    chapter: 16,
    chapterTitle: 'Cozy Combo Carnival',
    title: 'Four-Family Parade',
    difficulty: 'Very Hard',
    families: ['teddy', 'panda', 'whale', 'puppy'],
    objectives: [
      { family: 'any', stage: 3, target: 4, distinctFamilies: true, label: '4 Diff Big' }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 1, kind: 'golden', goldenBonus: 18 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'panda', stage: 2 }] },
      { index: 1, items: [{ family: 'whale', stage: 2 }, { family: 'puppy', stage: 2 }] },
      { index: 2, items: [{ family: 'teddy', stage: 1 }, { family: 'whale', stage: 1 }] },
      { index: 3, items: [{ family: 'panda', stage: 1 }, { family: 'puppy', stage: 1 }] }
    ],
    rewardTokens: 240
  },
  {
    level: 80,
    chapter: 16,
    chapterTitle: 'Cozy Combo Carnival',
    title: 'Carnival Prize Crown',
    difficulty: 'Very Hard',
    hint: 'Crown 1 Giant plushie of any family + 1 Big plushie of a different family!',
    families: ['duck', 'piglet', 'dino', 'kitten', 'teddy'],
    objectives: [
      { family: 'any', stage: 4, target: 1, distinctFamilies: true, label: 'Any Giant' },
      {
        family: 'any',
        stage: 3,
        target: 1,
        distinctFamilies: true,
        excludeOtherObjectiveFamilies: true,
        label: 'Diff Big'
      }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'bouncy' },
      { index: 2, kind: 'golden', goldenBonus: 20 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'duck', stage: 3 }, { family: 'piglet', stage: 2 }] },
      { index: 1, items: [{ family: 'duck', stage: 2 }, { family: 'dino', stage: 2 }] },
      { index: 2, items: [{ family: 'duck', stage: 2 }, { family: 'piglet', stage: 1 }] },
      { index: 3, items: [{ family: 'duck', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 255
  },

  // ==================== CHAPTER 17: WINTER SLUMBER LODGE (81-85) ====================
  {
    level: 81,
    chapter: 17,
    chapterTitle: 'Winter Slumber Lodge',
    title: 'Fireside Thaw',
    difficulty: 'Very Hard',
    families: ['teddy', 'panda', 'puppy', 'bunny'],
    objectives: [
      { family: 'teddy', stage: 4, target: 1 },
      { family: 'puppy', stage: 3, target: 1 }
    ],
    maxMoves: 44,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 2 },
      { index: 4, kind: 'sleepy', sleepTurns: 2 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'teddy', stage: 3 }, { family: 'puppy', stage: 2 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'puppy', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 2 }, { family: 'panda', stage: 1 }] },
      { index: 4, items: [{ family: 'teddy', stage: 1 }, { family: 'puppy', stage: 1 }] }
    ],
    rewardTokens: 245
  },
  {
    level: 82,
    chapter: 17,
    chapterTitle: 'Winter Slumber Lodge',
    title: 'Blanket Fort Blizzard',
    difficulty: 'Very Hard',
    families: ['whale', 'kitten', 'duck', 'panda'],
    objectives: [
      { family: 'whale', stage: 4, target: 1 },
      { family: 'kitten', stage: 3, target: 1 }
    ],
    maxMoves: 44,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'icy', iceLayers: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'whale', stage: 3 }, { family: 'kitten', stage: 2 }] },
      { index: 1, items: [{ family: 'whale', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 2, items: [{ family: 'whale', stage: 2, hidden: true }, { family: 'duck', stage: 1 }] },
      { index: 3, items: [{ family: 'whale', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 250
  },
  {
    level: 83,
    chapter: 17,
    chapterTitle: 'Winter Slumber Lodge',
    title: 'Snowy Pajama Party',
    difficulty: 'Very Hard',
    families: ['bunny', 'piglet', 'whale', 'puppy'],
    objectives: [
      { family: 'bunny', stage: 4, target: 1 },
      { family: 'bunny', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 2 },
      { index: 4, kind: 'sleepy', sleepTurns: 3 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'bunny', stage: 3 }, { family: 'bunny', stage: 2 }] },
      { index: 2, items: [{ family: 'bunny', stage: 3 }, { family: 'piglet', stage: 1 }] },
      { index: 3, items: [{ family: 'bunny', stage: 2 }, { family: 'whale', stage: 1 }] },
      { index: 4, items: [{ family: 'bunny', stage: 2 }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 255
  },
  {
    level: 84,
    chapter: 17,
    chapterTitle: 'Winter Slumber Lodge',
    title: 'Frozen Secret Vault',
    difficulty: 'Very Hard',
    families: ['panda', 'dino', 'frog', 'teddy'],
    objectives: [
      { family: 'panda', stage: 4, target: 1 },
      { family: 'dino', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 2 },
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'panda', stage: 3 }, { family: 'dino', stage: 2 }] },
      { index: 2, items: [{ family: 'panda', stage: 2, hidden: true }, { family: 'dino', stage: 1 }] },
      { index: 3, items: [{ family: 'panda', stage: 2 }, { family: 'dino', stage: 1 }] }
    ],
    rewardTokens: 260
  },
  {
    level: 85,
    chapter: 17,
    chapterTitle: 'Winter Slumber Lodge',
    title: 'Midnight Quilt Lodge',
    difficulty: 'Very Hard',
    families: ['kitten', 'whale', 'panda', 'teddy', 'bunny'],
    objectives: [
      { family: 'any', stage: 3, target: 4, distinctFamilies: true, label: '4 Diff Big' }
    ],
    maxMoves: 48,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 1 },
      { index: 2, kind: 'sleepy', sleepTurns: 2 },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'kitten', stage: 2 }, { family: 'whale', stage: 2 }] },
      { index: 2, items: [{ family: 'panda', stage: 2 }, { family: 'teddy', stage: 2 }] },
      { index: 3, items: [{ family: 'kitten', stage: 1 }, { family: 'whale', stage: 1 }] },
      { index: 4, items: [{ family: 'panda', stage: 1, hidden: true }, { family: 'teddy', stage: 1 }] }
    ],
    rewardTokens: 270
  },

  // ==================== CHAPTER 18: RIBBON FACTORY RUSH (86-90) ====================
  {
    level: 86,
    chapter: 18,
    chapterTitle: 'Ribbon Factory Rush',
    title: 'Satin Assembly Line',
    difficulty: 'Expert',
    families: ['piglet', 'bunny', 'duck', 'teddy'],
    objectives: [
      { family: 'piglet', stage: 4, target: 1 },
      { family: 'duck', stage: 3, target: 1 }
    ],
    maxMoves: 45,
    specialBaskets: [
      { index: 1, kind: 'conveyor', conveyorDir: 1 },
      { index: 2, kind: 'golden', goldenBonus: 20 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'piglet', stage: 3 }, { family: 'duck', stage: 2 }] },
      { index: 1, items: [{ family: 'piglet', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'piglet', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 3, items: [{ family: 'piglet', stage: 1 }, { family: 'duck', stage: 1 }] }
    ],
    rewardTokens: 265
  },
  {
    level: 87,
    chapter: 18,
    chapterTitle: 'Ribbon Factory Rush',
    title: 'Twin Belt Tango',
    difficulty: 'Expert',
    families: ['frog', 'dino', 'kitten', 'puppy'],
    objectives: [
      { family: 'dino', stage: 4, target: 1 },
      { family: 'puppy', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'conveyor', conveyorDir: 1 },
      { index: 3, kind: 'conveyor', conveyorDir: -1 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'dino', stage: 3 }, { family: 'puppy', stage: 1 }] },
      { index: 1, items: [{ family: 'dino', stage: 2 }, { family: 'puppy', stage: 2 }] },
      { index: 2, items: [{ family: 'dino', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 3, items: [{ family: 'dino', stage: 1 }, { family: 'puppy', stage: 1 }] }
    ],
    rewardTokens: 270
  },
  {
    level: 88,
    chapter: 18,
    chapterTitle: 'Ribbon Factory Rush',
    title: 'Golden Bow Workshop',
    difficulty: 'Expert',
    families: ['duck', 'whale', 'piglet', 'panda'],
    objectives: [
      { family: 'duck', stage: 4, target: 1 },
      { family: 'duck', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 1, kind: 'golden', goldenBonus: 22 },
      { index: 2, kind: 'conveyor', conveyorDir: -1 },
      { index: 4, kind: 'locked', mergesToUnlock: 3 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'duck', stage: 3 }, { family: 'duck', stage: 2 }] },
      { index: 1, items: [{ family: 'duck', stage: 3 }, { family: 'whale', stage: 1 }] },
      { index: 2, items: [{ family: 'duck', stage: 2 }, { family: 'piglet', stage: 1 }] },
      { index: 3, items: [{ family: 'duck', stage: 2 }, { family: 'duck', stage: 1 }] }
    ],
    rewardTokens: 275
  },
  {
    level: 89,
    chapter: 18,
    chapterTitle: 'Ribbon Factory Rush',
    title: 'Express Mystery Crates',
    difficulty: 'Expert',
    families: ['puppy', 'kitten', 'bunny', 'teddy', 'piglet'],
    objectives: [
      { family: 'puppy', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 3, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 45,
    specialBaskets: [
      { index: 1, kind: 'conveyor', conveyorDir: 1 },
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'puppy', stage: 3 }, { family: 'kitten', stage: 1 }] },
      { index: 1, items: [{ family: 'puppy', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'puppy', stage: 2, hidden: true }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'puppy', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 280
  },
  {
    level: 90,
    chapter: 18,
    chapterTitle: 'Ribbon Factory Rush',
    title: 'Five-Ribbon Finale',
    difficulty: 'Expert',
    hint: 'Craft 5 Big plushies — one from every classic family — on the Golden Conveyor!',
    families: ['teddy', 'frog', 'bunny', 'duck', 'kitten'],
    objectives: [
      { family: 'any', stage: 3, target: 5, distinctFamilies: true, label: '5 Family Big' }
    ],
    maxMoves: 55,
    specialBaskets: [
      { index: 1, kind: 'golden', goldenBonus: 22 },
      { index: 2, kind: 'conveyor', conveyorDir: 1 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'duck', stage: 2 }] },
      { index: 2, items: [{ family: 'kitten', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'frog', stage: 1 }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 295
  },

  // ==================== CHAPTER 19: PLUSHIE MASTERS' GALA (91-95) ====================
  {
    level: 91,
    chapter: 19,
    chapterTitle: "Plushie Masters' Gala",
    title: 'Velvet Vanguard',
    difficulty: 'Expert',
    families: ['panda', 'teddy', 'whale', 'dino'],
    objectives: [
      { family: 'panda', stage: 4, target: 1 },
      { family: 'panda', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 2 },
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'golden', goldenBonus: 22 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'panda', stage: 3 }, { family: 'panda', stage: 2 }] },
      { index: 2, items: [{ family: 'panda', stage: 3 }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'panda', stage: 2 }, { family: 'whale', stage: 1 }] },
      { index: 4, items: [{ family: 'panda', stage: 2 }, { family: 'panda', stage: 1 }] }
    ],
    rewardTokens: 290
  },
  {
    level: 92,
    chapter: 19,
    chapterTitle: "Plushie Masters' Gala",
    title: 'Starlit Masquerade',
    difficulty: 'Expert',
    families: ['kitten', 'puppy', 'bunny', 'piglet'],
    objectives: [
      { family: 'kitten', stage: 4, target: 1 },
      { family: 'puppy', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 3 },
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'conveyor', conveyorDir: -1 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'kitten', stage: 3 }, { family: 'puppy', stage: 2 }] },
      { index: 1, items: [{ family: 'kitten', stage: 2 }, { family: 'puppy', stage: 1 }] },
      { index: 2, items: [{ family: 'kitten', stage: 2, hidden: true }, { family: 'bunny', stage: 1 }] },
      { index: 4, items: [{ family: 'kitten', stage: 1 }, { family: 'puppy', stage: 1 }] }
    ],
    rewardTokens: 295
  },
  {
    level: 93,
    chapter: 19,
    chapterTitle: "Plushie Masters' Gala",
    title: 'Glacier Express Gala',
    difficulty: 'Expert',
    families: ['whale', 'duck', 'frog', 'dino', 'panda'],
    objectives: [
      { family: 'whale', stage: 4, target: 1 },
      { family: 'frog', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 2 },
      { index: 2, kind: 'conveyor', conveyorDir: 1 },
      { index: 4, kind: 'golden', goldenBonus: 24 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'whale', stage: 3 }, { family: 'frog', stage: 2 }] },
      { index: 2, items: [{ family: 'whale', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 3, items: [{ family: 'whale', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 4, items: [{ family: 'whale', stage: 1 }, { family: 'frog', stage: 1 }] }
    ],
    rewardTokens: 300
  },
  {
    level: 94,
    chapter: 19,
    chapterTitle: "Plushie Masters' Gala",
    title: 'Five Bonus Legends',
    difficulty: 'Expert',
    hint: 'Evolve a Big plushie from all 5 bonus families — Panda, Piglet, Whaley, Dino & Puppy!',
    families: ['panda', 'piglet', 'whale', 'dino', 'puppy'],
    objectives: [
      { family: 'any', stage: 3, target: 5, distinctFamilies: true, label: '5 Bonus Big' }
    ],
    maxMoves: 56,
    specialBaskets: [
      { index: 1, kind: 'golden', goldenBonus: 24 },
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'icy', iceLayers: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'panda', stage: 2 }, { family: 'piglet', stage: 2 }] },
      { index: 1, items: [{ family: 'whale', stage: 2 }, { family: 'dino', stage: 2 }] },
      { index: 2, items: [{ family: 'puppy', stage: 2 }, { family: 'panda', stage: 1 }] },
      { index: 3, items: [{ family: 'piglet', stage: 1 }, { family: 'whale', stage: 1 }] }
    ],
    rewardTokens: 315
  },
  {
    level: 95,
    chapter: 19,
    chapterTitle: "Plushie Masters' Gala",
    title: 'Royal Contrast Ball',
    difficulty: 'Expert',
    hint: 'Crown 1 Giant plushie + 1 Big plushie from a completely different family!',
    families: ['dino', 'piglet', 'puppy', 'whale', 'panda'],
    objectives: [
      { family: 'any', stage: 4, target: 1, distinctFamilies: true, label: 'Any Giant' },
      {
        family: 'any',
        stage: 3,
        target: 1,
        distinctFamilies: true,
        excludeOtherObjectiveFamilies: true,
        label: 'Diff Big'
      }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 2 },
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'conveyor', conveyorDir: -1 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'dino', stage: 3 }, { family: 'piglet', stage: 2 }] },
      { index: 1, items: [{ family: 'dino', stage: 2 }, { family: 'puppy', stage: 2 }] },
      { index: 2, items: [{ family: 'dino', stage: 2, hidden: true }, { family: 'piglet', stage: 1 }] },
      { index: 3, items: [{ family: 'dino', stage: 1 }, { family: 'whale', stage: 1 }] }
    ],
    rewardTokens: 325
  },

  // ==================== CHAPTER 20: THE CENTENNIAL CUDDLE JUBILEE (96-100) ====================
  {
    level: 96,
    chapter: 20,
    chapterTitle: 'The Centennial Cuddle Jubilee',
    title: 'Golden Glacier Waltz',
    difficulty: 'Master',
    families: ['teddy', 'panda', 'bunny', 'piglet', 'whale'],
    objectives: [
      { family: 'teddy', stage: 4, target: 1 },
      { family: 'piglet', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 2 },
      { index: 2, kind: 'golden', goldenBonus: 25 },
      { index: 4, kind: 'locked', mergesToUnlock: 3 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'teddy', stage: 3 }, { family: 'piglet', stage: 2 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'piglet', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 2 }, { family: 'piglet', stage: 1 }] }
    ],
    rewardTokens: 330
  },
  {
    level: 97,
    chapter: 20,
    chapterTitle: 'The Centennial Cuddle Jubilee',
    title: 'Bouncy Slumber Parade',
    difficulty: 'Master',
    families: ['frog', 'dino', 'duck', 'whale', 'puppy'],
    objectives: [
      { family: 'dino', stage: 4, target: 1 },
      { family: 'whale', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 3 },
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'dino', stage: 3 }, { family: 'whale', stage: 2 }] },
      { index: 1, items: [{ family: 'dino', stage: 2 }, { family: 'whale', stage: 1 }] },
      { index: 2, items: [{ family: 'dino', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 4, items: [{ family: 'dino', stage: 1, hidden: true }, { family: 'whale', stage: 1 }] }
    ],
    rewardTokens: 340
  },
  {
    level: 98,
    chapter: 20,
    chapterTitle: 'The Centennial Cuddle Jubilee',
    title: 'Conveyor Crown Sprint',
    difficulty: 'Master',
    families: ['bunny', 'kitten', 'puppy', 'piglet', 'teddy'],
    objectives: [
      { family: 'bunny', stage: 4, target: 1 },
      { family: 'kitten', stage: 3, target: 1 }
    ],
    maxMoves: 46,
    specialBaskets: [
      { index: 1, kind: 'conveyor', conveyorDir: 1 },
      { index: 2, kind: 'golden', goldenBonus: 25 },
      { index: 4, kind: 'icy', iceLayers: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'bunny', stage: 3 }, { family: 'kitten', stage: 2 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 2, items: [{ family: 'bunny', stage: 2 }, { family: 'puppy', stage: 1 }] },
      { index: 3, items: [{ family: 'bunny', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 350
  },
  {
    level: 99,
    chapter: 20,
    chapterTitle: 'The Centennial Cuddle Jubilee',
    title: 'The Penultimate Patchwork',
    difficulty: 'Master',
    hint: 'Craft 5 Big plushies from 5 different families on the Golden Mystery board!',
    families: ['teddy', 'frog', 'panda', 'whale', 'dino'],
    objectives: [
      { family: 'any', stage: 3, target: 5, distinctFamilies: true, label: '5 Family Big' }
    ],
    maxMoves: 56,
    specialBaskets: [
      { index: 1, kind: 'golden', goldenBonus: 25 },
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'panda', stage: 2 }, { family: 'whale', stage: 2 }] },
      { index: 2, items: [{ family: 'dino', stage: 2, hidden: true }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'frog', stage: 1 }, { family: 'panda', stage: 1 }] }
    ],
    rewardTokens: 375
  },
  {
    level: 100,
    chapter: 20,
    chapterTitle: 'The Centennial Cuddle Jubilee',
    title: 'The Centennial Plushie Jubilee',
    difficulty: 'Master',
    hint: 'Level 100 Grand Finale! Craft 1 Giant plushie + 2 Big plushies from different families!',
    families: ['teddy', 'panda', 'bunny', 'whale', 'puppy'],
    objectives: [
      { family: 'any', stage: 4, target: 1, distinctFamilies: true, label: 'Any Giant' },
      {
        family: 'any',
        stage: 3,
        target: 2,
        distinctFamilies: true,
        excludeOtherObjectiveFamilies: true,
        label: 'Diff Big'
      }
    ],
    maxMoves: 54,
    specialBaskets: [
      { index: 0, kind: 'icy', iceLayers: 1 },
      { index: 2, kind: 'golden', goldenBonus: 30 },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'teddy', stage: 3 }, { family: 'panda', stage: 2 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'bunny', stage: 2 }] },
      { index: 3, items: [{ family: 'teddy', stage: 2 }, { family: 'panda', stage: 2 }] },
      { index: 4, items: [{ family: 'teddy', stage: 1, hidden: true }, { family: 'bunny', stage: 2 }] }
    ],
    isFinale: true,
    rewardTokens: 500
  }
];
