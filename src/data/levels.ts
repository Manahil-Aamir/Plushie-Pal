import { LevelConfig, PlushieFamilyId, PlushieStage, SupplySpec } from '../types';
import { CHAPTERS_11_TO_20, LEVELS_51_TO_100 } from './levels51to100';

export interface ChapterMeta {
  chapter: number;
  title: string;
  startLevel: number;
  endLevel: number;
}

export const CHAPTERS: ChapterMeta[] = [
  { chapter: 1, title: 'Welcome to Plushie World', startLevel: 1, endLevel: 5 },
  { chapter: 2, title: 'Getting Bigger', startLevel: 6, endLevel: 10 },
  { chapter: 3, title: 'The Real Merge Challenge', startLevel: 11, endLevel: 15 },
  { chapter: 4, title: 'Giant Plushie Dreams', startLevel: 16, endLevel: 20 },
  { chapter: 5, title: 'The Basket Masters', startLevel: 21, endLevel: 25 },
  { chapter: 6, title: 'Ability Adventures', startLevel: 26, endLevel: 30 },
  { chapter: 7, title: 'Plushie Strategists', startLevel: 31, endLevel: 35 },
  { chapter: 8, title: 'Advanced Evolution', startLevel: 36, endLevel: 40 },
  { chapter: 9, title: 'The Ultimate Plushie Challenge', startLevel: 41, endLevel: 45 },
  { chapter: 10, title: 'The Grand Plushie Party', startLevel: 46, endLevel: 50 },
  ...CHAPTERS_11_TO_20
];

export const LEVELS: LevelConfig[] = [
  // ==================== CHAPTER 1: WELCOME TO PLUSHIE WORLD (1-5) ====================
  {
    level: 1,
    chapter: 1,
    chapterTitle: 'Welcome to Plushie World',
    title: "Teddy's First Hug",
    difficulty: 'Very Easy',
    hint: 'Place 3 Mini Teddies in one basket to merge into Medium Teddy! (1 placement = 1 move)',
    families: ['teddy'],
    objectives: [{ family: 'teddy', stage: 2, target: 1 }],
    maxMoves: 7,
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 1 }] }
    ],
    supplyOrder: [
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 }
    ],
    rewardTokens: 25
  },
  {
    level: 2,
    chapter: 1,
    chapterTitle: 'Welcome to Plushie World',
    title: "Bunny's Arrival",
    difficulty: 'Very Easy',
    hint: 'Meet Mini Bunny! Sort Teddies and Bunnies into their own baskets to evolve both.',
    families: ['teddy', 'bunny'],
    objectives: [
      { family: 'teddy', stage: 2, target: 1 },
      { family: 'bunny', stage: 2, target: 1 }
    ],
    maxMoves: 10,
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 1 }] },
      { index: 1, items: [{ family: 'bunny', stage: 1 }] }
    ],
    supplyOrder: [
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 }
    ],
    rewardTokens: 25
  },
  {
    level: 3,
    chapter: 1,
    chapterTitle: 'Welcome to Plushie World',
    title: 'Five Little Friends',
    difficulty: 'Very Easy',
    hint: 'Meet Froggy, Ducky, and Kitty! Merge 3 of each to complete all three goals.',
    families: ['frog', 'duck', 'kitten'],
    objectives: [
      { family: 'frog', stage: 2, target: 1 },
      { family: 'duck', stage: 2, target: 1 },
      { family: 'kitten', stage: 2, target: 1 }
    ],
    maxMoves: 13,
    initialBaskets: [
      { index: 0, items: [{ family: 'frog', stage: 1 }] },
      { index: 1, items: [{ family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'kitten', stage: 1 }] }
    ],
    supplyOrder: [
      { family: 'frog', stage: 1 },
      { family: 'duck', stage: 1 },
      { family: 'kitten', stage: 1 },
      { family: 'frog', stage: 1 },
      { family: 'duck', stage: 1 },
      { family: 'kitten', stage: 1 }
    ],
    rewardTokens: 30
  },
  {
    level: 4,
    chapter: 1,
    chapterTitle: 'Welcome to Plushie World',
    title: 'Double Cuddles',
    difficulty: 'Very Easy',
    hint: 'Make 2 Medium Teddies and 1 Medium Bunny before your moves run out!',
    families: ['teddy', 'bunny', 'frog'],
    objectives: [
      { family: 'teddy', stage: 2, target: 2 },
      { family: 'bunny', stage: 2, target: 1 }
    ],
    maxMoves: 13,
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 1 }] },
      { index: 1, items: [{ family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 1 }] }
    ],
    supplyOrder: [
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 }
    ],
    rewardTokens: 35
  },
  {
    level: 5,
    chapter: 1,
    chapterTitle: 'Welcome to Plushie World',
    title: "Teddy's Secret",
    difficulty: 'Very Easy',
    hint: 'Merge 3 Medium Teddies into Big Teddy to unlock Teddy HUG (+1 charge per Teddy evolution)!',
    families: ['teddy', 'bunny'],
    objectives: [{ family: 'teddy', stage: 3, target: 1 }],
    maxMoves: 14,
    specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 1 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }] },
      { index: 1, items: [{ family: 'teddy', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 1 }] }
    ],
    supplyOrder: [
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'teddy', stage: 1 }
    ],
    abilityMilestone: { abilityId: 'hug', isUpgrade: false },
    rewardTokens: 45
  },

  // ==================== CHAPTER 2: GETTING BIGGER (6-10) ====================
  {
    level: 6,
    chapter: 2,
    chapterTitle: 'Getting Bigger',
    title: 'Froggy Goes Shopping',
    difficulty: 'Easy',
    hint: 'Craft Big Froggy and Medium Bunny! Evolve Teddy anytime you want a Hug charge.',
    families: ['frog', 'bunny', 'teddy'],
    objectives: [
      { family: 'frog', stage: 3, target: 1 },
      { family: 'bunny', stage: 2, target: 1 }
    ],
    maxMoves: 17,
    initialBaskets: [
      { index: 0, items: [{ family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'frog', stage: 1 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'frog', stage: 1 }] }
    ],
    rewardTokens: 45
  },
  {
    level: 7,
    chapter: 2,
    chapterTitle: 'Getting Bigger',
    title: 'Two Big Friends',
    difficulty: 'Easy',
    hint: 'Build both Big Bunny and Big Ducky within 22 moves!',
    families: ['bunny', 'duck', 'teddy'],
    objectives: [
      { family: 'bunny', stage: 3, target: 1 },
      { family: 'duck', stage: 3, target: 1 }
    ],
    maxMoves: 22,
    initialBaskets: [
      { index: 0, items: [{ family: 'bunny', stage: 2 }] },
      { index: 1, items: [{ family: 'duck', stage: 2 }] },
      { index: 2, items: [{ family: 'bunny', stage: 1 }, { family: 'duck', stage: 1 }] }
    ],
    rewardTokens: 50
  },
  {
    level: 8,
    chapter: 2,
    chapterTitle: 'Getting Bigger',
    title: "Kitty's Collection",
    difficulty: 'Easy',
    hint: 'Untie Basket 5 after 2 merges while evolving Big Kitty and 2 Medium Teddies!',
    families: ['kitten', 'teddy', 'bunny'],
    objectives: [
      { family: 'kitten', stage: 3, target: 1 },
      { family: 'teddy', stage: 2, target: 2 }
    ],
    maxMoves: 20,
    specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'kitten', stage: 2 }] },
      { index: 1, items: [{ family: 'teddy', stage: 1 }, { family: 'kitten', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 1 }] }
    ],
    rewardTokens: 50
  },
  {
    level: 9,
    chapter: 2,
    chapterTitle: 'Getting Bigger',
    title: "Teddy's Busy Day",
    difficulty: 'Easy',
    hint: 'Two Big Teddies and a Medium Froggy! Use Teddy Hug if baskets get tight.',
    families: ['teddy', 'frog', 'duck'],
    objectives: [
      { family: 'teddy', stage: 3, target: 2 },
      { family: 'frog', stage: 2, target: 1 }
    ],
    maxMoves: 26,
    specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'teddy', stage: 2 }] },
      { index: 1, items: [{ family: 'frog', stage: 1 }, { family: 'teddy', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 1 }] }
    ],
    rewardTokens: 55
  },
  {
    level: 10,
    chapter: 2,
    chapterTitle: 'Getting Bigger',
    title: "Froggy's Leap",
    difficulty: 'Easy',
    hint: 'Evolve Froggy to unlock Froggy HOP — hop ANY plushie out of any slot or Sleepy basket!',
    families: ['frog', 'kitten', 'duck', 'teddy'],
    objectives: [
      { family: 'frog', stage: 3, target: 1 },
      { family: 'kitten', stage: 3, target: 1 },
      { family: 'duck', stage: 2, target: 1 }
    ],
    maxMoves: 26,
    specialBaskets: [{ index: 0, kind: 'sleepy', sleepTurns: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'frog', stage: 2 }, { family: 'kitten', stage: 2 }] },
      { index: 1, items: [{ family: 'frog', stage: 1 }, { family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'kitten', stage: 1 }] }
    ],
    abilityMilestone: { abilityId: 'hop', isUpgrade: false },
    rewardTokens: 60
  },

  // ==================== CHAPTER 3: THE REAL MERGE CHALLENGE (11-15) ====================
  {
    level: 11,
    chapter: 3,
    chapterTitle: 'The Real Merge Challenge',
    title: "Teddy's Double Trouble",
    difficulty: 'Easy-Medium',
    hint: 'Three Big plushies to craft — keep one basket dedicated to Medium consolidations!',
    families: ['teddy', 'bunny', 'frog'],
    objectives: [
      { family: 'teddy', stage: 3, target: 2 },
      { family: 'bunny', stage: 3, target: 1 }
    ],
    maxMoves: 34,
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'bunny', stage: 2 }] },
      { index: 1, items: [{ family: 'teddy', stage: 2 }] },
      { index: 2, items: [{ family: 'bunny', stage: 1 }, { family: 'teddy', stage: 1 }] }
    ],
    rewardTokens: 65
  },
  {
    level: 12,
    chapter: 3,
    chapterTitle: 'The Real Merge Challenge',
    title: 'The Plushie Trio',
    difficulty: 'Easy-Medium',
    families: ['bunny', 'frog', 'kitten', 'teddy'],
    objectives: [
      { family: 'bunny', stage: 3, target: 1 },
      { family: 'frog', stage: 3, target: 1 },
      { family: 'kitten', stage: 2, target: 2 }
    ],
    maxMoves: 30,
    specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'bunny', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 1, items: [{ family: 'frog', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 2, items: [{ family: 'bunny', stage: 1 }, { family: 'frog', stage: 1 }] }
    ],
    rewardTokens: 65
  },
  {
    level: 13,
    chapter: 3,
    chapterTitle: 'The Real Merge Challenge',
    title: 'Three Big Buddies',
    difficulty: 'Easy-Medium',
    families: ['teddy', 'duck', 'kitten', 'frog'],
    objectives: [
      { family: 'teddy', stage: 3, target: 1 },
      { family: 'duck', stage: 3, target: 1 },
      { family: 'kitten', stage: 3, target: 1 }
    ],
    maxMoves: 33,
    specialBaskets: [{ index: 0, kind: 'sleepy', sleepTurns: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'duck', stage: 2 }] },
      { index: 1, items: [{ family: 'kitten', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 2, items: [{ family: 'duck', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 70
  },
  {
    level: 14,
    chapter: 3,
    chapterTitle: 'The Real Merge Challenge',
    title: 'Froggy Family',
    difficulty: 'Easy-Medium',
    families: ['frog', 'bunny', 'duck', 'teddy'],
    objectives: [
      { family: 'frog', stage: 3, target: 2 },
      { family: 'bunny', stage: 3, target: 1 }
    ],
    maxMoves: 33,
    specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'frog', stage: 2 }, { family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 2, items: [{ family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 70
  },
  {
    level: 15,
    chapter: 3,
    chapterTitle: 'The Real Merge Challenge',
    title: "Teddy's Giant Dream",
    difficulty: 'Easy-Medium',
    hint: 'Merge 3 Big Teddies to crown Giant Teddy & unlock Bunny SWAP!',
    families: ['teddy', 'bunny', 'frog'],
    objectives: [{ family: 'teddy', stage: 4, target: 1 }],
    maxMoves: 34,
    specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 3 }] },
      { index: 1, items: [{ family: 'teddy', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 1 }] }
    ],
    abilityMilestone: { abilityId: 'swap', isUpgrade: false },
    rewardTokens: 80
  },

  // ==================== CHAPTER 4: GIANT PLUSHIE DREAMS (16-20) ====================
  {
    level: 16,
    chapter: 4,
    chapterTitle: 'Giant Plushie Dreams',
    title: "Froggy's Giant Jump",
    difficulty: 'Medium',
    hint: 'Crown Giant Froggy and Medium Bunny! Use Froggy Hop on the Sleepy Basket.',
    families: ['frog', 'bunny', 'teddy'],
    objectives: [
      { family: 'frog', stage: 4, target: 1 },
      { family: 'bunny', stage: 2, target: 1 }
    ],
    maxMoves: 36,
    specialBaskets: [{ index: 4, kind: 'sleepy', sleepTurns: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'frog', stage: 3 }] },
      { index: 1, items: [{ family: 'frog', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'frog', stage: 2 }] },
      { index: 4, items: [{ family: 'frog', stage: 1 }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 80
  },
  {
    level: 17,
    chapter: 4,
    chapterTitle: 'Giant Plushie Dreams',
    title: "Bunny's Big Dream",
    difficulty: 'Medium',
    families: ['bunny', 'kitten', 'teddy', 'frog'],
    objectives: [
      { family: 'bunny', stage: 4, target: 1 },
      { family: 'kitten', stage: 2, target: 1 }
    ],
    maxMoves: 36,
    specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'bunny', stage: 3 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 2, items: [{ family: 'bunny', stage: 2 }] },
      { index: 3, items: [{ family: 'bunny', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 85
  },
  {
    level: 18,
    chapter: 4,
    chapterTitle: 'Giant Plushie Dreams',
    title: "Ducky's Floating Castle",
    difficulty: 'Medium',
    hint: 'New Mystery Basket! Tap it or merge nearby to unwrap the hidden plushie inside.',
    families: ['duck', 'kitten', 'bunny', 'teddy'],
    objectives: [
      { family: 'duck', stage: 4, target: 1 },
      { family: 'kitten', stage: 2, target: 1 }
    ],
    maxMoves: 36,
    specialBaskets: [{ index: 2, kind: 'mystery' }],
    initialBaskets: [
      { index: 0, items: [{ family: 'duck', stage: 3 }] },
      { index: 1, items: [{ family: 'duck', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 2, items: [{ family: 'duck', stage: 2, hidden: true }, { family: 'kitten', stage: 1 }] },
      { index: 3, items: [{ family: 'duck', stage: 1 }] }
    ],
    rewardTokens: 85
  },
  {
    level: 19,
    chapter: 4,
    chapterTitle: 'Giant Plushie Dreams',
    title: "Kitty's Giant Discovery",
    difficulty: 'Medium',
    families: ['kitten', 'frog', 'duck', 'bunny'],
    objectives: [
      { family: 'kitten', stage: 4, target: 1 },
      { family: 'frog', stage: 2, target: 1 }
    ],
    maxMoves: 36,
    specialBaskets: [{ index: 2, kind: 'mystery' }],
    initialBaskets: [
      { index: 0, items: [{ family: 'kitten', stage: 3 }] },
      { index: 1, items: [{ family: 'kitten', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 2, items: [{ family: 'kitten', stage: 2, hidden: true }, { family: 'frog', stage: 1 }] },
      { index: 3, items: [{ family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 90
  },
  {
    level: 20,
    chapter: 4,
    chapterTitle: 'Giant Plushie Dreams',
    title: 'The Teddy Celebration',
    difficulty: 'Medium',
    hint: 'Crown Giant Teddy + 2 Medium plushies from different families to unlock Ducky FLOAT!',
    families: ['teddy', 'duck', 'bunny', 'frog'],
    objectives: [
      { family: 'teddy', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 2, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 39,
    specialBaskets: [{ index: 0, kind: 'sleepy', sleepTurns: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 3 }] },
      { index: 1, items: [{ family: 'teddy', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 1 }, { family: 'bunny', stage: 1 }] }
    ],
    abilityMilestone: { abilityId: 'float', isUpgrade: false },
    rewardTokens: 95
  },

  // ==================== CHAPTER 5: THE BASKET MASTERS (21-25) ====================
  {
    level: 21,
    chapter: 5,
    chapterTitle: 'The Basket Masters',
    title: 'Three Big Treasures',
    difficulty: 'Medium-Hard',
    hint: 'New Bouncy Basket! It shifts its plushies after every merge.',
    families: ['teddy', 'frog', 'kitten', 'duck'],
    objectives: [
      { family: 'teddy', stage: 3, target: 1 },
      { family: 'frog', stage: 3, target: 1 },
      { family: 'kitten', stage: 3, target: 1 }
    ],
    maxMoves: 34,
    specialBaskets: [{ index: 2, kind: 'bouncy' }],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 1, items: [{ family: 'frog', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 2, items: [{ family: 'kitten', stage: 2 }, { family: 'teddy', stage: 1 }] }
    ],
    rewardTokens: 95
  },
  {
    level: 22,
    chapter: 5,
    chapterTitle: 'The Basket Masters',
    title: "Frog's Giant Adventure",
    difficulty: 'Medium-Hard',
    families: ['frog', 'bunny', 'duck', 'teddy'],
    objectives: [{ family: 'frog', stage: 4, target: 1 }],
    maxMoves: 34,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'frog', stage: 3 }] },
      { index: 1, items: [{ family: 'frog', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'frog', stage: 2, hidden: true }, { family: 'frog', stage: 1 }] }
    ],
    rewardTokens: 95
  },
  {
    level: 23,
    chapter: 5,
    chapterTitle: 'The Basket Masters',
    title: "Bunny's Secret Garden",
    difficulty: 'Medium-Hard',
    families: ['bunny', 'teddy', 'frog', 'kitten'],
    objectives: [
      { family: 'bunny', stage: 4, target: 1 },
      { family: 'teddy', stage: 2, target: 1 }
    ],
    maxMoves: 37,
    specialBaskets: [{ index: 2, kind: 'bouncy' }],
    initialBaskets: [
      { index: 0, items: [{ family: 'bunny', stage: 3 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 2, items: [{ family: 'bunny', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 100
  },
  {
    level: 24,
    chapter: 5,
    chapterTitle: 'The Basket Masters',
    title: 'The Four-Basket Puzzle',
    difficulty: 'Medium-Hard',
    hint: 'Create 4 Big plushies from four different families! Untie Basket 5 early.',
    families: ['teddy', 'frog', 'bunny', 'duck'],
    objectives: [
      { family: 'any', stage: 3, target: 4, distinctFamilies: true, label: '4 Diff Big' }
    ],
    maxMoves: 43,
    specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'duck', stage: 2 }] },
      { index: 2, items: [{ family: 'teddy', stage: 1 }, { family: 'bunny', stage: 1 }] },
      { index: 3, items: [{ family: 'frog', stage: 1 }, { family: 'duck', stage: 1 }] }
    ],
    rewardTokens: 105
  },
  {
    level: 25,
    chapter: 5,
    chapterTitle: 'The Basket Masters',
    title: "Kitty's Secret",
    difficulty: 'Medium-Hard',
    hint: 'Evolve Kitty to unlock Kitty REVEAL and uncover every hidden Mystery plushie!',
    families: ['kitten', 'duck', 'bunny', 'teddy'],
    objectives: [
      { family: 'kitten', stage: 4, target: 1 },
      { family: 'duck', stage: 2, target: 1 }
    ],
    maxMoves: 37,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'kitten', stage: 3 }] },
      { index: 1, items: [{ family: 'kitten', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'kitten', stage: 2, hidden: true }, { family: 'bunny', stage: 1 }] },
      { index: 4, items: [{ family: 'duck', stage: 1, hidden: true }, { family: 'kitten', stage: 1 }] }
    ],
    abilityMilestone: { abilityId: 'reveal', isUpgrade: false },
    rewardTokens: 110
  },

  // ==================== CHAPTER 6: ABILITY ADVENTURES (26-30) ====================
  {
    level: 26,
    chapter: 6,
    chapterTitle: 'Ability Adventures',
    title: "Teddy's Big Mission",
    difficulty: 'Hard',
    families: ['teddy', 'frog', 'bunny', 'duck'],
    objectives: [
      { family: 'teddy', stage: 4, target: 1 },
      { family: 'frog', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [{ index: 2, kind: 'bouncy' }],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 3 }, { family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 1 }, { family: 'frog', stage: 1 }] }
    ],
    rewardTokens: 110
  },
  {
    level: 27,
    chapter: 6,
    chapterTitle: 'Ability Adventures',
    title: "Ducky's Sky Adventure",
    difficulty: 'Hard',
    families: ['duck', 'bunny', 'teddy', 'frog'],
    objectives: [
      { family: 'duck', stage: 4, target: 1 },
      { family: 'bunny', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 2 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'duck', stage: 3 }, { family: 'bunny', stage: 2 }] },
      { index: 1, items: [{ family: 'duck', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'duck', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'duck', stage: 1 }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 115
  },
  {
    level: 28,
    chapter: 6,
    chapterTitle: 'Ability Adventures',
    title: 'Cuddle Combo',
    difficulty: 'Hard',
    hint: 'Chain 3 merges in a row for CUDDLE COMBO bonus ★ while crafting 2 Big + 4 Diff Medium!',
    families: ['teddy', 'frog', 'bunny', 'duck'],
    objectives: [
      { family: 'any', stage: 3, target: 2, label: 'Any Big' },
      { family: 'any', stage: 2, target: 4, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 35,
    specialBaskets: [{ index: 4, kind: 'locked', mergesToUnlock: 2 }],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 1 }, { family: 'frog', stage: 1 }] },
      { index: 3, items: [{ family: 'bunny', stage: 1 }, { family: 'duck', stage: 1 }] }
    ],
    rewardTokens: 115
  },
  {
    level: 29,
    chapter: 6,
    chapterTitle: 'Ability Adventures',
    title: "Froggy's Challenge",
    difficulty: 'Hard',
    families: ['frog', 'kitten', 'teddy', 'duck'],
    objectives: [
      { family: 'frog', stage: 4, target: 1 },
      { family: 'kitten', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 3 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'frog', stage: 3 }, { family: 'kitten', stage: 2 }] },
      { index: 1, items: [{ family: 'frog', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 2, items: [{ family: 'frog', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'frog', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 120
  },
  {
    level: 30,
    chapter: 6,
    chapterTitle: 'Ability Adventures',
    title: 'Super Teddy',
    difficulty: 'Hard',
    hint: 'Evolve Teddy to upgrade Hug into SUPER HUG (hold 2 plushies outside at once)!',
    families: ['teddy', 'bunny', 'duck', 'kitten'],
    objectives: [
      { family: 'teddy', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 2, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 39,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 2 },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 3 }, { family: 'bunny', stage: 1 }] },
      { index: 1, items: [{ family: 'teddy', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 1 }, { family: 'duck', stage: 1 }] }
    ],
    abilityMilestone: { abilityId: 'hug', isUpgrade: true },
    rewardTokens: 125
  },

  // ==================== CHAPTER 7: PLUSHIE STRATEGISTS (31-35) ====================
  {
    level: 31,
    chapter: 7,
    chapterTitle: 'Plushie Strategists',
    title: 'The Big Collection',
    difficulty: 'Hard',
    hint: 'Craft 4 Big plushies from 4 different families while navigating the Bouncy Basket!',
    families: ['teddy', 'frog', 'bunny', 'kitten'],
    objectives: [
      { family: 'any', stage: 3, target: 4, distinctFamilies: true, label: '4 Diff Big' }
    ],
    maxMoves: 43,
    specialBaskets: [{ index: 2, kind: 'bouncy' }],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'kitten', stage: 2 }] },
      { index: 2, items: [{ family: 'teddy', stage: 1 }, { family: 'kitten', stage: 1 }] },
      { index: 3, items: [{ family: 'frog', stage: 1 }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 125
  },
  {
    level: 32,
    chapter: 7,
    chapterTitle: 'Plushie Strategists',
    title: "Bunny's Giant Party",
    difficulty: 'Hard',
    families: ['bunny', 'teddy', 'duck', 'kitten'],
    objectives: [
      { family: 'bunny', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 3, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 42,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'bunny', stage: 3 }, { family: 'teddy', stage: 1 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'bunny', stage: 2, hidden: true }, { family: 'kitten', stage: 1 }] },
      { index: 3, items: [{ family: 'bunny', stage: 1 }, { family: 'teddy', stage: 1 }] }
    ],
    rewardTokens: 130
  },
  {
    level: 33,
    chapter: 7,
    chapterTitle: 'Plushie Strategists',
    title: "Kitty's Treasure Hunt",
    difficulty: 'Hard',
    families: ['kitten', 'duck', 'frog', 'bunny'],
    objectives: [
      { family: 'kitten', stage: 4, target: 1 },
      { family: 'duck', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'kitten', stage: 3 }, { family: 'duck', stage: 2 }] },
      { index: 1, items: [{ family: 'kitten', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'kitten', stage: 2, hidden: true }, { family: 'frog', stage: 1 }] },
      { index: 4, items: [{ family: 'duck', stage: 1, hidden: true }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 130
  },
  {
    level: 34,
    chapter: 7,
    chapterTitle: 'Plushie Strategists',
    title: 'Super Froggy',
    difficulty: 'Hard',
    hint: 'Evolve Froggy to upgrade Hop into SUPER HOP (wakes Sleepy baskets on landing)!',
    families: ['frog', 'teddy', 'bunny', 'duck'],
    objectives: [
      { family: 'frog', stage: 4, target: 1 },
      { family: 'frog', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 3 },
      { index: 4, kind: 'sleepy', sleepTurns: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'frog', stage: 3 }, { family: 'teddy', stage: 1 }] },
      { index: 1, items: [{ family: 'frog', stage: 3 }, { family: 'frog', stage: 2 }] },
      { index: 2, items: [{ family: 'frog', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 4, items: [{ family: 'frog', stage: 2 }, { family: 'frog', stage: 1 }] }
    ],
    abilityMilestone: { abilityId: 'hop', isUpgrade: true },
    rewardTokens: 135
  },
  {
    level: 35,
    chapter: 7,
    chapterTitle: 'Plushie Strategists',
    title: "Teddy's Friendship Festival",
    difficulty: 'Hard',
    hint: 'Complete this festival to earn Friendship Bunting for My Cozy Room!',
    families: ['teddy', 'frog', 'bunny', 'kitten'],
    objectives: [
      { family: 'teddy', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 3, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 42,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 3 }, { family: 'frog', stage: 1 }] },
      { index: 1, items: [{ family: 'teddy', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2, hidden: true }, { family: 'kitten', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 1 }, { family: 'frog', stage: 1 }] }
    ],
    rewardDecorId: 'friendship_banner',
    rewardTokens: 145
  },

  // ==================== CHAPTER 8: ADVANCED EVOLUTION (36-40) ====================
  {
    level: 36,
    chapter: 8,
    chapterTitle: 'Advanced Evolution',
    title: 'The Four Giants',
    difficulty: 'Very Hard',
    hint: 'Create 4 Big plushies from 4 different families with Bouncy & Mystery baskets!',
    families: ['teddy', 'frog', 'bunny', 'duck'],
    objectives: [
      { family: 'any', stage: 3, target: 4, distinctFamilies: true, label: '4 Diff Big' }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'duck', stage: 2 }] },
      { index: 2, items: [{ family: 'teddy', stage: 1 }, { family: 'duck', stage: 1 }] },
      { index: 4, items: [{ family: 'frog', stage: 1, hidden: true }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 140
  },
  {
    level: 37,
    chapter: 8,
    chapterTitle: 'Advanced Evolution',
    title: "Ducky's Giant Adventure",
    difficulty: 'Very Hard',
    families: ['duck', 'kitten', 'teddy', 'frog'],
    objectives: [
      { family: 'duck', stage: 4, target: 1 },
      { family: 'kitten', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'locked', mergesToUnlock: 2 },
      { index: 4, kind: 'sleepy', sleepTurns: 3 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'duck', stage: 3 }, { family: 'kitten', stage: 2 }] },
      { index: 2, items: [{ family: 'duck', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 3, items: [{ family: 'duck', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 4, items: [{ family: 'duck', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 145
  },
  {
    level: 38,
    chapter: 8,
    chapterTitle: 'Advanced Evolution',
    title: 'Super Bunny',
    difficulty: 'Very Hard',
    hint: 'Evolve Bunny to upgrade Swap into SUPER SWAP (swap baskets with supply)!',
    families: ['bunny', 'kitten', 'frog', 'teddy'],
    objectives: [
      { family: 'bunny', stage: 4, target: 1 },
      { family: 'bunny', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'bunny', stage: 3 }, { family: 'kitten', stage: 1 }] },
      { index: 1, items: [{ family: 'bunny', stage: 3 }, { family: 'bunny', stage: 2 }] },
      { index: 2, items: [{ family: 'bunny', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 3, items: [{ family: 'bunny', stage: 2 }, { family: 'bunny', stage: 1 }] }
    ],
    abilityMilestone: { abilityId: 'swap', isUpgrade: true },
    rewardTokens: 150
  },
  {
    level: 39,
    chapter: 8,
    chapterTitle: 'Advanced Evolution',
    title: "Kitty's Magical World",
    difficulty: 'Very Hard',
    families: ['kitten', 'teddy', 'bunny', 'duck'],
    objectives: [
      { family: 'kitten', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 3, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 42,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 2 },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'kitten', stage: 3 }, { family: 'teddy', stage: 1 }] },
      { index: 1, items: [{ family: 'kitten', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'kitten', stage: 1 }, { family: 'duck', stage: 1 }] },
      { index: 4, items: [{ family: 'kitten', stage: 2, hidden: true }, { family: 'teddy', stage: 1 }] }
    ],
    rewardTokens: 150
  },
  {
    level: 40,
    chapter: 8,
    chapterTitle: 'Advanced Evolution',
    title: 'The Giant Teddy Challenge',
    difficulty: 'Very Hard',
    families: ['teddy', 'frog', 'bunny', 'duck'],
    objectives: [
      { family: 'teddy', stage: 4, target: 1 },
      { family: 'frog', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 3 }, { family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 1 }, { family: 'frog', stage: 1 }] }
    ],
    rewardTokens: 155
  },

  // ==================== CHAPTER 9: THE ULTIMATE PLUSHIE CHALLENGE (41-45) ====================
  {
    level: 41,
    chapter: 9,
    chapterTitle: 'The Ultimate Plushie Challenge',
    title: "Froggy's Final Leap",
    difficulty: 'Very Hard',
    families: ['frog', 'bunny', 'kitten', 'teddy'],
    objectives: [
      { family: 'frog', stage: 4, target: 1 },
      { family: 'bunny', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 2 },
      { index: 4, kind: 'locked', mergesToUnlock: 3 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'frog', stage: 3 }, { family: 'bunny', stage: 2 }] },
      { index: 1, items: [{ family: 'frog', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 2, items: [{ family: 'frog', stage: 2 }, { family: 'kitten', stage: 1 }] },
      { index: 3, items: [{ family: 'frog', stage: 1 }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 160
  },
  {
    level: 42,
    chapter: 9,
    chapterTitle: 'The Ultimate Plushie Challenge',
    title: "Ducky's Superpower",
    difficulty: 'Very Hard',
    hint: 'Evolve Ducky to upgrade Float into SUPER FLOAT (suspend 2 plushies at once)!',
    families: ['duck', 'teddy', 'frog', 'kitten'],
    objectives: [
      { family: 'duck', stage: 4, target: 1 },
      { family: 'teddy', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'sleepy', sleepTurns: 3 },
      { index: 4, kind: 'locked', mergesToUnlock: 3 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'duck', stage: 3 }, { family: 'teddy', stage: 2 }] },
      { index: 1, items: [{ family: 'duck', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 2, items: [{ family: 'duck', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 3, items: [{ family: 'duck', stage: 1 }, { family: 'teddy', stage: 1 }] }
    ],
    abilityMilestone: { abilityId: 'float', isUpgrade: true },
    rewardTokens: 165
  },
  {
    level: 43,
    chapter: 9,
    chapterTitle: 'The Ultimate Plushie Challenge',
    title: 'Five-Family Challenge',
    difficulty: 'Very Hard',
    hint: 'All 5 plushie families join in — craft 4 Big plushies from 4 different families!',
    families: ['teddy', 'frog', 'bunny', 'duck', 'kitten'],
    objectives: [
      { family: 'any', stage: 3, target: 4, distinctFamilies: true, label: '4 Diff Big' }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'duck', stage: 2 }] },
      { index: 2, items: [{ family: 'kitten', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 4, items: [{ family: 'frog', stage: 1, hidden: true }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 165
  },
  {
    level: 44,
    chapter: 9,
    chapterTitle: 'The Ultimate Plushie Challenge',
    title: "Kitty's Giant Collection",
    difficulty: 'Very Hard',
    families: ['kitten', 'teddy', 'bunny', 'duck'],
    objectives: [
      { family: 'kitten', stage: 4, target: 1 },
      { family: 'teddy', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'locked', mergesToUnlock: 2 },
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'kitten', stage: 3 }, { family: 'teddy', stage: 2 }] },
      { index: 2, items: [{ family: 'kitten', stage: 2, hidden: true }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'kitten', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 4, items: [{ family: 'teddy', stage: 1, hidden: true }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 170
  },
  {
    level: 45,
    chapter: 9,
    chapterTitle: 'The Ultimate Plushie Challenge',
    title: "Bunny's Grand Adventure",
    difficulty: 'Very Hard',
    families: ['bunny', 'duck', 'frog', 'kitten'],
    objectives: [
      { family: 'bunny', stage: 4, target: 1 },
      { family: 'duck', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'sleepy', sleepTurns: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'bunny', stage: 3 }, { family: 'duck', stage: 2 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 2, items: [{ family: 'bunny', stage: 2 }, { family: 'frog', stage: 1 }] },
      { index: 4, items: [{ family: 'bunny', stage: 1 }, { family: 'duck', stage: 1 }] }
    ],
    rewardTokens: 175
  },

  // ==================== CHAPTER 10: THE GRAND PLUSHIE PARTY (46-50) ====================
  {
    level: 46,
    chapter: 10,
    chapterTitle: 'The Grand Plushie Party',
    title: 'Super Kitty',
    difficulty: 'Expert',
    hint: 'Evolve Kitty to upgrade Reveal into SUPER REVEAL (reveals + upgrades 1 Mini in supply)!',
    families: ['kitten', 'teddy', 'bunny', 'duck'],
    objectives: [
      { family: 'kitten', stage: 4, target: 1 },
      { family: 'kitten', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'kitten', stage: 3 }, { family: 'teddy', stage: 1 }] },
      { index: 1, items: [{ family: 'kitten', stage: 3 }, { family: 'kitten', stage: 2 }] },
      { index: 2, items: [{ family: 'kitten', stage: 2, hidden: true }, { family: 'bunny', stage: 1 }] },
      { index: 4, items: [{ family: 'kitten', stage: 2, hidden: true }, { family: 'kitten', stage: 1 }] }
    ],
    abilityMilestone: { abilityId: 'reveal', isUpgrade: true },
    rewardTokens: 185
  },
  {
    level: 47,
    chapter: 10,
    chapterTitle: 'The Grand Plushie Party',
    title: 'The Five Big Friends',
    difficulty: 'Expert',
    hint: 'Create 5 Big plushies — one from every single plushie family!',
    families: ['teddy', 'frog', 'bunny', 'duck', 'kitten'],
    objectives: [
      { family: 'any', stage: 3, target: 5, distinctFamilies: true, label: '5 Family Big' }
    ],
    maxMoves: 53,
    specialBaskets: [
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'locked', mergesToUnlock: 2 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 2 }] },
      { index: 1, items: [{ family: 'bunny', stage: 2 }, { family: 'duck', stage: 2 }] },
      { index: 2, items: [{ family: 'kitten', stage: 2 }, { family: 'teddy', stage: 1 }] },
      { index: 3, items: [{ family: 'frog', stage: 1 }, { family: 'bunny', stage: 1 }] }
    ],
    rewardTokens: 200
  },
  {
    level: 48,
    chapter: 10,
    chapterTitle: 'The Grand Plushie Party',
    title: "Teddy's Ultimate Celebration",
    difficulty: 'Expert',
    families: ['teddy', 'frog', 'bunny', 'duck', 'kitten'],
    objectives: [
      { family: 'teddy', stage: 4, target: 1 },
      { family: 'any', stage: 2, target: 3, distinctFamilies: true, label: 'Diff Med' }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'locked', mergesToUnlock: 2 },
      { index: 2, kind: 'bouncy' },
      { index: 4, kind: 'sleepy', sleepTurns: 3 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'teddy', stage: 3 }, { family: 'frog', stage: 1 }] },
      { index: 2, items: [{ family: 'teddy', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 3, items: [{ family: 'teddy', stage: 2 }, { family: 'duck', stage: 1 }] },
      { index: 4, items: [{ family: 'teddy', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 210
  },
  {
    level: 49,
    chapter: 10,
    chapterTitle: 'The Grand Plushie Party',
    title: 'The Final Evolution',
    difficulty: 'Expert',
    families: ['frog', 'kitten', 'teddy', 'bunny', 'duck'],
    objectives: [
      { family: 'frog', stage: 4, target: 1 },
      { family: 'kitten', stage: 3, target: 1 }
    ],
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'locked', mergesToUnlock: 2 },
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'sleepy', sleepTurns: 2 }
    ],
    initialBaskets: [
      { index: 1, items: [{ family: 'frog', stage: 3 }, { family: 'kitten', stage: 2 }] },
      { index: 2, items: [{ family: 'frog', stage: 2, hidden: true }, { family: 'kitten', stage: 1 }] },
      { index: 3, items: [{ family: 'frog', stage: 2 }, { family: 'bunny', stage: 1 }] },
      { index: 4, items: [{ family: 'frog', stage: 1 }, { family: 'kitten', stage: 1 }] }
    ],
    rewardTokens: 225
  },
  {
    level: 50,
    chapter: 10,
    chapterTitle: 'The Grand Plushie Party',
    title: 'The Grand Plushie Party',
    difficulty: 'Expert',
    hint: 'Finale! Create 1 Giant plushie of any family + 1 Big plushie of a different family!',
    families: ['teddy', 'frog', 'bunny', 'duck', 'kitten'],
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
    maxMoves: 43,
    specialBaskets: [
      { index: 0, kind: 'bouncy' },
      { index: 2, kind: 'sleepy', sleepTurns: 2 },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'teddy', stage: 3 }, { family: 'bunny', stage: 2 }] },
      { index: 1, items: [{ family: 'teddy', stage: 2 }, { family: 'frog', stage: 2 }] },
      { index: 2, items: [{ family: 'bunny', stage: 2 }, { family: 'duck', stage: 2 }] },
      { index: 3, items: [{ family: 'teddy', stage: 2 }, { family: 'kitten', stage: 2 }] },
      { index: 4, items: [{ family: 'teddy', stage: 1, hidden: true }, { family: 'bunny', stage: 1 }] }
    ],
    rewardDecorId: 'grand_trophy',
    isFinale: true,
    rewardTokens: 350
  },
  ...LEVELS_51_TO_100
];

export function getLevelConfig(levelNum: number): LevelConfig {
  const idx = Math.max(0, Math.min(LEVELS.length - 1, levelNum - 1));
  return LEVELS[idx];
}

export function stageUnits(st: PlushieStage): number {
  return st === 1 ? 1 : st === 2 ? 3 : st === 3 ? 9 : 27;
}

/**
 * Generates a lean, balanced, mathematically solvable supply queue tailored to
 * each level's objectives (including fixed-family, distinct-family, and any-family goals).
 */
export function buildSupplyQueue(config: LevelConfig, seedOffset = 0): SupplySpec[] {
  const queue: SupplySpec[] = [];

  if (seedOffset === 0 && config.supplyOrder) {
    queue.push(...config.supplyOrder.map((x) => ({ ...x, stage: 1 as PlushieStage })));
  }

  let seed = (config.level * 7919 + 104729 + seedOffset * 997) >>> 0;
  const rand = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  // Resolve concrete family demands for fixed & flexible objectives
  const fixedFamilies: PlushieFamilyId[] = [];
  for (const obj of config.objectives) {
    if (obj.family !== 'any' && !fixedFamilies.includes(obj.family)) {
      fixedFamilies.push(obj.family);
    }
  }

  const pool: PlushieFamilyId[] = [];
  const objWeight = config.level <= 3 ? 3 : 2;
  for (const f of config.families) {
    const weight = fixedFamilies.includes(f) ? objWeight : 1;
    for (let i = 0; i < weight; i++) {
      pool.push(f);
    }
  }

  // Emergency refill wave if a player ever empties the initial supply
  if (seedOffset > 0) {
    const refill: SupplySpec[] = [];
    for (let k = 0; k < 4; k++) {
      const fam = pool[Math.floor(rand() * pool.length)];
      refill.push({ family: fam, stage: 1 }, { family: fam, stage: 1 }, { family: fam, stage: 1 });
    }
    if (config.level >= 4) {
      const capFam = fixedFamilies[Math.floor(rand() * fixedFamilies.length)] ?? pool[0];
      refill.push({ family: capFam, stage: 1, isCapsule: true });
    }
    for (let i = refill.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = refill[i];
      refill[i] = refill[j];
      refill[j] = tmp;
    }
    return refill;
  }

  const haveByFam = new Map<PlushieFamilyId, number>();
  for (const b of config.initialBaskets ?? []) {
    for (const it of b.items) {
      haveByFam.set(it.family, (haveByFam.get(it.family) ?? 0) + stageUnits(it.stage));
    }
  }
  for (const it of queue) {
    haveByFam.set(it.family, (haveByFam.get(it.family) ?? 0) + stageUnits(it.stage));
  }

  // Build per-family unit requirements across all objectives
  const demandByFam = new Map<PlushieFamilyId, number>();
  const addDemand = (fam: PlushieFamilyId, units: number) => {
    demandByFam.set(fam, (demandByFam.get(fam) ?? 0) + units);
  };

  // First pass: fixed-family objectives
  for (const obj of config.objectives) {
    if (obj.family !== 'any') {
      addDemand(obj.family, obj.target * stageUnits(obj.stage));
    }
  }

  // Second pass: flexible ('any') objectives
  const claimedAnyFamilies = new Set<PlushieFamilyId>();
  for (const obj of config.objectives) {
    if (obj.family !== 'any') continue;

    if (obj.distinctFamilies) {
      // Choose obj.target distinct families from config.families
      const candidates = config.families.filter((f) => {
        if (obj.excludeOtherObjectiveFamilies && (fixedFamilies.includes(f) || claimedAnyFamilies.has(f))) {
          return false;
        }
        return true;
      });
      const chosen = candidates.slice(0, obj.target);
      for (const fam of chosen) {
        claimedAnyFamilies.add(fam);
        const existing = demandByFam.get(fam) ?? 0;
        const need = stageUnits(obj.stage);
        // Only raise demand if not already covered by a higher-stage objective of the same family
        if (existing < need) {
          demandByFam.set(fam, need);
        }
      }
    } else {
      // Non-distinct 'any' (e.g. L28: 2 Big plushies of any family)
      const chosen = config.families.slice(0, obj.target);
      for (const fam of chosen) {
        const existing = demandByFam.get(fam) ?? 0;
        const need = stageUnits(obj.stage);
        if (existing < need) {
          demandByFam.set(fam, need);
        }
      }
    }
  }

  const generated: SupplySpec[] = [];

  // 1. Guarantee enough objective plushies (in clean Stage 1 Mini triplets) to complete every goal within maxMoves
  for (const [fam, neededUnits] of demandByFam.entries()) {
    const haveUnits = haveByFam.get(fam) ?? 0;
    const deficit = Math.max(0, neededUnits - haveUnits);

    const tripletsNeeded = Math.ceil(deficit / 3);
    for (let t = 0; t < tripletsNeeded; t++) {
      generated.push(
        { family: fam, stage: 1 },
        { family: fam, stage: 1 },
        { family: fam, stage: 1 }
      );
      haveByFam.set(fam, (haveByFam.get(fam) ?? 0) + 3);
    }
  }

  // 2. Add a modest buffer of mixed triplets for sorting variety (kept lean so move limits stay fair)
  const bufferTriplets =
    config.level <= 2
      ? 1
      : config.level <= 5
      ? 1
      : config.level <= 15
      ? 2
      : 3;

  const bufferSpecs: SupplySpec[] = [];
  for (let b = 0; b < bufferTriplets; b++) {
    const fam = pool[Math.floor(rand() * pool.length)];
    bufferSpecs.push(
      { family: fam, stage: 1 },
      { family: fam, stage: 1 },
      { family: fam, stage: 1 }
    );
  }

  // 3. Add a few Mystery Surprise Capsules from Level 4 onward (always Stage 1 Mini)
  if (config.level >= 4) {
    const capsuleCount = config.level <= 10 ? 1 : config.level <= 30 ? 2 : 3;
    const capPool = Array.from(demandByFam.keys());
    for (let c = 0; c < capsuleCount; c++) {
      const capFam = capPool[Math.floor(rand() * capPool.length)] ?? pool[0];
      bufferSpecs.push({ family: capFam, stage: 1, isCapsule: true });
    }
  }

  // 4. Shuffle objective plushies in tight chunks so needed toys arrive reliably within maxMoves
  const chunkSize = 6;
  for (let start = 0; start < generated.length; start += chunkSize) {
    const end = Math.min(generated.length, start + chunkSize);
    for (let i = end - 1; i > start; i--) {
      const j = start + Math.floor(rand() * (i - start + 1));
      const tmp = generated[i];
      generated[i] = generated[j];
      generated[j] = tmp;
    }
  }

  // Append buffer specs after core objective plushies (with 1 buffer triplet lightly interleaved mid-queue on later levels)
  if (config.level >= 6 && bufferSpecs.length >= 3 && generated.length >= 6) {
    const mid = Math.min(generated.length, 6);
    generated.splice(mid, 0, ...bufferSpecs.splice(0, 3));
  }

  queue.push(...generated, ...bufferSpecs);
  return queue;
}
