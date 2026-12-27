export type AchievementCategory =
  | 'merging'
  | 'combos'
  | 'abilities'
  | 'modes'
  | 'bosses'
  | 'care'
  | 'room';

export interface AchievementStats {
  totalMerges: number;
  bigEvolutions: number;
  giantEvolutions: number;
  goldenMerges: number;
  icyThaws: number;
  maxCombo: number;
  cuddleCombos: number;
  abilitiesUsed: number;
  hintsUsed: number;
  levelsCompleted: number;
  threeStarLevels: number;
  dailyCompleted: number;
  bestDailyStreak: number;
  endlessBestWave: number;
  endlessWavesCleared: number;
  bossesDefeated: number;
  careSessions: number;
  maxFriendshipLevel: number;
  decorUnlocked: number;
  themesUnlocked: number;
  plushiesDiscovered: number;
  customLevelsSaved: number;
}

export interface AchievementDef {
  id: string;
  category: AchievementCategory;
  title: string;
  description: string;
  icon: string;
  statKey: keyof AchievementStats;
  target: number;
  rewardTokens: number;
}

export const ACHIEVEMENT_CATEGORIES: { id: AchievementCategory; label: string; icon: string }[] = [
  { id: 'merging', label: 'Merging', icon: '✨' },
  { id: 'combos', label: 'Combos', icon: '♥' },
  { id: 'abilities', label: 'Abilities', icon: '🤗' },
  { id: 'modes', label: 'Daily & Endless', icon: '🌟' },
  { id: 'bosses', label: 'Bosses', icon: '👑' },
  { id: 'care', label: 'Plushie Care', icon: '🛁' },
  { id: 'room', label: 'Room & Album', icon: '🛋️' }
];

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  // Merging (7)
  { id: 'merge_first', category: 'merging', title: 'First Squish!', description: 'Complete your very first 3-to-1 plushie merge.', icon: '🧸', statKey: 'totalMerges', target: 1, rewardTokens: 15 },
  { id: 'merge_25', category: 'merging', title: 'Basket Organizer', description: 'Complete 25 plushie merges.', icon: '🧺', statKey: 'totalMerges', target: 25, rewardTokens: 30 },
  { id: 'merge_100', category: 'merging', title: 'Fleece Architect', description: 'Complete 100 plushie merges.', icon: '🪡', statKey: 'totalMerges', target: 100, rewardTokens: 60 },
  { id: 'merge_300', category: 'merging', title: 'Master Stitcher', description: 'Complete 300 plushie merges.', icon: '🧵', statKey: 'totalMerges', target: 300, rewardTokens: 120 },
  { id: 'evolve_big', category: 'merging', title: 'Big Cuddle', description: 'Evolve 5 Big (Stage 3) plushies.', icon: '🎀', statKey: 'bigEvolutions', target: 5, rewardTokens: 40 },
  { id: 'evolve_giant', category: 'merging', title: 'Royal Plushie', description: 'Evolve your first Giant (Stage 4) plushie!', icon: '👑', statKey: 'giantEvolutions', target: 1, rewardTokens: 80 },
  { id: 'golden_touch', category: 'merging', title: 'Golden Stitch', description: 'Complete 5 merges inside Golden Baskets.', icon: '✨', statKey: 'goldenMerges', target: 5, rewardTokens: 50 },

  // Combos & Hazards (5)
  { id: 'combo_2', category: 'combos', title: 'Double Squish', description: 'Reach a x2 merge combo.', icon: '💫', statKey: 'maxCombo', target: 2, rewardTokens: 20 },
  { id: 'combo_3', category: 'combos', title: 'Cuddle Combo!', description: 'Trigger a x3 Cuddle Combo.', icon: '🩷', statKey: 'maxCombo', target: 3, rewardTokens: 35 },
  { id: 'combo_5', category: 'combos', title: 'Plushie Avalanche', description: 'Reach a x5 merge combo chain!', icon: '🌈', statKey: 'maxCombo', target: 5, rewardTokens: 75 },
  { id: 'cuddle_10', category: 'combos', title: 'Warmest Hugs', description: 'Trigger 10 Cuddle Combos total.', icon: '💖', statKey: 'cuddleCombos', target: 10, rewardTokens: 60 },
  { id: 'thaw_5', category: 'combos', title: 'Warm Fleece', description: 'Thaw 5 Icy Baskets with adjacent merges.', icon: '❄️', statKey: 'icyThaws', target: 5, rewardTokens: 45 },

  // Abilities & Campaign (5)
  { id: 'ability_first', category: 'abilities', title: 'Helping Paws', description: 'Use a plushie special ability for the first time.', icon: '🐾', statKey: 'abilitiesUsed', target: 1, rewardTokens: 20 },
  { id: 'ability_15', category: 'abilities', title: 'Teamwork Magic', description: 'Activate plushie special abilities 15 times.', icon: '🪄', statKey: 'abilitiesUsed', target: 15, rewardTokens: 50 },
  { id: 'level_10', category: 'abilities', title: 'Playroom Regular', description: 'Complete 10 campaign levels.', icon: '🏡', statKey: 'levelsCompleted', target: 10, rewardTokens: 50 },
  { id: 'level_25', category: 'abilities', title: 'Halfway Hero', description: 'Complete 25 campaign levels.', icon: '⭐', statKey: 'levelsCompleted', target: 25, rewardTokens: 100 },
  { id: 'stars_15', category: 'abilities', title: 'Perfectionist', description: 'Earn 3 stars on 15 different levels.', icon: '🌟', statKey: 'threeStarLevels', target: 15, rewardTokens: 90 },

  // Daily, Endless & Editor (6)
  { id: 'daily_1', category: 'modes', title: 'Daily Organizer', description: 'Complete your first Daily Challenge.', icon: '📅', statKey: 'dailyCompleted', target: 1, rewardTokens: 40 },
  { id: 'daily_streak_3', category: 'modes', title: 'Cozy Routine', description: 'Reach a 3-day Daily Challenge streak.', icon: '🔥', statKey: 'bestDailyStreak', target: 3, rewardTokens: 75 },
  { id: 'daily_streak_7', category: 'modes', title: 'Weekly Champion', description: 'Reach a 7-day Daily Challenge streak!', icon: '🏆', statKey: 'bestDailyStreak', target: 7, rewardTokens: 150 },
  { id: 'endless_wave_3', category: 'modes', title: 'Wave Rider', description: 'Clear Wave 3 in Endless Mode.', icon: '🌊', statKey: 'endlessBestWave', target: 3, rewardTokens: 45 },
  { id: 'endless_wave_8', category: 'modes', title: 'Endless Dreamer', description: 'Clear Wave 8 in Endless Mode.', icon: '♾️', statKey: 'endlessBestWave', target: 8, rewardTokens: 120 },
  { id: 'editor_maker', category: 'modes', title: 'Toybox Designer', description: 'Save a custom level in the Level Editor.', icon: '🛠️', statKey: 'customLevelsSaved', target: 1, rewardTokens: 40 },

  // Bosses (3)
  { id: 'boss_1', category: 'bosses', title: 'Boss Challenger', description: 'Defeat your first Boss Challenge!', icon: '⚔️', statKey: 'bossesDefeated', target: 1, rewardTokens: 60 },
  { id: 'boss_3', category: 'bosses', title: 'Plushie Champion', description: 'Defeat 3 different Boss Challenges.', icon: '🛡️', statKey: 'bossesDefeated', target: 3, rewardTokens: 120 },
  { id: 'boss_all', category: 'bosses', title: 'Toybox Legend', description: 'Defeat all 5 Boss Challenges!', icon: '👑', statKey: 'bossesDefeated', target: 5, rewardTokens: 250 },

  // Plushie Care (4)
  { id: 'care_first', category: 'care', title: 'Gentle Caretaker', description: 'Complete your first Plushie Care mini-game.', icon: '🪥', statKey: 'careSessions', target: 1, rewardTokens: 25 },
  { id: 'care_10', category: 'care', title: 'Spa Day Pro', description: 'Complete 10 Plushie Care sessions.', icon: '🛁', statKey: 'careSessions', target: 10, rewardTokens: 65 },
  { id: 'friend_lv3', category: 'care', title: 'Best Pals', description: 'Raise any plushie to Friendship Level 3.', icon: '💕', statKey: 'maxFriendshipLevel', target: 3, rewardTokens: 50 },
  { id: 'friend_lv5', category: 'care', title: 'Inseparable', description: 'Raise any plushie to Friendship Level 5.', icon: '💞', statKey: 'maxFriendshipLevel', target: 5, rewardTokens: 110 },

  // Cozy Room & Collection (4)
  { id: 'decor_5', category: 'room', title: 'Interior Decorator', description: 'Unlock 5 Cozy Room decorations.', icon: '🛋️', statKey: 'decorUnlocked', target: 5, rewardTokens: 40 },
  { id: 'theme_2', category: 'room', title: 'Room Makeover', description: 'Unlock a new Cozy Room theme.', icon: '🎨', statKey: 'themesUnlocked', target: 2, rewardTokens: 50 },
  { id: 'discover_15', category: 'room', title: 'Plushie Collector', description: 'Discover 15 unique plushies in the album.', icon: '📖', statKey: 'plushiesDiscovered', target: 15, rewardTokens: 70 },
  { id: 'discover_25', category: 'room', title: 'Grand Curator', description: 'Discover 25 unique plushies (including bonus families!).', icon: '🌟', statKey: 'plushiesDiscovered', target: 25, rewardTokens: 160 }
];
