export type CorePlushieFamilyId =
  | 'teddy'
  | 'frog'
  | 'bunny'
  | 'duck'
  | 'kitten';

export type BonusPlushieFamilyId =
  | 'panda'
  | 'piglet'
  | 'whale'
  | 'dino'
  | 'puppy';

export type PlushieFamilyId = CorePlushieFamilyId | BonusPlushieFamilyId;

export type PlushieStage = 1 | 2 | 3 | 4;

export type BasketKind =
  | 'normal'
  | 'locked'
  | 'mystery'
  | 'sleepy'
  | 'bouncy'
  | 'icy'
  | 'conveyor'
  | 'golden';

export type AbilityId = 'hug' | 'hop' | 'swap' | 'float' | 'reveal';

export interface PlushieStageInfo {
  stage: PlushieStage;
  stageName: 'Mini' | 'Medium' | 'Big' | 'Giant';
  title: string;
  description: string;
}

export interface PlushieFamilyDef {
  id: PlushieFamilyId;
  name: string;
  personality: string;
  abilityId: AbilityId;
  textureKey: string;
  spritePath: string;
  accentColor: string;
  accentHex: number;
  isProceduralPlaceholder?: boolean;
  colorblindSymbol?: string;
  colorblindCode?: string;
  stages: Record<PlushieStage, PlushieStageInfo>;
}

export interface AbilityDef {
  id: AbilityId;
  family: PlushieFamilyId;
  unlockLevel: number;
  upgradeLevel: number;
  baseName: string;
  upgradeName: string;
  icon: string;
  baseDesc: string;
  upgradeDesc: string;
  color: string;
  hex: number;
}

export interface PlushieItem {
  uid: number;
  family: PlushieFamilyId;
  stage: PlushieStage;
  isCapsule?: boolean;
  hidden?: boolean;
}

export interface SupplySpec {
  family: PlushieFamilyId;
  stage: PlushieStage;
  isCapsule?: boolean;
}

export interface BasketData {
  id: number;
  kind: BasketKind;
  slots: PlushieItem[];
  locked: boolean;
  unlockMergesNeeded: number;
  sleepTurnsLeft: number;
  iceLayers?: number;
  conveyorDir?: 1 | -1;
  goldenBonus?: number;
  isExtra?: boolean;
}

export interface LevelObjective {
  family: PlushieFamilyId | 'any';
  stage: PlushieStage;
  target: number;
  distinctFamilies?: boolean;
  excludeOtherObjectiveFamilies?: boolean;
  label?: string;
}

export interface SpecialBasketConfig {
  index: number;
  kind: BasketKind;
  mergesToUnlock?: number;
  sleepTurns?: number;
  iceLayers?: number;
  conveyorDir?: 1 | -1;
  goldenBonus?: number;
}

export interface LevelConfig {
  level: number;
  chapter: number;
  chapterTitle: string;
  title: string;
  difficulty?: string;
  hint?: string;
  families: PlushieFamilyId[];
  objectives: LevelObjective[];
  lockedBaskets?: { index: number; mergesToUnlock: number }[];
  specialBaskets?: SpecialBasketConfig[];
  initialBaskets?: {
    index: number;
    items: { family: PlushieFamilyId; stage: PlushieStage; hidden?: boolean }[];
  }[];
  supplyOrder?: SupplySpec[];
  maxMoves: number;
  rewardTokens: number;
  abilityMilestone?: {
    abilityId: AbilityId;
    isUpgrade: boolean;
  };
  rewardDecorId?: string;
  isFinale?: boolean;
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  reducedMotion: boolean;
}

export interface AccessibilitySettings {
  colorblindBadges: boolean;
  highContrast: boolean;
  uiScale: 'normal' | 'large';
  keyboardNav: boolean;
}

export interface RoomDecorDef {
  id: string;
  name: string;
  category: string;
  cost: number;
  icon: string;
  description: string;
  specialUnlock?: string;
  defaultLeftPct?: number;
  defaultTopPct?: number;
}

export interface SaveData {
  schemaVersion: number;
  highestUnlockedLevel: number;
  currentLevel: number;
  tokens: number;
  discovered: string[];
  levelStars: Record<number, number>;
  unlockedAbilities: AbilityId[];
  upgradedAbilities: AbilityId[];
  roomDecorUnlocked: string[];
  roomDecorPlaced: string[];
  roomPlushieSlots: (string | null)[];
  grandTrophyUnlocked: boolean;
  boosters: {
    undo: number;
    shuffle: number;
    extraBasket: number;
  };
  settings: GameSettings;
}

export interface MoveSnapshot {
  baskets: {
    id: number;
    kind: BasketKind;
    slots: PlushieItem[];
    locked: boolean;
    unlockMergesNeeded: number;
    sleepTurnsLeft: number;
    iceLayers?: number;
    conveyorDir?: 1 | -1;
    goldenBonus?: number;
    isExtra?: boolean;
  }[];
  supplySlots: (PlushieItem | null)[];
  supplyQueue: SupplySpec[];
  hugSlots: (PlushieItem | null)[];
  floatSlots: { basketIdx: number; item: PlushieItem }[];
  movesUsed: number;
  mergesDone: number;
  mergeCombo: number;
  objectiveProgress: number[];
  objectiveFamiliesUsed: PlushieFamilyId[][];
  abilityUsesLeft: Record<AbilityId, number>;
}

export type GameRunMode = 'campaign' | 'custom' | 'daily' | 'endless' | 'boss';

export interface GameSceneLaunchData {
  level?: number;
  mode?: GameRunMode;
  customConfig?: LevelConfig;
  customLevelId?: string;
  dailyDateKey?: string;
  endlessWave?: number;
  endlessScore?: number;
  endlessSeed?: number;
  bossId?: string;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover' | 'levelcomplete';
    mode?: GameRunMode;
    score: number;
    level: number;
    tokens: number;
    lives: number;
    player: { selectedPlushie: string | null };
    movesUsed?: number;
    maxMoves?: number;
    movesLeft: number | null;
    mergesDone: number;
    combo?: number;
    cuddleComboActive?: boolean;
    objectiveProgress: number[];
    discoveredCount: number;
    basketCounts: number[];
    supplyCount: number;
    unlockedAbilities?: AbilityId[];
    abilityCharges?: Record<AbilityId, number>;
    endlessWave?: number;
    bossPhase?: number;
    dailyDateKey?: string | null;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel?(levelNum: number): void;
  startCustomLevel?(config: LevelConfig, customLevelId?: string): void;
  startDailyChallenge?(dateKey?: string): void;
  startEndlessMode?(): void;
  startBossChallenge?(bossId: string): void;
  openCollection?(): void;
  openCozyRoom?(): void;
  openSettings?(): void;
  openEditor?(): void;
  openModes?(): void;
  openBosses?(): void;
  openCare?(): void;
  openAchievements?(): void;
  openTutorial?(): void;
  openLevelMap?(): void;
  openStats?(): void;
  requestHint?(): { description: string; leadsToWin: boolean; actionType: string | null } | null;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
