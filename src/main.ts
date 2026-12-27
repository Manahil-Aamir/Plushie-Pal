import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { GameScene } from './scenes/GameScene';
import { modalController } from './modals';
import { saveManager } from './platform';
import { statsStore } from './progress';
import { getTodayDateKey } from './modes';
import { LevelConfig } from './types';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#6ec1f6',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.NO_CENTER,
    width: window.innerWidth,
    height: window.innerHeight
  },
  render: {
    antialias: true,
    mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
  },
  scene: [BootScene, TitleScene, GameScene]
};

const game = new Phaser.Game(config);

const refreshGameTokens = () => {
  if (window.game) {
    window.game.state.tokens = saveManager.getData().tokens;
  }
  const gs = game.scene.getScene('GameScene') as GameScene | undefined;
  if (gs && gs.scene.isActive()) {
    gs.refreshTokensFromSave();
  }
};

const launchGameScene = (data: Record<string, unknown>) => {
  modalController.closeAll();
  game.scene.stop('TitleScene');
  game.scene.start('GameScene', data);
};

// Wire diegetic HTML modals to Phaser scenes
modalController.init({
  game,
  onSelectLevel: (levelNum: number) => launchGameScene({ level: levelNum, mode: 'campaign' }),
  onPlayCustomLevel: (customConfig: LevelConfig, customLevelId: string) =>
    launchGameScene({ mode: 'custom', customConfig, customLevelId }),
  onPlayDaily: (dateKey: string) =>
    launchGameScene({ mode: 'daily', dailyDateKey: dateKey }),
  onPlayEndless: () =>
    launchGameScene({ mode: 'endless', endlessWave: 1, endlessScore: 0, endlessSeed: Date.now() & 0xfffffff }),
  onPlayBoss: (bossId: string) =>
    launchGameScene({ mode: 'boss', bossId }),
  onSettingsChanged: () => {
    const gs = game.scene.getScene('GameScene') as GameScene | undefined;
    if (gs && gs.scene.isActive()) {
      gs.refreshAccessibilityVisuals();
    }
  },
  onTokensChanged: refreshGameTokens
});

// Expose deterministic window.game handle for playtesting and inspection
window.game = {
  state: {
    screen: 'title',
    mode: 'campaign',
    score: 0,
    level: saveManager.getData().currentLevel,
    tokens: saveManager.getData().tokens,
    lives: 3,
    player: { selectedPlushie: null },
    movesLeft: null,
    mergesDone: 0,
    combo: 0,
    cuddleComboActive: false,
    objectiveProgress: [],
    discoveredCount: saveManager.getData().discovered.length,
    basketCounts: [],
    supplyCount: 0,
    unlockedAbilities: saveManager.getData().unlockedAbilities,
    abilityCharges: { hug: 0, hop: 0, swap: 0, float: 0, reveal: 0 },
    endlessWave: 0,
    bossPhase: 0,
    dailyDateKey: null
  },
  sim(seconds: number): void {
    const steps = Math.max(1, Math.round(seconds * 60));
    const dt = 1000 / 60;
    for (let i = 0; i < steps; i++) {
      game.step(performance.now() + i * dt, dt);
    }
  },
  pause(): void {
    game.loop.sleep();
  },
  resume(): void {
    game.loop.wake();
  },
  startLevel(levelNum: number): void {
    launchGameScene({ level: levelNum, mode: 'campaign' });
  },
  startCustomLevel(customConfig: LevelConfig, customLevelId?: string): void {
    launchGameScene({ mode: 'custom', customConfig, customLevelId });
  },
  startDailyChallenge(dateKey?: string): void {
    launchGameScene({ mode: 'daily', dailyDateKey: dateKey ?? getTodayDateKey() });
  },
  startEndlessMode(): void {
    launchGameScene({ mode: 'endless', endlessWave: 1, endlessScore: 0, endlessSeed: 2026 });
  },
  startBossChallenge(bossId: string): void {
    launchGameScene({ mode: 'boss', bossId });
  },
  openCollection(): void {
    modalController.openCollection();
  },
  openCozyRoom(): void {
    modalController.openCozyRoom();
  },
  openSettings(): void {
    modalController.openSettings();
  },
  openEditor(): void {
    modalController.openEditor();
  },
  openModes(): void {
    modalController.openModes();
  },
  openBosses(): void {
    modalController.openBosses();
  },
  openCare(): void {
    modalController.openCare();
  },
  openAchievements(): void {
    modalController.openAchievements();
  },
  openTutorial(): void {
    modalController.openTutorial();
  },
  openLevelMap(): void {
    modalController.openLevelMap();
  },
  openStats(): void {
    modalController.openStats();
  },
  requestHint() {
    const gs = game.scene.getScene('GameScene') as GameScene | undefined;
    if (gs && gs.scene.isActive()) {
      return gs.requestHintFromUi();
    }
    return null;
  }
};

void statsStore.hydrate();
