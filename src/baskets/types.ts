import { BasketData, BasketKind } from '../types';

export interface BasketKindMeta {
  kind: BasketKind;
  name: string;
  shortLabel: string;
  icon: string;
  badgeColor: number;
  badgeTextColor: string;
  borderHex: number;
  tintHex: number | null;
  description: string;
  defaultMergesToUnlock?: number;
  defaultSleepTurns?: number;
  defaultIceLayers?: number;
  defaultConveyorDir?: 1 | -1;
  defaultGoldenBonus?: number;
}

export const ALL_BASKET_KINDS: BasketKind[] = [
  'normal',
  'locked',
  'mystery',
  'sleepy',
  'bouncy',
  'icy',
  'conveyor',
  'golden'
];

export const BASKET_KIND_META: Record<BasketKind, BasketKindMeta> = {
  normal: {
    kind: 'normal',
    name: 'Cozy Basket',
    shortLabel: 'Normal',
    icon: '🧺',
    badgeColor: 0xffe6f0,
    badgeTextColor: '#6b3456',
    borderHex: 0xff5c93,
    tintHex: null,
    description: 'Standard quilted fabric basket holding up to 3 plushies.'
  },
  locked: {
    kind: 'locked',
    name: 'Ribbon Basket',
    shortLabel: 'Locked',
    icon: '🎀',
    badgeColor: 0xffd1e3,
    badgeTextColor: '#8f1d4c',
    borderHex: 0xff4f8b,
    tintHex: 0xf7dce8,
    description: 'Tied shut with satin ribbon. Complete merges in other baskets to untie it.',
    defaultMergesToUnlock: 2
  },
  mystery: {
    kind: 'mystery',
    name: 'Mystery Basket',
    shortLabel: 'Mystery',
    icon: '❓',
    badgeColor: 0xe9dcff,
    badgeTextColor: '#4e268c',
    borderHex: 0x9966ff,
    tintHex: 0xeadcff,
    description: 'Hides plushies under cozy blankets. Tap or merge to peek inside!'
  },
  sleepy: {
    kind: 'sleepy',
    name: 'Sleepy Basket',
    shortLabel: 'Sleepy',
    icon: '💤',
    badgeColor: 0xd9ecff,
    badgeTextColor: '#1f4f85',
    borderHex: 0x5ca8ff,
    tintHex: 0xd8ecff,
    description: 'Accepts plushies, but naps too deeply to let plushies leave until merges wake it.',
    defaultSleepTurns: 2
  },
  bouncy: {
    kind: 'bouncy',
    name: 'Bouncy Basket',
    shortLabel: 'Bouncy',
    icon: '🌀',
    badgeColor: 0xcff7e6,
    badgeTextColor: '#166644',
    borderHex: 0x2ec98b,
    tintHex: 0xd7f9eb,
    description: 'Boings its plushies into a rotated order whenever another basket merges!'
  },
  icy: {
    kind: 'icy',
    name: 'Icy Basket',
    shortLabel: 'Icy',
    icon: '❄️',
    badgeColor: 0xcff4ff,
    badgeTextColor: '#0e5875',
    borderHex: 0x4cc9f0,
    tintHex: 0xc4f0ff,
    description: 'Frosted shut! Merge in an adjacent basket (or twice anywhere) to thaw each ice layer.',
    defaultIceLayers: 2
  },
  conveyor: {
    kind: 'conveyor',
    name: 'Conveyor Basket',
    shortLabel: 'Conveyor',
    icon: '➡️',
    badgeColor: 0xffe4c4,
    badgeTextColor: '#7a3f00',
    borderHex: 0xff8c42,
    tintHex: 0xffe8d1,
    description: 'Gently glides its top plushie to the next open basket in its arrow direction after a merge.',
    defaultConveyorDir: 1
  },
  golden: {
    kind: 'golden',
    name: 'Golden Basket',
    shortLabel: 'Golden',
    icon: '✨',
    badgeColor: 0xfff1a8,
    badgeTextColor: '#784400',
    borderHex: 0xffb800,
    tintHex: 0xfff2b2,
    description: 'Shimmering fleece weave! Merging inside grants bonus Soft Toy Tokens and +1 extra combo!',
    defaultGoldenBonus: 12
  }
};

export function isBasketFrozen(basket: BasketData): boolean {
  return basket.kind === 'icy' && (basket.iceLayers ?? 0) > 0;
}

export function isBasketUsableForPlacement(basket: BasketData, capacity = 3): boolean {
  if (basket.locked) return false;
  if (isBasketFrozen(basket)) return false;
  return basket.slots.length < capacity;
}

export function isBasketUsableForRemoval(basket: BasketData): boolean {
  if (basket.locked) return false;
  if (isBasketFrozen(basket)) return false;
  if (basket.kind === 'sleepy' && basket.sleepTurnsLeft > 0) return false;
  return basket.slots.length > 0;
}

export function getBasketStatusLabel(basket: BasketData, mergesDone: number): string | null {
  if (basket.locked) {
    const rem = Math.max(0, basket.unlockMergesNeeded - mergesDone);
    return `🎀 ${rem} left`;
  }
  if (isBasketFrozen(basket)) {
    return `❄️ Frost x${basket.iceLayers ?? 1}`;
  }
  if (basket.kind === 'sleepy' && basket.sleepTurnsLeft > 0) {
    return `💤 ${basket.sleepTurnsLeft}Z`;
  }
  if (basket.kind === 'conveyor') {
    return (basket.conveyorDir ?? 1) >= 0 ? '➡️ Belt' : '⬅️ Belt';
  }
  if (basket.kind === 'golden') {
    return `✨ +${basket.goldenBonus ?? 12}★`;
  }
  if (basket.kind === 'bouncy') {
    return '🌀 Bouncy';
  }
  if (basket.kind === 'mystery' && basket.slots.some((s) => s.hidden)) {
    return '❓ Peek';
  }
  return null;
}
