import { describe, expect, it } from 'vitest';
import {
  brushAtPoint,
  completeCareSession,
  createBrushState,
  createLullabyState,
  createSnackState,
  getFriendshipLevelFromXp,
  loadCareProgress,
  saveCareProgress,
  stepBrushState,
  stepLullabyState,
  stepSnackState,
  tapLullabyBeat,
  tapSnackAtPoint
} from '../src/care';
import {
  EXPANDED_ROOM_DECOR,
  ROOM_LAYOUT_PRESETS,
  ROOM_SNAP_POINTS,
  ROOM_THEMES,
  applyRoomLayoutPreset,
  clampRoomPoint,
  getPlushieSpotCoords,
  loadRoomCustomization,
  saveRoomCustomization,
  setDecorCustomPosition,
  setPlushieSpotPosition,
  snapRoomCoordinate,
  unlockOrSelectTheme
} from '../src/room';
import { SaveManager } from '../src/platform';

describe('Feature 6 — Plushie Care Mini-Games & Expanded Cozy Room', () => {
  it('runs Brush & Fluff, Snack Time, and Lullaby Tuck-In mini-games and awards friendship XP + tokens', () => {
    saveCareProgress({
      friendshipXp: {},
      sessionsCompleted: { brush: 0, snack: 0, lullaby: 0 },
      totalSessions: 0,
      bestScores: { brush: 0, snack: 0, lullaby: 0 },
      favoriteFamily: null
    });

    // 1. Brush & Fluff
    const brush = createBrushState(() => 0.5);
    expect(brush.spots.length).toBeGreaterThan(0);
    const firstSpot = brush.spots[0];
    const hits = brushAtPoint(brush, firstSpot.x, firstSpot.y, () => 0.25);
    expect(hits).toBeGreaterThanOrEqual(1);
    expect(brush.score).toBeGreaterThan(0);
    expect(stepBrushState(brush, 1)).toBe(false);

    // 2. Snack Time
    const snack = createSnackState();
    stepSnackState(snack, 0.5, () => 0.8); // spawns a treat (rng > 0.24)
    expect(snack.items.length).toBeGreaterThan(0);
    const treat = snack.items[0];
    expect(tapSnackAtPoint(snack, treat.x, treat.y)).toBe('treat');
    expect(snack.treatsFed).toBe(1);

    // 3. Lullaby Tuck-In
    const lullaby = createLullabyState();
    stepLullabyState(lullaby, 0.5, () => 0.5);
    expect(lullaby.notes.length).toBe(1);
    lullaby.notes[0].progress = 1.0; // exact beat
    expect(tapLullabyBeat(lullaby)).toBe('perfect');
    expect(lullaby.perfectCount).toBe(1);

    // Complete session -> awards XP & tokens and levels up friendship
    const res = completeCareSession('lullaby', 'panda', 240, 5);
    expect(res.rating).toBe('Super Cuddly!');
    expect(res.xpEarned).toBeGreaterThan(35);
    expect(res.tokensEarned).toBeGreaterThan(20);
    expect(loadCareProgress().totalSessions).toBe(1);

    const lv = getFriendshipLevelFromXp(180);
    expect(lv.level).toBeGreaterThanOrEqual(2);
  });

  it('supports Expanded Cozy Room themes, expanded decor purchasing, and drag-and-snap placement', () => {
    expect(ROOM_THEMES.length).toBeGreaterThanOrEqual(6);
    expect(EXPANDED_ROOM_DECOR.length).toBeGreaterThanOrEqual(8);

    saveRoomCustomization({
      activeThemeId: 'pastel_nursery',
      unlockedThemeIds: ['pastel_nursery'],
      plushiePositions: {},
      decorPositions: {}
    });

    // Cannot unlock slumber_party (cost 80) with 40 tokens
    const failTheme = unlockOrSelectTheme('slumber_party', 40);
    expect(failTheme.ok).toBe(false);

    // Unlock slumber_party with 120 tokens
    const okTheme = unlockOrSelectTheme('slumber_party', 120);
    expect(okTheme.ok).toBe(true);
    expect(okTheme.costSpent).toBe(80);
    expect(loadRoomCustomization().activeThemeId).toBe('slumber_party');

    // Drag-and-snap snaps to nearby snap point
    const targetSnap = ROOM_SNAP_POINTS[0];
    const snapped = snapRoomCoordinate(targetSnap.leftPct + 3, targetSnap.topPct - 2);
    expect(snapped.snappedTo?.id).toBe(targetSnap.id);
    expect(snapped.point).toEqual({ leftPct: targetSnap.leftPct, topPct: targetSnap.topPct });

    // Clamping keeps out-of-bounds drags inside stage
    const clamped = clampRoomPoint(-20, 140);
    expect(clamped.leftPct).toBe(10);
    expect(clamped.topPct).toBe(88);

    // Persist plushie & decor custom coordinates
    setPlushieSpotPosition(0, targetSnap.leftPct + 1, targetSnap.topPct + 1);
    const coords = getPlushieSpotCoords(0, loadRoomCustomization());
    expect(coords).toEqual({ leftPct: targetSnap.leftPct, topPct: targetSnap.topPct });

    const decorMove = setDecorCustomPosition('tea_table', 55, 66);
    expect(decorMove.point.leftPct).toBe(55);

    // Purchasing expanded decor through SaveManager works
    const mgr = new SaveManager();
    mgr.getData().tokens = 200;
    const buy = mgr.purchaseDecor('rainbow_shelf');
    expect(buy.ok).toBe(true);
    expect(mgr.getData().roomDecorUnlocked).toContain('rainbow_shelf');

    // One-tap layout presets apply cleanly
    expect(ROOM_LAYOUT_PRESETS.length).toBeGreaterThanOrEqual(3);
    expect(applyRoomLayoutPreset('layout_slumber_circle')).toBe(true);
    expect(getPlushieSpotCoords(0, loadRoomCustomization())).toEqual({ leftPct: 26, topPct: 76 });
  });
});
