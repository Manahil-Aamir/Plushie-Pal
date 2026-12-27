import { AbilityDef, AbilityId, PlushieFamilyId } from '../types';

export const ABILITIES: Record<AbilityId, AbilityDef> = {
  hug: {
    id: 'hug',
    family: 'teddy',
    unlockLevel: 5,
    upgradeLevel: 30,
    baseName: 'Teddy Hug',
    upgradeName: 'Super Hug',
    icon: '🤗',
    baseDesc: 'Hold 1 plushie safely outside the baskets to free up space!',
    upgradeDesc: 'Hold up to 2 plushies outside the baskets at the same time!',
    color: '#d97343',
    hex: 0xd97343
  },
  hop: {
    id: 'hop',
    family: 'frog',
    unlockLevel: 10,
    upgradeLevel: 34,
    baseName: 'Froggy Hop',
    upgradeName: 'Super Hop',
    icon: '🐸',
    baseDesc: 'Tap ANY plushie in any slot (even buried ones or in Sleepy baskets) to hop it into another basket!',
    upgradeDesc: 'Hop ANY plushie from any slot anywhere AND wake up Sleepy baskets on landing!',
    color: '#2ec98b',
    hex: 0x2ec98b
  },
  swap: {
    id: 'swap',
    family: 'bunny',
    unlockLevel: 15,
    upgradeLevel: 38,
    baseName: 'Bunny Swap',
    upgradeName: 'Super Swap',
    icon: '🐰',
    baseDesc: 'Exchange the positions of any two plushies in baskets!',
    upgradeDesc: 'Swap any two plushies across baskets or supply! Earn +1 charge per Bunny evolution.',
    color: '#ff5c93',
    hex: 0xff5c93
  },
  float: {
    id: 'float',
    family: 'duck',
    unlockLevel: 20,
    upgradeLevel: 42,
    baseName: 'Ducky Float',
    upgradeName: 'Super Float',
    icon: '🫧',
    baseDesc: 'Suspend 1 plushie in a bubble above its basket to free a slot!',
    upgradeDesc: 'Suspend up to 2 plushies in bubbles above baskets at once!',
    color: '#f0a800',
    hex: 0xffb800
  },
  reveal: {
    id: 'reveal',
    family: 'kitten',
    unlockLevel: 25,
    upgradeLevel: 46,
    baseName: 'Kitty Reveal',
    upgradeName: 'Super Reveal',
    icon: '🔍',
    baseDesc: 'Reveal all hidden Mystery plushies & preview the next 3 in supply!',
    upgradeDesc: 'Reveal all hidden plushies, preview supply, AND upgrade 1 Mini in supply!',
    color: '#ff7b54',
    hex: 0xff7b54
  }
};

export const ABILITY_ORDER: AbilityId[] = ['hug', 'hop', 'swap', 'float', 'reveal'];

export function getAbilityByFamily(family: PlushieFamilyId): AbilityDef {
  for (const id of ABILITY_ORDER) {
    if (ABILITIES[id].family === family) return ABILITIES[id];
  }
  const bonusMap: Partial<Record<PlushieFamilyId, AbilityId>> = {
    panda: 'hug',
    piglet: 'swap',
    whale: 'float',
    dino: 'hop',
    puppy: 'reveal'
  };
  const mapped = bonusMap[family];
  return mapped ? ABILITIES[mapped] : ABILITIES.hug;
}

export function getAbilityForMilestoneLevel(
  levelNum: number
): { ability: AbilityDef; isUpgrade: boolean } | null {
  for (const id of ABILITY_ORDER) {
    const ab = ABILITIES[id];
    if (ab.unlockLevel === levelNum) return { ability: ab, isUpgrade: false };
    if (ab.upgradeLevel === levelNum) return { ability: ab, isUpgrade: true };
  }
  return null;
}

export function isAbilityUnlockedAtLevel(
  abilityId: AbilityId,
  highestUnlockedLevel: number,
  currentLevel: number,
  savedUnlocked: AbilityId[]
): boolean {
  const ab = ABILITIES[abilityId];
  const maxReached = Math.max(highestUnlockedLevel, currentLevel);
  return maxReached >= ab.unlockLevel || savedUnlocked.includes(abilityId);
}

export function isAbilityUpgradedAtLevel(
  abilityId: AbilityId,
  highestUnlockedLevel: number,
  currentLevel: number,
  savedUpgraded: AbilityId[]
): boolean {
  const ab = ABILITIES[abilityId];
  const maxReached = Math.max(highestUnlockedLevel, currentLevel);
  return maxReached >= ab.upgradeLevel || savedUpgraded.includes(abilityId);
}
