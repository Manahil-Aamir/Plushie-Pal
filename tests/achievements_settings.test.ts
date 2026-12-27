import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS_CATALOG, achievementTracker } from '../src/achievements';
import { saveManager } from '../src/platform';
import {
  KEYBOARD_SHORTCUTS,
  accessibilityManager,
  exportSaveToJson,
  formatShortcutsLegend,
  importSaveFromJson
} from '../src/settings';
import { TUTORIAL_STEPS, loadTutorialProgress, saveTutorialProgress } from '../src/tutorial';

describe('Feature 7 — Tutorial, Achievements, Accessibility & Save Export/Import', () => {
  it('provides a multi-step guided tutorial with completion/skip persistence', () => {
    expect(TUTORIAL_STEPS.length).toBeGreaterThanOrEqual(6);
    saveTutorialProgress({ completed: false, skipped: false, lastStep: 0 });
    expect(loadTutorialProgress().completed).toBe(false);

    saveTutorialProgress({ completed: true, skipped: false, lastStep: TUTORIAL_STEPS.length - 1 });
    expect(loadTutorialProgress().completed).toBe(true);
  });

  it('tracks 30+ achievements, unlocks automatically on thresholds, and claims token rewards once', () => {
    expect(ACHIEVEMENTS_CATALOG.length).toBeGreaterThanOrEqual(30);

    saveManager.resetForTest();
    achievementTracker.resetForTest();
    const startTokens = saveManager.getData().tokens;

    const u1 = achievementTracker.increment('totalMerges', 1);
    expect(u1.some((a) => a.id === 'merge_first')).toBe(true);
    expect(achievementTracker.getUnclaimedCount()).toBe(1);

    const claim = achievementTracker.claimReward('merge_first');
    expect(claim.ok).toBe(true);
    expect(claim.tokens).toBe(15);
    expect(saveManager.getData().tokens).toBe(startTokens + 15);

    // Double-claiming rejected
    expect(achievementTracker.claimReward('merge_first').ok).toBe(false);

    // Batch unlock & claimAllRewards
    achievementTracker.setMax('maxCombo', 5);
    expect(achievementTracker.getUnclaimedCount()).toBeGreaterThanOrEqual(3);
    const batchTokens = achievementTracker.claimAllRewards();
    expect(batchTokens).toBeGreaterThan(0);
    expect(achievementTracker.getUnclaimedCount()).toBe(0);
  });

  it('persists Accessibility settings and round-trips checksummed JSON save export/import', () => {
    saveManager.resetForTest();
    accessibilityManager.resetForTest();

    accessibilityManager.update({
      colorblindBadges: true,
      highContrast: true,
      uiScale: 'large',
      keyboardNav: false
    });
    expect(accessibilityManager.getSettings()).toEqual({
      colorblindBadges: true,
      highContrast: true,
      uiScale: 'large',
      keyboardNav: false
    });

    // Customize save data and export JSON
    saveManager.getData().tokens = 420;
    saveManager.getData().highestUnlockedLevel = 18;
    saveManager.discover('panda_2');
    const json = exportSaveToJson();

    // Reset state, then import JSON backup
    saveManager.resetForTest();
    accessibilityManager.resetForTest();
    expect(saveManager.getData().tokens).toBe(50);

    const imported = importSaveFromJson(json);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.tokens).toBe(420);
      expect(imported.level).toBe(18);
    }
    expect(saveManager.getData().discovered).toContain('panda_2');
    expect(accessibilityManager.getSettings().colorblindBadges).toBe(true);
    expect(accessibilityManager.getSettings().uiScale).toBe('large');

    // Reject malformed JSON and tampered checksum
    expect(importSaveFromJson('{bad json').ok).toBe(false);
    const tampered = json.replace('"tokens": 420', '"tokens": 999999');
    expect(importSaveFromJson(tampered).ok).toBe(false);

    // Keyboard shortcuts legend
    expect(KEYBOARD_SHORTCUTS.length).toBeGreaterThanOrEqual(5);
    expect(formatShortcutsLegend()).toContain('Q / W / E / R');
  });
});
