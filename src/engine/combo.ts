export const COMBO_WINDOW_MS = 10000;

export interface ComboState {
  count: number;
  maxCombo: number;
  lastMergeTime: number;
}

export interface ComboMergeOutcome {
  combo: number;
  cuddleActive: boolean;
  bonusTokens: number;
}

export function createComboState(): ComboState {
  return {
    count: 0,
    maxCombo: 0,
    lastMergeTime: 0
  };
}

export function isCuddleComboActive(combo: ComboState): boolean {
  return combo.count >= 3;
}

export function isComboExpired(combo: ComboState, nowMs: number): boolean {
  return combo.count > 0 && combo.lastMergeTime > 0 && nowMs - combo.lastMergeTime > COMBO_WINDOW_MS;
}

export function resetComboState(combo: ComboState): boolean {
  if (combo.count === 0 && combo.lastMergeTime === 0) return false;
  combo.count = 0;
  combo.lastMergeTime = 0;
  return true;
}

export function recordComboMerge(combo: ComboState, nowMs: number): ComboMergeOutcome {
  if (combo.lastMergeTime > 0 && nowMs - combo.lastMergeTime <= COMBO_WINDOW_MS) {
    combo.count += 1;
  } else {
    combo.count = 1;
  }
  combo.lastMergeTime = nowMs;
  if (combo.count > combo.maxCombo) {
    combo.maxCombo = combo.count;
  }

  let bonusTokens = 0;
  if (combo.count >= 3) {
    bonusTokens = combo.count * 3;
  } else if (combo.count === 2) {
    bonusTokens = 3;
  }

  return {
    combo: combo.count,
    cuddleActive: combo.count >= 3,
    bonusTokens
  };
}
