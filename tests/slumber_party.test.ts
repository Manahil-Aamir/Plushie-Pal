import { describe, expect, it } from 'vitest';
import {
  SLUMBER_PAJAMA_LINEUP,
  SLUMBER_PARTY_MILESTONES,
  awardStarlightPillows,
  claimSlumberMilestone,
  getNextUnclaimedMilestone,
  loadSlumberProgress,
  saveSlumberProgress,
  togglePajamaPartyMode
} from '../src/modes';

describe('Nighttime Slumber Party Event', () => {
  it('awards Starlight Pillows, toggles Pajama Mode, and claims milestone rewards cleanly', () => {
    saveSlumberProgress({
      starlightPillows: 0,
      claimedMilestones: [],
      pajamaModeEnabled: false,
      nighttimeMerges: 0,
      lastPlayedDate: null
    });

    expect(SLUMBER_PARTY_MILESTONES.length).toBeGreaterThanOrEqual(5);
    expect(SLUMBER_PAJAMA_LINEUP.length).toBe(5);

    const toggled = togglePajamaPartyMode();
    expect(toggled.pajamaModeEnabled).toBe(true);

    // Cannot claim milestone 1 with 0 pillows
    const tooEarly = claimSlumberMilestone('slumber_1');
    expect(tooEarly.ok).toBe(false);

    // Earn 30 Starlight Pillows -> can claim tier 1 (10) and tier 2 (25, unlocks star_mobile)
    awardStarlightPillows(30, '2026-12-26');
    expect(loadSlumberProgress().starlightPillows).toBe(30);

    const c1 = claimSlumberMilestone('slumber_1');
    expect(c1.ok).toBe(true);
    expect(c1.tokens).toBe(40);

    // Double-claiming rejected
    expect(claimSlumberMilestone('slumber_1').ok).toBe(false);

    const c2 = claimSlumberMilestone('slumber_2');
    expect(c2.ok).toBe(true);
    expect(c2.decorId).toBe('star_mobile');

    const next = getNextUnclaimedMilestone(loadSlumberProgress());
    expect(next?.id).toBe('slumber_3');
  });
});
