import { LEVELS } from '../data/levels';

export interface TutorialStep {
  id: string;
  title: string;
  icon: string;
  body: string;
  tip: string;
  highlightZone: 'board' | 'supply' | 'objectives' | 'abilities' | 'modes' | 'center';
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to Plushie Pals!',
    icon: '🧸',
    body: 'Organize adorable fleece plushies into cozy fabric baskets. Match 3 identical plushies in the same basket to squish and merge them!',
    tip: 'Tap or drag any plushie from the Supply Tray into an open basket.',
    highlightZone: 'center'
  },
  {
    id: 'supply',
    title: 'Pick from the Supply Tray',
    icon: '📦',
    body: 'Four plushies wait in your Supply Tray at the bottom, plus a NEXT preview chute on the right. Tap a plushie to select it, then tap a basket — or drag it straight in!',
    tip: 'You can also move the top plushie between unlocked baskets.',
    highlightZone: 'supply'
  },
  {
    id: 'merge',
    title: '3-to-1 Cozy Evolution!',
    icon: '✨',
    body: 'When 3 identical plushies meet in a basket, they squish together and evolve: Mini → Medium → Big → Giant! Chain merges quickly for Cuddle Combos and bonus tokens!',
    tip: 'Watch your Objectives at the top of the screen to see which evolutions win the level.',
    highlightZone: 'objectives'
  },
  {
    id: 'special_baskets',
    title: 'Special Baskets',
    icon: '❄️',
    body: 'As you progress, you will meet Ribbon (Locked), Mystery, Sleepy, Bouncy, Icy, Conveyor, and Golden baskets! Merge next to Icy baskets to thaw frost, and merge inside Golden baskets for bonus ★ Tokens.',
    tip: 'Need a hand? Tap the free 💡 HINT button anytime!',
    highlightZone: 'board'
  },
  {
    id: 'abilities',
    title: 'Abilities & Boosters',
    icon: '🤗',
    body: 'Evolving plushies charges their special abilities (Teddy Hug, Froggy Hop, Bunny Swap, Ducky Float, Kitty Reveal). You also have Undo, Shuffle, and +Basket boosters.',
    tip: 'Abilities do not cost a move when activated!',
    highlightZone: 'abilities'
  },
  {
    id: 'modes',
    title: 'Daily, Endless, Bosses & Care',
    icon: '🌟',
    body: `Beyond the ${LEVELS.length}-level campaign, try solver-verified Daily Challenges, Endless Waves, multi-phase Boss Challenges, Plushie Care mini-games, the Level Editor, and decorating your Cozy Room!`,
    tip: 'You can replay this guide anytime from Settings.',
    highlightZone: 'modes'
  }
];

export interface TutorialProgressData {
  completed: boolean;
  skipped: boolean;
  lastStep: number;
}

const TUTORIAL_KEY = 'plushie_pals_tutorial_v1';
const memoryTutorialStore = new Map<string, string>();

export function loadTutorialProgress(): TutorialProgressData {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(TUTORIAL_KEY)
        : memoryTutorialStore.get(TUTORIAL_KEY) ?? null;
    if (!raw) return { completed: false, skipped: false, lastStep: 0 };
    const p = JSON.parse(raw) as Partial<TutorialProgressData>;
    return {
      completed: Boolean(p.completed),
      skipped: Boolean(p.skipped),
      lastStep: Number.isFinite(p.lastStep) ? Math.max(0, Math.floor(p.lastStep!)) : 0
    };
  } catch {
    return { completed: false, skipped: false, lastStep: 0 };
  }
}

export function saveTutorialProgress(data: TutorialProgressData): void {
  const serialized = JSON.stringify(data);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(TUTORIAL_KEY, serialized);
      return;
    }
  } catch {
    // fallback
  }
  memoryTutorialStore.set(TUTORIAL_KEY, serialized);
}
