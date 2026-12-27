import Phaser from 'phaser';
import {
  FAMILY_ORDER,
  PLUSHIE_FAMILIES,
  TOTAL_COLLECTIBLES,
  getPlushieTitle,
  plushieKey
} from '../data/plushies';
import {
  ABILITIES,
  ABILITY_ORDER,
  isAbilityUnlockedAtLevel,
  isAbilityUpgradedAtLevel
} from '../data/abilities';
import { getLevelConfig } from '../data/levels';
import {
  BASKET_KIND_META,
  COLORBLIND_BADGES,
  isBasketFrozen
} from '../baskets';
import {
  BossRunState,
  buildBossLevelConfig,
  checkAndAdvanceBossPhase,
  createBossRun,
  getBossById,
  recordBossVictory
} from '../boss';
import {
  awardStarlightPillows,
  calculateEndlessWaveScore,
  generateDailyChallenge,
  generateEndlessWave,
  getTodayDateKey,
  recordDailyCompletion,
  recordEndlessWaveCleared
} from '../modes';
import { achievementTracker } from '../achievements';
import { statsStore } from '../progress';
import { accessibilityManager } from '../settings';
import { tutorialOverlay } from '../tutorial';
import {
  AbilityContext,
  COMBO_WINDOW_MS,
  PuzzleState,
  SUPPLY_SLOT_COUNT,
  addExtraBasket,
  calculateStars,
  canBasketMerge,
  createPuzzleState,
  createSnapshot,
  executeFloat,
  executeHop,
  executeHug,
  executePlacement,
  executeReveal,
  executeSuperSwapWithSupply,
  executeSwapBaskets,
  isComboExpired,
  isLevelLost,
  isLevelWon,
  openCapsule,
  recordComboMerge,
  resolveMerge,
  restoreSnapshot,
  revealHiddenInBasket,
  shuffleSupply
} from '../engine';
import { HintResult, findHint } from '../solver';
import { MAX_LEVEL, saveManager } from '../platform';
import { audioManager } from '../audio';
import { modalController } from '../modals';
import {
  AbilityId,
  BasketData,
  GameRunMode,
  GameSceneLaunchData,
  LevelConfig,
  MoveSnapshot,
  PlushieFamilyId,
  PlushieItem,
  PlushieStage,
  SupplySpec
} from '../types';

const CONFETTI_COLORS = [0xff5c93, 0xffd23f, 0x2ec98b, 0xa66bff, 0x38b6ff, 0xff7b54];

interface BasketVisual {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  glowRing: Phaser.GameObjects.Graphics;
  slotDots: Phaser.GameObjects.Arc[];
  statusBadge: Phaser.GameObjects.Container;
  statusBg: Phaser.GameObjects.Graphics;
  statusText: Phaser.GameObjects.Text;
  plushSprites: Phaser.GameObjects.Sprite[];
  cbBadges: Phaser.GameObjects.Text[];
  floatBubbleContainer: Phaser.GameObjects.Container;
  hitAreaRect: Phaser.Geom.Rectangle;
}

interface SupplySlotVisual {
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  sprite: Phaser.GameObjects.Sprite | null;
  capsuleBadge: Phaser.GameObjects.Text | null;
  idleTween: Phaser.Tweens.Tween | null;
}

interface AbilityBtnVisual {
  id: AbilityId;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  iconText: Phaser.GameObjects.Text;
  subText: Phaser.GameObjects.Text;
}

interface SelectedSource {
  type: 'supply' | 'basket' | 'hug' | 'float';
  index: number;
  slotIndex?: number;
  item: PlushieItem;
}

export class GameScene extends Phaser.Scene {
  private levelNum = 1;
  private runMode: GameRunMode = 'campaign';
  private customLevelId: string | null = null;
  private dailyDateKey: string | null = null;
  private endlessWave = 1;
  private endlessScore = 0;
  private endlessSeed = 2026;
  private bossRun: BossRunState | null = null;

  private config!: LevelConfig;
  private puzzle!: PuzzleState;
  private mergeCombo = 0;
  private maxComboThisLevel = 0;
  private lastMergeTime = 0;
  private newDiscoveriesThisLevel: string[] = [];
  private undoStack: MoveSnapshot[] = [];
  private isMerging = false;
  private levelEnded = false;
  private selected: SelectedSource | null = null;
  private dragSprite: Phaser.GameObjects.Sprite | null = null;
  private draggingSource: SelectedSource | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private isDragging = false;
  private hoveredBasketIdx = -1;

  // Abilities & Hint UI state
  private activeAbility: AbilityId | null = null;
  private abilityStepSource: { type: 'basket' | 'supply'; index: number; slotIndex?: number } | null = null;
  private milestoneShownThisLevel = false;
  private activeHint: HintResult | null = null;

  // Scene display objects
  private bg!: Phaser.GameObjects.Image;
  private boardContainer!: Phaser.GameObjects.Container;
  private topHudContainer!: Phaser.GameObjects.Container;
  private bottomTrayContainer!: Phaser.GameObjects.Container;
  private hugDockContainer!: Phaser.GameObjects.Container;
  private overlayContainer: Phaser.GameObjects.Container | null = null;
  private showcaseContainer: Phaser.GameObjects.Container | null = null;
  private toastContainer!: Phaser.GameObjects.Container;
  private hintBoardContainer!: Phaser.GameObjects.Container;
  private hintTrayGraphics!: Phaser.GameObjects.Graphics;
  private hintPulseTweens: Phaser.Tweens.Tween[] = [];

  private basketVisuals: BasketVisual[] = [];
  private supplyVisuals: SupplySlotVisual[] = [];
  private abilityVisuals: AbilityBtnVisual[] = [];
  private nextPreviewContainer!: Phaser.GameObjects.Container;
  private nextPreviewSprite: Phaser.GameObjects.Sprite | null = null;
  private selectionRing!: Phaser.GameObjects.Graphics;

  // Top HUD refs
  private levelPillText!: Phaser.GameObjects.Text;
  private tokensText!: Phaser.GameObjects.Text;
  private albumText!: Phaser.GameObjects.Text;
  private comboPillContainer!: Phaser.GameObjects.Container;
  private comboPillBg!: Phaser.GameObjects.Graphics;
  private comboPillText!: Phaser.GameObjects.Text;
  private objectiveContainer!: Phaser.GameObjects.Container;
  private objectiveProgressTexts: Phaser.GameObjects.Text[] = [];
  private movesPillText: Phaser.GameObjects.Text | null = null;
  private hintText: Phaser.GameObjects.Text | null = null;

  // Booster count refs
  private undoCountText!: Phaser.GameObjects.Text;
  private shuffleCountText!: Phaser.GameObjects.Text;
  private extraCountText!: Phaser.GameObjects.Text;
  private queueCountText!: Phaser.GameObjects.Text;

  // Layout metrics
  private boardScale = 1;
  private onResizeBound?: (size: Phaser.Structs.Size) => void;
  private onKeyDownBound?: (evt: KeyboardEvent) => void;

  constructor() {
    super({ key: 'GameScene' });
  }

  private get baskets(): BasketData[] { return this.puzzle.baskets; }
  private get supplySlots(): (PlushieItem | null)[] { return this.puzzle.supplySlots; }
  private get supplyQueue(): SupplySpec[] { return this.puzzle.supplyQueue; }
  private get hugSlots(): (PlushieItem | null)[] { return this.puzzle.hugSlots; }
  private get floatSlots(): { basketIdx: number; item: PlushieItem }[] { return this.puzzle.floatSlots; }
  private get objectiveProgress(): number[] { return this.puzzle.objectiveProgress; }
  private get objectiveFamiliesUsed(): PlushieFamilyId[][] { return this.puzzle.objectiveFamiliesUsed; }
  private get movesUsed(): number { return this.puzzle.movesUsed; }
  private get mergesDone(): number { return this.puzzle.mergesDone; }
  private get abilityUsesLeft(): Record<AbilityId, number> { return this.puzzle.abilityUsesLeft; }

  private getAbilityContext(): AbilityContext {
    const save = saveManager.getData();
    return {
      highestUnlockedLevel: save.highestUnlockedLevel,
      unlockedAbilities: save.unlockedAbilities,
      upgradedAbilities: save.upgradedAbilities
    };
  }

  private recordDiscoveries(keys: string[], trackNew = false): void {
    for (const key of keys) {
      const isNew = saveManager.discover(key);
      if (isNew && trackNew) {
        const [fam, stStr] = key.split('_');
        this.newDiscoveriesThisLevel.push(
          getPlushieTitle(fam as PlushieFamilyId, Number(stStr) as PlushieStage)
        );
      }
    }
  }

  init(data?: GameSceneLaunchData): void {
    this.runMode = data?.mode ?? 'campaign';
    this.customLevelId = data?.customLevelId ?? null;
    this.dailyDateKey = data?.dailyDateKey ?? null;
    this.endlessWave = Math.max(1, data?.endlessWave ?? 1);
    this.endlessScore = Math.max(0, data?.endlessScore ?? 0);
    this.endlessSeed = data?.endlessSeed ?? 2026;
    this.bossRun = null;

    if (this.runMode === 'custom' && data?.customConfig) {
      this.config = structuredClone(data.customConfig);
      this.levelNum = this.config.level;
    } else if (this.runMode === 'daily') {
      const dateKey = this.dailyDateKey ?? getTodayDateKey();
      this.dailyDateKey = dateKey;
      const daily = generateDailyChallenge(dateKey);
      this.config = structuredClone(daily.config);
      this.levelNum = this.config.level;
    } else if (this.runMode === 'endless') {
      this.config = generateEndlessWave(this.endlessWave, this.endlessSeed);
      this.levelNum = this.endlessWave;
    } else if (this.runMode === 'boss') {
      const boss = getBossById(data?.bossId ?? 'boss_frost_panda') ?? getBossById('boss_frost_panda')!;
      this.bossRun = createBossRun(boss);
      this.config = buildBossLevelConfig(boss);
      this.levelNum = this.config.level;
    } else {
      this.runMode = 'campaign';
      this.levelNum = Math.max(1, Math.min(MAX_LEVEL, data?.level ?? saveManager.getData().currentLevel ?? 1));
      this.config = getLevelConfig(this.levelNum);
    }

    const { state, discoveredKeys } = createPuzzleState(this.config);
    this.puzzle = state;
    this.recordDiscoveries(discoveredKeys);

    this.mergeCombo = 0;
    this.maxComboThisLevel = 0;
    this.lastMergeTime = 0;
    this.newDiscoveriesThisLevel = [];
    this.undoStack = [];
    this.isMerging = false;
    this.levelEnded = false;
    this.selected = null;
    this.dragSprite = null;
    this.draggingSource = null;
    this.isDragging = false;
    this.hoveredBasketIdx = -1;

    this.activeAbility = null;
    this.abilityStepSource = null;
    this.milestoneShownThisLevel = false;
    this.activeHint = null;
    this.hintPulseTweens = [];

    this.basketVisuals = [];
    this.supplyVisuals = [];
    this.abilityVisuals = [];
    this.nextPreviewSprite = null;
    this.overlayContainer = null;
    this.showcaseContainer = null;
    this.objectiveProgressTexts = [];
    this.movesPillText = null;
    this.hintText = null;
  }

  create(): void {
    if (this.runMode === 'campaign') {
      saveManager.getData().currentLevel = this.levelNum;
      saveManager.save();
    }

    this.bg = this.add.image(0, 0, 'nursery_bg').setOrigin(0.5);
    this.boardContainer = this.add.container(0, 0);
    this.topHudContainer = this.add.container(0, 0);
    this.bottomTrayContainer = this.add.container(0, 0);
    this.hugDockContainer = this.add.container(0, -160);
    this.boardContainer.add(this.hugDockContainer);
    this.toastContainer = this.add.container(0, 0).setDepth(60);

    this.selectionRing = this.add.graphics().setDepth(25);
    this.boardContainer.add(this.selectionRing);
    this.hintBoardContainer = this.add.container(0, 0).setDepth(28);
    this.boardContainer.add(this.hintBoardContainer);

    this.buildTopHud();
    this.buildBaskets();
    this.buildBottomTray();
    this.refreshHugDockVisuals();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.handlePointerMove(pointer);
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      this.handlePointerUp(pointer);
    });

    // Keyboard accessibility controls (Q/W/E/R supply, 1-6 baskets, H hint, U undo, Esc deselect)
    this.onKeyDownBound = (evt: KeyboardEvent) => {
      if (!accessibilityManager.getSettings().keyboardNav) return;
      if (modalController.isOpen() || this.isMerging || this.levelEnded) return;
      const key = evt.key.toLowerCase();
      const supplyKeys = ['q', 'w', 'e', 'r'];
      const supIdx = supplyKeys.indexOf(key);
      if (supIdx >= 0 && this.supplySlots[supIdx]) {
        const item = this.supplySlots[supIdx]!;
        if (item.isCapsule) {
          this.openCapsuleInSlot(supIdx);
        } else {
          this.selected = { type: 'supply', index: supIdx, item };
          audioManager.playSfx('pickup');
          this.drawSelectionRing();
          this.syncWindowState('playing');
        }
        return;
      }
      if (key >= '1' && key <= '6') {
        const bIdx = Number(key) - 1;
        if (bIdx < this.baskets.length) {
          if (this.selected) {
            this.executeMove(this.selected, bIdx);
          } else {
            const b = this.baskets[bIdx];
            if (b && !b.locked && !isBasketFrozen(b) && b.slots.length > 0) {
              const top = b.slots[b.slots.length - 1];
              if (!top.hidden) {
                this.selected = { type: 'basket', index: bIdx, slotIndex: b.slots.length - 1, item: top };
                audioManager.playSfx('pickup');
                this.drawSelectionRing();
              }
            }
          }
        }
        return;
      }
      if (key === 'h') {
        this.requestHintFromUi();
      } else if (key === 'u') {
        this.useUndoBooster();
      } else if (key === 'escape') {
        this.selected = null;
        this.activeAbility = null;
        this.drawSelectionRing();
      }
    };
    window.addEventListener('keydown', this.onKeyDownBound);

    this.layout(this.scale.width, this.scale.height);
    this.onResizeBound = (size: Phaser.Structs.Size) => {
      this.layout(size.width, size.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      this.clearHintHighlight();
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
      if (this.onKeyDownBound) {
        window.removeEventListener('keydown', this.onKeyDownBound);
      }
      if (this.dragSprite) {
        this.dragSprite.destroy();
        this.dragSprite = null;
      }
    });

    if (this.runMode === 'boss' && this.bossRun) {
      const phase = this.bossRun.boss.phases[0];
      this.showToast(`${this.bossRun.boss.icon} ${phase.title}: ${phase.taunt}`);
    } else if (this.runMode === 'endless') {
      this.showToast(`♾️ Wave ${this.endlessWave} • Score: ${this.endlessScore}`);
    } else if (this.runMode === 'daily') {
      this.showToast(`📅 Daily Challenge (${this.dailyDateKey})`);
    } else if (this.runMode === 'campaign' && this.levelNum === 1 && saveManager.getData().highestUnlockedLevel === 1) {
      tutorialOverlay.openIfFirstTime();
    }

    this.syncWindowState('playing');
  }

  public refreshAccessibilityVisuals(): void {
    this.refreshAllBasketVisuals();
    this.refreshSupplyVisuals();
  }

  update(): void {
    // Expire Cuddle Combo window cleanly if idle too long
    if (
      isComboExpired(
        { count: this.mergeCombo, maxCombo: this.maxComboThisLevel, lastMergeTime: this.lastMergeTime },
        this.time.now
      )
    ) {
      this.resetCombo();
    }
  }

  // ==================== VIVID TOP HUD ====================
  private buildTopHud(): void {
    const barY = 24;

    // Home button
    const homeBtn = this.createSmallHudButton(
      -162,
      barY,
      40,
      36,
      0xffe5f0,
      0xff5c93,
      '⌂',
      '#8f1d4c',
      () => {
        audioManager.playSfx('click');
        this.scene.start('TitleScene');
      }
    );

    // Level / Mode pill
    const modePillLabel =
      this.runMode === 'daily'
        ? 'DAILY'
        : this.runMode === 'endless'
        ? `WAVE ${this.endlessWave}`
        : this.runMode === 'boss' && this.bossRun
        ? `BOSS P${this.bossRun.currentPhaseIdx + 1}`
        : this.runMode === 'custom'
        ? 'CUSTOM'
        : `Lv. ${this.levelNum}`;
    const lvPill = this.createHudPill(-96, barY, 82, 36, 0xffffff, 0x9b6bff);
    this.levelPillText = this.add
      .text(-96, barY, modePillLabel, {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '15px',
        color: '#5a2e9e'
      })
      .setOrigin(0.5);

    // Tokens pill
    const tokPill = this.createHudPill(-6, barY, 88, 36, 0xfff0a8, 0xffa800);
    this.tokensText = this.add
      .text(-6, barY, `★ ${saveManager.getData().tokens}`, {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '16px',
        color: '#7a4400'
      })
      .setOrigin(0.5);

    // Book button
    const albumBtn = this.createSmallHudButton(
      86,
      barY,
      86,
      36,
      0xffd1e3,
      0xff4f8b,
      `♥ ${saveManager.getData().discovered.length}/${TOTAL_COLLECTIBLES}`,
      '#8f1d4c',
      () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        modalController.openCollection();
      }
    );
    this.albumText = albumBtn.getAt(1) as Phaser.GameObjects.Text;

    // Settings gear button
    const gearBtn = this.createSmallHudButton(
      156,
      barY,
      42,
      36,
      0xc7eeff,
      0x29a3eb,
      '⚙',
      '#155582',
      () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        modalController.openSettings();
      }
    );

    this.topHudContainer.add([homeBtn, lvPill, this.levelPillText, tokPill, this.tokensText, albumBtn, gearBtn]);

    // Prominent Vivid Objective Card
    this.objectiveContainer = this.add.container(0, 78);
    const objCard = this.add.graphics();
    objCard.fillStyle(0x4a2545, 0.14);
    objCard.fillRoundedRect(-186, -24, 372, 56, 20);
    objCard.fillStyle(0xffffff, 0.98);
    objCard.fillRoundedRect(-186, -28, 372, 56, 20);
    objCard.lineStyle(4, 0xff5c93, 1);
    objCard.strokeRoundedRect(-186, -28, 372, 56, 20);
    this.objectiveContainer.add(objCard);

    const hasMoves = this.config.maxMoves !== undefined;
    const goalBadge = this.add.graphics();
    goalBadge.fillStyle(0xff5c93, 1);
    goalBadge.fillRoundedRect(-176, -14, 52, 28, 12);
    const goalLabel = this.add
      .text(-150, 0, 'GOAL', {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '12px',
        color: '#ffffff'
      })
      .setOrigin(0.5);
    this.objectiveContainer.add([goalBadge, goalLabel]);

    const objectives = this.config.objectives;
    const availLeft = -118;
    const availRight = hasMoves ? 104 : 172;
    const availW = availRight - availLeft;
    const stageShort = (st: PlushieStage) =>
      st === 1 ? 'Mini' : st === 2 ? 'Med' : st === 3 ? 'Big' : 'Giant';

    objectives.forEach((obj, i) => {
      let ox: number;
      if (objectives.length === 1) {
        ox = -88;
      } else {
        const slotW = availW / objectives.length;
        ox = availLeft + slotW * i + (objectives.length >= 3 ? 16 : 13);
      }

      const isCompactAny = obj.family === 'any' && objectives.length >= 2;
      if (obj.family === 'any') {
        const r = isCompactAny ? 11 : 15;
        const starBg = this.add.circle(ox, 0, r, 0xfff0b3).setStrokeStyle(2, 0xffa800);
        const starIcon = this.add
          .image(ox, 0, 'sparkle_star')
          .setScale(isCompactAny ? 0.34 : 0.46)
          .setTint(0xff5c93);
        this.objectiveContainer.add([starBg, starIcon]);
      } else {
        const fam = PLUSHIE_FAMILIES[obj.family];
        const icon = this.add
          .sprite(ox, 0, fam.textureKey, obj.stage - 1)
          .setScale(objectives.length >= 3 ? 0.084 : 0.096);
        this.objectiveContainer.add(icon);
      }

      let labelStr: string;
      if (obj.family === 'any') {
        const shortLbl = obj.label ?? `${obj.distinctFamilies ? 'Diff ' : ''}${stageShort(obj.stage)}`;
        labelStr = `${shortLbl} 0/${obj.target}`;
      } else if (objectives.length === 1) {
        labelStr = `${getPlushieTitle(obj.family, obj.stage)}  0/${obj.target}`;
      } else {
        labelStr = `0/${obj.target}`;
      }

      const textOffX = isCompactAny ? 15 : objectives.length >= 3 ? 18 : 22;
      const txt = this.add
        .text(ox + textOffX, 0, labelStr, {
          fontFamily: 'LilitaOne, cursive',
          fontSize: isCompactAny ? '12px' : objectives.length >= 3 ? '14px' : '16px',
          color: '#4a2545'
        })
        .setOrigin(0, 0.5);

      this.objectiveContainer.add(txt);
      this.objectiveProgressTexts.push(txt);
    });

    if (hasMoves) {
      const mPill = this.add.graphics();
      mPill.fillStyle(0xffe1cf, 1);
      mPill.fillRoundedRect(108, -20, 70, 40, 14);
      mPill.lineStyle(2.5, 0xff7b54, 1);
      mPill.strokeRoundedRect(108, -20, 70, 40, 14);
      const movesCap = this.add
        .text(143, -10, 'MOVES', {
          fontFamily: 'LilitaOne, cursive',
          fontSize: '9px',
          color: '#b83c18'
        })
        .setOrigin(0.5);
      this.movesPillText = this.add
        .text(143, 6, `${this.config.maxMoves}`, {
          fontFamily: 'LilitaOne, cursive',
          fontSize: '18px',
          color: '#b83c18'
        })
        .setOrigin(0.5);
      this.objectiveContainer.add([mPill, movesCap, this.movesPillText]);
    }

    this.topHudContainer.add(this.objectiveContainer);

    // Cuddle Combo Indicator Badge (visible when combo >= 1)
    this.comboPillContainer = this.add.container(0, 121).setVisible(false);
    this.comboPillBg = this.add.graphics();
    this.comboPillText = this.add
      .text(0, 0, '♥ Combo x1', {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '13px',
        color: '#ffffff'
      })
      .setOrigin(0.5);
    this.comboPillContainer.add([this.comboPillBg, this.comboPillText]);
    this.topHudContainer.add(this.comboPillContainer);

    // Crisp hint or level title banner
    const bannerCopy = this.config.hint ?? `Ch. ${this.config.chapter} • ${this.config.title}`;
    this.hintText = this.add
      .text(0, 124, bannerCopy, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '12px',
        color: '#4a256b',
        backgroundColor: '#fff5cc',
        align: 'center',
        wordWrap: { width: 356 },
        padding: { x: 10, y: 4 }
      })
      .setOrigin(0.5);
    this.topHudContainer.add(this.hintText);
  }

  private refreshComboPill(): void {
    if (this.mergeCombo <= 0) {
      this.comboPillContainer.setVisible(false);
      if (this.hintText) this.hintText.setVisible(true);
      return;
    }

    if (this.hintText) this.hintText.setVisible(false);
    this.comboPillContainer.setVisible(true);
    const isCuddle = this.mergeCombo >= 3;
    const label = isCuddle
      ? `♥ CUDDLE COMBO x${this.mergeCombo}! ♥`
      : `♥ Combo x${this.mergeCombo} (3 for Cuddle!)`;
    this.comboPillText.setText(label);

    const w = Math.max(180, this.comboPillText.width + 26);
    this.comboPillBg.clear();
    this.comboPillBg.fillStyle(isCuddle ? 0xff4785 : 0xff85b3, 1);
    this.comboPillBg.fillRoundedRect(-w / 2, -13, w, 26, 13);
    this.comboPillBg.lineStyle(2.5, isCuddle ? 0xffd23f : 0xffffff, 1);
    this.comboPillBg.strokeRoundedRect(-w / 2, -13, w, 26, 13);
  }

  private resetCombo(): void {
    if (this.mergeCombo === 0) return;
    this.mergeCombo = 0;
    this.lastMergeTime = 0;
    this.refreshComboPill();
    this.syncWindowState('playing');
  }

  private createHudPill(
    x: number,
    y: number,
    w: number,
    h: number,
    fillHex: number,
    borderHex: number
  ): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    g.fillStyle(borderHex, 0.35);
    g.fillRoundedRect(x - w / 2, y - h / 2 + 3, w, h, h / 2);
    g.fillStyle(fillHex, 0.98);
    g.fillRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
    g.lineStyle(3, borderHex, 1);
    g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
    return g;
  }

  private createSmallHudButton(
    x: number,
    y: number,
    w: number,
    h: number,
    fillHex: number,
    borderHex: number,
    label: string,
    textColor: string,
    onClick: () => void
  ): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(borderHex, 0.45);
    g.fillRoundedRect(-w / 2, -h / 2 + 3, w, h, h / 2);
    g.fillStyle(fillHex, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(3, borderHex, 1);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const t = this.add
      .text(0, 0, label, {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '15px',
        color: textColor
      })
      .setOrigin(0.5);
    c.add([g, t]);
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => c.setScale(0.94));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => {
      c.setScale(1);
      if (!modalController.isOpen()) onClick();
    });
    return c;
  }

  // ==================== BASKETS BOARD ====================
  private buildBaskets(): void {
    for (const bv of this.basketVisuals) {
      bv.container.destroy();
    }
    this.basketVisuals = [];

    const positions = this.getBasketPositions(this.baskets.length);

    this.baskets.forEach((basket, idx) => {
      const pos = positions[idx];
      const container = this.add.container(pos.x, pos.y);

      const glowRing = this.add.graphics();
      const sprite = this.add
        .sprite(0, 6, 'basket_states', basket.locked ? 1 : 0)
        .setScale(0.34);

      const slotDots: Phaser.GameObjects.Arc[] = [];
      for (let s = 0; s < 3; s++) {
        const dot = this.add
          .circle(-22 + s * 22, 64, 5.5, 0xffffff)
          .setStrokeStyle(2.5, 0x7c4a82);
        slotDots.push(dot);
      }

      const statusBadge = this.add.container(0, -4);
      const statusBg = this.add.graphics();
      const statusText = this.add
        .text(0, 0, '', {
          fontFamily: 'LilitaOne, cursive',
          fontSize: '13px',
          color: '#5a2e9e'
        })
        .setOrigin(0.5);
      statusBadge.add([statusBg, statusText]);
      statusBadge.setVisible(false);

      const floatBubbleContainer = this.add.container(0, -58);

      container.add([glowRing, sprite, ...slotDots, statusBadge, floatBubbleContainer]);
      container.setSize(124, 128);
      container.setInteractive({ useHandCursor: true });

      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.onBasketPointerDown(idx, pointer);
      });

      this.boardContainer.add(container);

      const bv: BasketVisual = {
        container,
        sprite,
        glowRing,
        slotDots,
        statusBadge,
        statusBg,
        statusText,
        plushSprites: [],
        cbBadges: [],
        floatBubbleContainer,
        hitAreaRect: new Phaser.Geom.Rectangle(pos.x - 66, pos.y - 68, 132, 136)
      };
      this.basketVisuals.push(bv);
    });

    this.refreshAllBasketVisuals();
  }

  private getBasketPositions(count: number): { x: number; y: number }[] {
    if (count <= 5) {
      return [
        { x: -84, y: -66 },
        { x: 84, y: -66 },
        { x: -124, y: 74 },
        { x: 0, y: 74 },
        { x: 124, y: 74 }
      ];
    }
    return [
      { x: -124, y: -66 },
      { x: 0, y: -66 },
      { x: 124, y: -66 },
      { x: -124, y: 74 },
      { x: 0, y: 74 },
      { x: 124, y: 74 }
    ];
  }

  private refreshAllBasketVisuals(): void {
    this.baskets.forEach((_basket, idx) => {
      this.refreshBasketVisual(idx);
    });
    this.refreshHugDockVisuals();
    this.drawSelectionRing();
  }

  private refreshBasketVisual(idx: number): void {
    const basket = this.baskets[idx];
    const bv = this.basketVisuals[idx];
    if (!basket || !bv) return;

    const frozen = isBasketFrozen(basket);
    bv.sprite.setFrame(basket.locked ? 1 : 0);

    // Subtle visual tint for special basket types
    if (basket.locked) {
      bv.sprite.clearTint();
    } else if (frozen) {
      bv.sprite.setTint(0xb5ebff);
    } else if (basket.kind === 'conveyor') {
      bv.sprite.setTint(0xffe6cc);
    } else if (basket.kind === 'golden') {
      bv.sprite.setTint(0xfff1a6);
    } else if (basket.kind === 'sleepy' && basket.sleepTurnsLeft > 0) {
      bv.sprite.setTint(0xd8e8ff);
    } else if (basket.kind === 'bouncy') {
      bv.sprite.setTint(0xe8fff2);
    } else if (basket.kind === 'mystery' && basket.slots.some((s) => s.hidden)) {
      bv.sprite.setTint(0xf3e0ff);
    } else {
      bv.sprite.clearTint();
    }

    // Status badge (Locked / Icy / Conveyor / Golden / Sleepy / Bouncy / Mystery)
    bv.statusBg.clear();
    if (basket.locked) {
      const rem = Math.max(0, basket.unlockMergesNeeded - this.mergesDone);
      bv.statusText.setText(rem === 1 ? '🔒 1 merge' : `🔒 ${rem} merges`).setColor('#5a2e9e');
      bv.statusBg.fillStyle(0xf2e2ff, 0.98);
      bv.statusBg.fillRoundedRect(-52, -14, 104, 28, 14);
      bv.statusBg.lineStyle(2.5, 0x9b6bff, 1);
      bv.statusBg.strokeRoundedRect(-52, -14, 104, 28, 14);
      bv.statusBadge.setPosition(0, -4).setVisible(true);
    } else if (frozen) {
      const meta = BASKET_KIND_META.icy;
      bv.statusText.setText(`❄️ Frost x${basket.iceLayers ?? 1}`).setColor(meta.badgeTextColor);
      bv.statusBg.fillStyle(meta.badgeColor, 0.98);
      bv.statusBg.fillRoundedRect(-52, -14, 104, 28, 14);
      bv.statusBg.lineStyle(2.5, meta.borderHex, 1);
      bv.statusBg.strokeRoundedRect(-52, -14, 104, 28, 14);
      bv.statusBadge.setPosition(0, -4).setVisible(true);
    } else if (basket.kind === 'conveyor') {
      const meta = BASKET_KIND_META.conveyor;
      bv.statusText.setText((basket.conveyorDir ?? 1) >= 0 ? '➡️ Belt' : '⬅️ Belt').setColor(meta.badgeTextColor);
      bv.statusBg.fillStyle(meta.badgeColor, 0.96);
      bv.statusBg.fillRoundedRect(-44, -11, 88, 22, 11);
      bv.statusBg.lineStyle(2, meta.borderHex, 1);
      bv.statusBg.strokeRoundedRect(-44, -11, 88, 22, 11);
      bv.statusBadge.setPosition(0, 42).setVisible(true);
    } else if (basket.kind === 'golden') {
      const meta = BASKET_KIND_META.golden;
      bv.statusText.setText(`✨ +${basket.goldenBonus ?? 12}★`).setColor(meta.badgeTextColor);
      bv.statusBg.fillStyle(meta.badgeColor, 0.96);
      bv.statusBg.fillRoundedRect(-46, -11, 92, 22, 11);
      bv.statusBg.lineStyle(2, meta.borderHex, 1);
      bv.statusBg.strokeRoundedRect(-46, -11, 92, 22, 11);
      bv.statusBadge.setPosition(0, 42).setVisible(true);
    } else if (basket.kind === 'sleepy' && basket.sleepTurnsLeft > 0) {
      bv.statusText.setText(`💤 Sleepy (${basket.sleepTurnsLeft})`).setColor('#244e8a');
      bv.statusBg.fillStyle(0xdbeeff, 0.98);
      bv.statusBg.fillRoundedRect(-52, -12, 104, 24, 12);
      bv.statusBg.lineStyle(2.5, 0x5c9eff, 1);
      bv.statusBg.strokeRoundedRect(-52, -12, 104, 24, 12);
      bv.statusBadge.setPosition(0, 42).setVisible(true);
    } else if (basket.kind === 'bouncy') {
      bv.statusText.setText('✨ Bouncy').setColor('#126b46');
      bv.statusBg.fillStyle(0xd9f7eb, 0.96);
      bv.statusBg.fillRoundedRect(-44, -11, 88, 22, 11);
      bv.statusBg.lineStyle(2, 0x2ec98b, 1);
      bv.statusBg.strokeRoundedRect(-44, -11, 88, 22, 11);
      bv.statusBadge.setPosition(0, 42).setVisible(true);
    } else if (basket.kind === 'mystery' && basket.slots.some((s) => s.hidden)) {
      bv.statusText.setText('🎁 Mystery').setColor('#702899');
      bv.statusBg.fillStyle(0xf5e0ff, 0.96);
      bv.statusBg.fillRoundedRect(-46, -11, 92, 22, 11);
      bv.statusBg.lineStyle(2, 0xb266ff, 1);
      bv.statusBg.strokeRoundedRect(-46, -11, 92, 22, 11);
      bv.statusBadge.setPosition(0, 42).setVisible(true);
    } else {
      bv.statusBadge.setVisible(false);
    }

    // Slot capacity dots
    bv.slotDots.forEach((dot, s) => {
      if (basket.locked) {
        dot.setFillStyle(0xd9c2f5);
      } else if (frozen) {
        dot.setFillStyle(0x88e1ff);
      } else if (s < basket.slots.length) {
        const item = basket.slots[s];
        if (item.hidden) {
          dot.setFillStyle(0xb266ff);
        } else {
          dot.setFillStyle(PLUSHIE_FAMILIES[item.family].accentHex);
        }
      } else {
        dot.setFillStyle(0xffffff);
      }
    });

    // Rebuild plushie sprites nestled inside the basket
    for (const sp of bv.plushSprites) {
      sp.destroy();
    }
    bv.plushSprites = [];
    for (const cb of bv.cbBadges) {
      cb.destroy();
    }
    bv.cbBadges = [];

    const showCb = accessibilityManager.getSettings().colorblindBadges;
    const offsets = this.getSlotOffsetsInBasket(basket.slots.length);
    basket.slots.forEach((item, sIdx) => {
      const off = offsets[sIdx];
      const isHopSelected =
        this.activeAbility === 'hop' &&
        this.abilityStepSource?.type === 'basket' &&
        this.abilityStepSource.index === idx &&
        this.abilityStepSource.slotIndex === sIdx;
      const yLift = isHopSelected ? -10 : 0;
      const scaleBoost = isHopSelected ? 1.12 : 1;
      let sp: Phaser.GameObjects.Sprite;
      if (item.hidden) {
        sp = this.add
          .sprite(off.x, off.y - 6 + yLift, 'mystery_capsule')
          .setScale(0.18 * scaleBoost)
          .setTint(0xdfb8ff)
          .setOrigin(0.5, 0.65);
      } else {
        const fam = PLUSHIE_FAMILIES[item.family];
        const baseScale = (0.132 + (item.stage - 1) * 0.015) * scaleBoost;
        sp = this.add
          .sprite(off.x, off.y + yLift, fam.textureKey, item.stage - 1)
          .setScale(baseScale)
          .setOrigin(0.5, 0.72);
      }
      bv.container.add(sp);
      bv.plushSprites.push(sp);

      if (showCb && !item.hidden) {
        const cbInfo = COLORBLIND_BADGES[item.family];
        const badge = this.add
          .text(off.x, off.y - 42 + yLift, `${cbInfo.symbol}${item.stage}`, {
            fontFamily: 'LilitaOne, cursive',
            fontSize: '11px',
            color: cbInfo.fg,
            backgroundColor: cbInfo.bg,
            padding: { x: 4, y: 1 }
          })
          .setOrigin(0.5);
        bv.container.add(badge);
        bv.cbBadges.push(badge);
      }
    });

    // Rebuild Ducky Float bubble above this basket if any
    bv.floatBubbleContainer.removeAll(true);
    const floatingIdx = this.floatSlots.findIndex((f) => f.basketIdx === idx);
    if (floatingIdx >= 0) {
      const fItem = this.floatSlots[floatingIdx].item;
      const bubble = this.add.graphics();
      const isSel = this.selected?.type === 'float' && this.selected.index === floatingIdx;
      bubble.fillStyle(0xd9f2ff, 0.85);
      bubble.fillCircle(0, 0, 26);
      bubble.lineStyle(3, isSel ? 0xff4f8b : 0x38b6ff, 1);
      bubble.strokeCircle(0, 0, 26);
      const fam = PLUSHIE_FAMILIES[fItem.family];
      const fSprite = this.add
        .sprite(0, 6, fam.textureKey, fItem.stage - 1)
        .setScale(0.105)
        .setOrigin(0.5, 0.65);
      const hitZone = this.add.circle(0, 0, 28, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      hitZone.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, evt: Phaser.Types.Input.EventData) => {
        evt.stopPropagation();
        this.onFloatBubbleTapped(floatingIdx);
      });
      bv.floatBubbleContainer.add([bubble, fSprite, hitZone]);
    }

    bv.container.bringToTop(bv.statusBadge);
    bv.container.bringToTop(bv.floatBubbleContainer);

    bv.glowRing.clear();
    if (this.hoveredBasketIdx === idx && !basket.locked && basket.slots.length < 3) {
      bv.glowRing.lineStyle(6, 0xffd23f, 1);
      bv.glowRing.strokeEllipse(0, 6, 130, 110);
    }
  }

  private getSlotOffsetsInBasket(count: number): { x: number; y: number }[] {
    if (count === 1) return [{ x: 0, y: 12 }];
    if (count === 2) return [{ x: -24, y: 12 }, { x: 24, y: 12 }];
    return [
      { x: -30, y: 10 },
      { x: 0, y: 17 },
      { x: 30, y: 10 }
    ];
  }

  // ==================== TEDDY HUG DOCK ====================
  private refreshHugDockVisuals(): void {
    this.hugDockContainer.removeAll(true);
    const hasAny = this.hugSlots.some(Boolean);
    if (!hasAny) return;

    const save = saveManager.getData();
    const maxSlots = isAbilityUpgradedAtLevel('hug', save.highestUnlockedLevel, this.levelNum, save.upgradedAbilities)
      ? 2
      : 1;

    const startX = maxSlots === 2 ? -34 : 0;
    for (let i = 0; i < maxSlots; i++) {
      const item = this.hugSlots[i];
      if (!item) continue;
      const sx = startX + i * 68;
      const slotC = this.add.container(sx, 0);
      const isSel = this.selected?.type === 'hug' && this.selected.index === i;

      const bg = this.add.graphics();
      bg.fillStyle(0xffe8d6, 0.96);
      bg.fillCircle(0, 0, 28);
      bg.lineStyle(3.5, isSel ? 0xff4f8b : 0xd97343, 1);
      bg.strokeCircle(0, 0, 28);

      const fam = PLUSHIE_FAMILIES[item.family];
      const sp = this.add
        .sprite(0, 6, fam.textureKey, item.stage - 1)
        .setScale(0.115)
        .setOrigin(0.5, 0.65);

      const tag = this.add
        .text(0, 26, '🤗 HUG', {
          fontFamily: 'LilitaOne, cursive',
          fontSize: '10px',
          color: '#7a3514',
          backgroundColor: '#fff5e6',
          padding: { x: 4, y: 1 }
        })
        .setOrigin(0.5);

      slotC.add([bg, sp, tag]);
      slotC.setSize(58, 58);
      slotC.setInteractive({ useHandCursor: true });
      slotC.on('pointerdown', () => {
        if (this.isMerging || this.levelEnded) return;
        audioManager.playSfx('pickup');
        const same = this.selected?.type === 'hug' && this.selected.index === i;
        this.selected = same ? null : { type: 'hug', index: i, item };
        this.refreshHugDockVisuals();
        this.drawSelectionRing();
      });
      this.hugDockContainer.add(slotC);
    }
  }

  private onFloatBubbleTapped(floatIdx: number): void {
    if (this.isMerging || this.levelEnded || modalController.isOpen()) return;
    const entry = this.floatSlots[floatIdx];
    if (!entry) return;
    audioManager.playSfx('pickup');
    const same = this.selected?.type === 'float' && this.selected.index === floatIdx;
    this.selected = same ? null : { type: 'float', index: floatIdx, item: entry.item };
    this.refreshAllBasketVisuals();
  }

  // ==================== BOTTOM TRAY: DISPENSER + ABILITIES + BOOSTERS ====================
  private buildBottomTray(): void {
    // Dispenser Housing
    const trayBg = this.add.graphics();
    trayBg.fillStyle(0x4a2545, 0.18);
    trayBg.fillRoundedRect(-188, -114, 376, 98, 24);
    trayBg.fillStyle(0xfff4fb, 0.98);
    trayBg.fillRoundedRect(-188, -118, 376, 96, 24);
    trayBg.lineStyle(4, 0xff5c93, 1);
    trayBg.strokeRoundedRect(-188, -118, 376, 96, 24);

    trayBg.fillStyle(0xffd23f, 1);
    trayBg.fillRoundedRect(-178, -112, 286, 20, 10);

    trayBg.fillStyle(0x2ec98b, 1);
    trayBg.fillRoundedRect(-176, -34, 282, 9, 4.5);
    trayBg.fillStyle(0xffffff, 0.85);
    for (let d = 0; d < 9; d++) {
      trayBg.fillCircle(-162 + d * 32, -29.5, 2.2);
    }

    // Right-Side "NEXT" Chute Housing
    trayBg.fillStyle(0xd9f7eb, 1);
    trayBg.fillRoundedRect(114, -112, 66, 84, 16);
    trayBg.lineStyle(3, 0x2ec98b, 1);
    trayBg.strokeRoundedRect(114, -112, 66, 84, 16);
    trayBg.fillStyle(0xff5c93, 1);
    trayBg.fillTriangle(104, -62, 115, -70, 115, -54);

    this.bottomTrayContainer.add(trayBg);

    const supplyLabel = this.add
      .text(-166, -102, 'PLUSHIE SUPPLY', {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '12px',
        color: '#6b3400'
      })
      .setOrigin(0, 0.5);

    this.queueCountText = this.add
      .text(98, -102, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '11px',
        color: '#7a3f00'
      })
      .setOrigin(1, 0.5);

    const nextLabel = this.add
      .text(147, -100, 'NEXT', {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '11px',
        color: '#187a52'
      })
      .setOrigin(0.5);

    this.bottomTrayContainer.add([supplyLabel, this.queueCountText, nextLabel]);

    this.nextPreviewContainer = this.add.container(147, -58);
    this.bottomTrayContainer.add(this.nextPreviewContainer);

    // 4 Active Supply Slots
    for (let i = 0; i < SUPPLY_SLOT_COUNT; i++) {
      const sx = -146 + i * 68;
      const sy = -60;
      const slotCont = this.add.container(sx, sy);
      const bg = this.add.graphics();
      this.drawSupplySlotBg(bg, false, false);
      slotCont.add(bg);
      slotCont.setSize(64, 60);
      slotCont.setInteractive({ useHandCursor: true });

      slotCont.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.onSupplyPointerDown(i, pointer);
      });

      this.bottomTrayContainer.add(slotCont);
      this.supplyVisuals.push({
        container: slotCont,
        bg,
        sprite: null,
        capsuleBadge: null,
        idleTween: null
      });
    }

    // 5 Level-Gated Character Ability Pills Row (y = 6)
    const abY = 6;
    ABILITY_ORDER.forEach((abId, idx) => {
      const ax = -148 + idx * 74;
      const c = this.add.container(ax, abY);
      const bg = this.add.graphics();
      const iconText = this.add
        .text(0, -6, '', {
          fontFamily: 'LilitaOne, cursive',
          fontSize: '15px',
          color: '#4a2545'
        })
        .setOrigin(0.5);
      const subText = this.add
        .text(0, 10, '', {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '10px',
          color: '#5a2e6b'
        })
        .setOrigin(0.5);

      c.add([bg, iconText, subText]);
      c.setSize(68, 38);
      c.setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => c.setScale(0.94));
      c.on('pointerout', () => c.setScale(1));
      c.on('pointerup', () => {
        c.setScale(1);
        if (!modalController.isOpen() && !this.isMerging && !this.levelEnded) {
          this.onAbilityButtonPressed(abId);
        }
      });

      this.bottomTrayContainer.add(c);
      this.abilityVisuals.push({ id: abId, container: c, bg, iconText, subText });
    });

    // 4 Vivid Pastel Action & Booster Buttons Row (y = 54)
    const boosterY = 54;
    const undoBtn = this.createBoosterButton(
      -139,
      boosterY,
      88,
      46,
      0xffd1e3,
      0xff4f8b,
      '↩ UNDO',
      saveManager.getData().boosters.undo,
      '#8f1d4c',
      () => this.useUndoBooster()
    );
    this.undoCountText = undoBtn.countText;

    const shuffleBtn = this.createBoosterButton(
      -47,
      boosterY,
      88,
      46,
      0xffe57f,
      0xe09b00,
      '✦ SHUFFLE',
      saveManager.getData().boosters.shuffle,
      '#6b3c00',
      () => this.useShuffleBooster()
    );
    this.shuffleCountText = shuffleBtn.countText;

    const extraBtn = this.createBoosterButton(
      45,
      boosterY,
      88,
      46,
      0xbdf5dc,
      0x22b578,
      '+ BASKET',
      saveManager.getData().boosters.extraBasket,
      '#125c3d',
      () => this.useExtraBasketBooster()
    );
    this.extraCountText = extraBtn.countText;

    const hintBtn = this.createBoosterButton(
      139,
      boosterY,
      88,
      46,
      0xd9ecff,
      0x3898ff,
      '💡 HINT',
      0,
      '#144b8a',
      () => {
        this.requestHintFromUi();
      }
    );
    hintBtn.countText.setText('FREE');

    this.hintTrayGraphics = this.add.graphics().setDepth(28);
    this.bottomTrayContainer.add([
      undoBtn.container,
      shuffleBtn.container,
      extraBtn.container,
      hintBtn.container,
      this.hintTrayGraphics
    ]);
    this.refreshAbilityBar();
    this.refreshSupplyVisuals();
  }

  // ==================== SOLVER HINT UI ====================
  public requestHintFromUi(): { description: string; leadsToWin: boolean; actionType: string | null } | null {
    if (this.isMerging || this.levelEnded || modalController.isOpen()) return null;
    audioManager.unlockAndPlayBgm();
    this.clearHintHighlight();
    this.selected = null;
    this.activeAbility = null;
    this.abilityStepSource = null;
    this.refreshAbilityBar();
    this.drawSelectionRing();

    const hint = findHint(this.puzzle, this.getAbilityContext());
    this.activeHint = hint;

    if (!hint.action) {
      audioManager.playSfx('fail');
      this.showToast(`💡 ${hint.description}`);
      return { description: hint.description, leadsToWin: false, actionType: null };
    }

    audioManager.playSfx('unlock');
    this.renderHintHighlight(hint);
    this.showToast(`💡 ${hint.description}`);
    return {
      description: hint.description,
      leadsToWin: hint.leadsToWin,
      actionType: hint.action.type
    };
  }

  private clearHintHighlight(): void {
    this.activeHint = null;
    for (const tw of this.hintPulseTweens) {
      tw.stop();
    }
    this.hintPulseTweens = [];
    if (this.hintBoardContainer && this.hintBoardContainer.scene) {
      this.hintBoardContainer.removeAll(true);
    }
    if (this.hintTrayGraphics && this.hintTrayGraphics.scene) {
      this.hintTrayGraphics.clear();
      this.hintTrayGraphics.setAlpha(1);
    }
  }

  private renderHintHighlight(hint: HintResult): void {
    const act = hint.action;
    if (!act) return;
    const reduced = saveManager.getData().settings.reducedMotion;
    this.boardContainer.bringToTop(this.hintBoardContainer);
    this.bottomTrayContainer.bringToTop(this.hintTrayGraphics);

    const addBoardRing = (x: number, y: number, rx: number, ry: number, color: number, tag: string) => {
      const ringC = this.add.container(x, y);
      const g = this.add.graphics();
      g.lineStyle(6, 0xffffff, 0.95);
      g.strokeEllipse(0, 0, rx, ry);
      g.lineStyle(4, color, 1);
      g.strokeEllipse(0, 0, rx, ry);
      const badge = this.add
        .text(0, -ry / 2 - 10, tag, {
          fontFamily: 'LilitaOne, cursive',
          fontSize: '12px',
          color: '#ffffff',
          stroke: '#4a2545',
          strokeThickness: 4
        })
        .setOrigin(0.5);
      ringC.add([g, badge]);
      this.hintBoardContainer.add(ringC);

      if (!reduced) {
        const tw = this.tweens.add({
          targets: ringC,
          scaleX: 1.07,
          scaleY: 1.07,
          duration: 460,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut'
        });
        this.hintPulseTweens.push(tw);
      }
    };

    const addTrayRect = (x: number, y: number, w: number, h: number, color: number) => {
      this.hintTrayGraphics.lineStyle(6, 0xffffff, 0.95);
      this.hintTrayGraphics.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 16);
      this.hintTrayGraphics.lineStyle(4, color, 1);
      this.hintTrayGraphics.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 16);
      if (!reduced) {
        const tw = this.tweens.add({
          targets: this.hintTrayGraphics,
          alpha: { from: 1, to: 0.38 },
          duration: 460,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut'
        });
        this.hintPulseTweens.push(tw);
      }
    };

    const highlightAbilityBtn = (abId: AbilityId) => {
      const av = this.abilityVisuals.find((v) => v.id === abId);
      if (av) addTrayRect(av.container.x, av.container.y, 74, 44, 0xffd23f);
    };

    if (act.type === 'place') {
      if (act.source.type === 'supply') {
        const sv = this.supplyVisuals[act.source.index];
        if (sv) addTrayRect(sv.container.x, sv.container.y, 68, 62, 0xffd23f);
      } else if (act.source.type === 'basket') {
        const bv = this.basketVisuals[act.source.index];
        if (bv) addBoardRing(bv.container.x, bv.container.y + 8, 130, 102, 0xffd23f, 'PICK');
      } else if (act.source.type === 'hug') {
        addBoardRing(this.hugDockContainer.x, this.hugDockContainer.y, 70, 70, 0xffd23f, 'HUG');
      } else if (act.source.type === 'float') {
        const entry = this.floatSlots[act.source.index];
        const bv = entry ? this.basketVisuals[entry.basketIdx] : null;
        if (bv) addBoardRing(bv.container.x, bv.container.y - 58, 64, 64, 0xffd23f, 'FLOAT');
      }
      const targetBv = this.basketVisuals[act.targetBasketIdx];
      if (targetBv) addBoardRing(targetBv.container.x, targetBv.container.y + 8, 132, 104, 0x2ec98b, 'HERE!');
    } else if (act.type === 'openCapsule') {
      const sv = this.supplyVisuals[act.supplyIdx];
      if (sv) addTrayRect(sv.container.x, sv.container.y, 68, 62, 0xffd23f);
    } else if (act.type === 'revealBasketHidden') {
      const bv = this.basketVisuals[act.basketIdx];
      if (bv) addBoardRing(bv.container.x, bv.container.y + 8, 132, 104, 0xb266ff, 'TAP!');
    } else if (act.type === 'abilityReveal') {
      highlightAbilityBtn('reveal');
    } else if (act.type === 'abilityHug') {
      highlightAbilityBtn('hug');
      const bv = this.basketVisuals[act.basketIdx];
      if (bv) addBoardRing(bv.container.x, bv.container.y + 8, 130, 102, 0xd97343, 'HUG');
    } else if (act.type === 'abilityFloat') {
      highlightAbilityBtn('float');
      const bv = this.basketVisuals[act.basketIdx];
      if (bv) addBoardRing(bv.container.x, bv.container.y + 8, 130, 102, 0x38b6ff, 'FLOAT');
    } else if (act.type === 'abilityHop') {
      highlightAbilityBtn('hop');
      const fromBv = this.basketVisuals[act.fromBasketIdx];
      const toBv = this.basketVisuals[act.toBasketIdx];
      if (fromBv) addBoardRing(fromBv.container.x, fromBv.container.y + 8, 130, 102, 0xffd23f, 'HOP');
      if (toBv) addBoardRing(toBv.container.x, toBv.container.y + 8, 132, 104, 0x2ec98b, 'HERE!');
    } else if (act.type === 'abilitySwap') {
      highlightAbilityBtn('swap');
      const bvA = this.basketVisuals[act.basketA];
      const bvB = this.basketVisuals[act.basketB];
      if (bvA) addBoardRing(bvA.container.x, bvA.container.y + 8, 130, 102, 0xff5c93, 'SWAP');
      if (bvB) addBoardRing(bvB.container.x, bvB.container.y + 8, 130, 102, 0xff5c93, 'SWAP');
    } else if (act.type === 'abilitySuperSwap') {
      highlightAbilityBtn('swap');
      const bv = this.basketVisuals[act.basketIdx];
      const sv = this.supplyVisuals[act.supplyIdx];
      if (bv) addBoardRing(bv.container.x, bv.container.y + 8, 130, 102, 0xff5c93, 'SWAP');
      if (sv) addTrayRect(sv.container.x, sv.container.y, 68, 62, 0xff5c93);
    }
  }

  private refreshAbilityBar(): void {
    const save = saveManager.getData();
    for (const av of this.abilityVisuals) {
      const def = ABILITIES[av.id];
      const unlocked = isAbilityUnlockedAtLevel(
        av.id,
        save.highestUnlockedLevel,
        this.levelNum,
        save.unlockedAbilities
      );
      const upgraded = isAbilityUpgradedAtLevel(
        av.id,
        save.highestUnlockedLevel,
        this.levelNum,
        save.upgradedAbilities
      );
      const isActive = this.activeAbility === av.id;
      const uses = this.abilityUsesLeft[av.id];
      const enabled = unlocked && uses > 0;

      av.bg.clear();
      if (!unlocked) {
        av.container.setAlpha(0.72);
        if (av.container.input) av.container.input.cursor = 'default';
        av.bg.fillStyle(0xf0e7f2, 0.92);
        av.bg.fillRoundedRect(-34, -19, 68, 38, 12);
        av.bg.lineStyle(2, 0xcab8d1, 1);
        av.bg.strokeRoundedRect(-34, -19, 68, 38, 12);
        av.iconText.setText(`🔒`).setColor('#94809e');
        av.subText.setText(`Lv.${def.unlockLevel}`).setColor('#8c7896');
      } else {
        av.container.setAlpha(enabled || isActive ? 1 : 0.56);
        if (av.container.input) av.container.input.cursor = enabled || isActive ? 'pointer' : 'default';
        const fill = isActive ? 0xffd23f : enabled ? 0xffffff : 0xefe6ee;
        const border = isActive ? 0xff4f8b : enabled ? def.hex : 0xbdb0bd;
        av.bg.fillStyle(fill, 0.98);
        av.bg.fillRoundedRect(-34, -19, 68, 38, 12);
        av.bg.lineStyle(isActive ? 3.5 : 2.5, border, 1);
        av.bg.strokeRoundedRect(-34, -19, 68, 38, 12);
        const shortName = av.id.charAt(0).toUpperCase() + av.id.slice(1);
        av.iconText.setText(`${def.icon}${upgraded ? '+' : ''}`).setColor('#4a2545');
        av.subText.setText(`${shortName} (${uses})`).setColor(enabled ? def.color : '#8a7a8a');
      }
    }
    if (window.game) {
      window.game.state.abilityCharges = { ...this.abilityUsesLeft };
    }
  }

  private onAbilityButtonPressed(abId: AbilityId): void {
    const save = saveManager.getData();
    const def = ABILITIES[abId];
    const unlocked = isAbilityUnlockedAtLevel(
      abId,
      save.highestUnlockedLevel,
      this.levelNum,
      save.unlockedAbilities
    );

    if (!unlocked) {
      audioManager.playSfx('fail');
      this.showToast(`🔒 ${def.baseName} unlocks at Level ${def.unlockLevel}!`);
      return;
    }

    if (this.activeAbility === abId) {
      this.activeAbility = null;
      this.abilityStepSource = null;
      this.refreshAbilityBar();
      this.refreshAllBasketVisuals();
      this.showToast('Ability cancelled.');
      return;
    }

    if (this.abilityUsesLeft[abId] <= 0) {
      audioManager.playSfx('fail');
      const famName = PLUSHIE_FAMILIES[def.family].name;
      this.showToast(`Evolve ${famName} to earn +1 ${def.baseName}!`);
      return;
    }

    audioManager.unlockAndPlayBgm();
    audioManager.playSfx('click');

    // Kitty Reveal triggers immediately!
    if (abId === 'reveal') {
      this.executeKittyReveal();
      return;
    }

    this.selected = null;
    this.abilityStepSource = null;
    this.activeAbility = abId;
    this.refreshAbilityBar();
    this.refreshAllBasketVisuals();

    const prompts: Record<AbilityId, string> = {
      hug: '🤗 Tap a basket plushie to hold it outside!',
      hop: '🐸 Tap ANY plushie (any slot) to hop it!',
      swap: '🐰 Tap the 1st basket to swap plushies!',
      float: '🫧 Tap a basket plushie to float it above!',
      reveal: ''
    };
    this.showToast(prompts[abId]);
  }

  private findPlushieSlotInBasket(basketIdx: number, pointer: Phaser.Input.Pointer): number {
    const basket = this.baskets[basketIdx];
    const bv = this.basketVisuals[basketIdx];
    if (!basket || !bv || basket.slots.length <= 1) return 0;

    const boardLx = (pointer.x - this.boardContainer.x) / this.boardContainer.scaleX;
    const boardLy = (pointer.y - this.boardContainer.y) / this.boardContainer.scaleY;
    const localX = boardLx - bv.container.x;
    const localY = boardLy - bv.container.y;

    const offsets = this.getSlotOffsetsInBasket(basket.slots.length);
    let bestIdx = 0;
    let bestDistSq = Infinity;
    for (let i = 0; i < offsets.length; i++) {
      const dx = localX - offsets[i].x;
      const dy = localY - (offsets[i].y - 14);
      const distSq = dx * dx + dy * dy;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  private executeKittyReveal(): void {
    this.clearHintHighlight();
    this.pushUndoSnapshot();

    const hiddenBaskets = this.baskets
      .map((b, idx) => (b.slots.some((s) => s.hidden) ? idx : -1))
      .filter((idx) => idx >= 0);

    const res = executeReveal(this.puzzle, this.getAbilityContext());
    if (!res.ok) return;
    this.recordDiscoveries(res.discoveredKeys);

    for (const idx of hiddenBaskets) {
      const bv = this.basketVisuals[idx];
      if (bv) this.spawnMergeParticles(bv.container.x, bv.container.y, 8);
    }

    const preview = this.supplyQueue
      .slice(0, 3)
      .map((s) => PLUSHIE_FAMILIES[s.family].name)
      .join(' → ');

    audioManager.playSfx('unlock');
    this.refreshAllBasketVisuals();
    this.refreshSupplyVisuals();
    this.refreshAbilityBar();
    this.updateHudCounters();

    if (res.upgradedSupplyItem) {
      this.showToast(`🔍 Super Reveal! Upgraded 1 Mini! Next: ${preview}`);
    } else if ((res.revealedCount ?? 0) > 0) {
      this.showToast(`🔍 Revealed ${res.revealedCount}! Next: ${preview}`);
    } else {
      this.showToast(`🔍 Next in supply: ${preview}`);
    }
  }

  private handleAbilityBasketTap(basketIdx: number, pointer: Phaser.Input.Pointer): boolean {
    if (!this.activeAbility) return false;
    const basket = this.baskets[basketIdx];
    const ctx = this.getAbilityContext();

    if (this.activeAbility === 'hug') {
      if (basket.locked || basket.slots.length === 0) {
        this.wobbleBasket(basketIdx);
        this.showToast('Pick a basket with a plushie to Hug!');
        return true;
      }
      this.pushUndoSnapshot();
      const res = executeHug(this.puzzle, basketIdx, ctx);
      if (!res.ok) {
        this.undoStack.pop();
        this.showToast(res.reason ?? 'Cannot Hug right now.');
        this.activeAbility = null;
        this.refreshAbilityBar();
        return true;
      }
      this.clearHintHighlight();
      this.recordDiscoveries(res.discoveredKeys);
      this.activeAbility = null;
      audioManager.playSfx('booster');
      this.refreshAllBasketVisuals();
      this.refreshAbilityBar();
      const item = res.movedItem!;
      this.showToast(`🤗 Teddy is hugging ${getPlushieTitle(item.family, item.stage)}!`);
      return true;
    }

    if (this.activeAbility === 'float') {
      if (basket.locked || basket.slots.length === 0) {
        this.wobbleBasket(basketIdx);
        this.showToast('Pick a basket with a plushie to Float!');
        return true;
      }
      this.pushUndoSnapshot();
      const res = executeFloat(this.puzzle, basketIdx, ctx);
      if (!res.ok) {
        this.undoStack.pop();
        this.showToast(res.reason ?? 'Cannot Float right now.');
        if (res.reason?.includes('Max floating')) {
          this.activeAbility = null;
          this.refreshAbilityBar();
        }
        return true;
      }
      this.clearHintHighlight();
      this.recordDiscoveries(res.discoveredKeys);
      this.activeAbility = null;
      audioManager.playSfx('booster');
      this.refreshAllBasketVisuals();
      this.refreshAbilityBar();
      const item = res.movedItem!;
      this.showToast(`🫧 ${getPlushieTitle(item.family, item.stage)} is floating!`);
      return true;
    }

    if (this.activeAbility === 'hop') {
      if (!this.abilityStepSource) {
        if (basket.locked || basket.slots.length === 0) {
          this.wobbleBasket(basketIdx);
          this.showToast('Tap a basket with a plushie to Hop!');
          return true;
        }
        const slotIndex = this.findPlushieSlotInBasket(basketIdx, pointer);
        this.abilityStepSource = { type: 'basket', index: basketIdx, slotIndex };
        audioManager.playSfx('pickup');
        this.refreshAllBasketVisuals();
        const picked = basket.slots[slotIndex];
        const pickedName = picked.hidden ? 'Mystery Plushie' : getPlushieTitle(picked.family, picked.stage);
        this.showToast(`🐸 Hop ${pickedName} → tap target basket!`);
        return true;
      } else {
        const fromIdx = this.abilityStepSource.index;
        if (fromIdx === basketIdx) {
          const tappedSlot = this.findPlushieSlotInBasket(basketIdx, pointer);
          if (basket.slots.length > 1 && tappedSlot !== this.abilityStepSource.slotIndex) {
            this.abilityStepSource = { type: 'basket', index: basketIdx, slotIndex: tappedSlot };
            audioManager.playSfx('pickup');
            this.refreshAllBasketVisuals();
            const picked = basket.slots[tappedSlot];
            const pickedName = picked.hidden ? 'Mystery Plushie' : getPlushieTitle(picked.family, picked.stage);
            this.showToast(`🐸 Hop ${pickedName} → tap target basket!`);
            return true;
          }
          this.abilityStepSource = null;
          this.activeAbility = null;
          this.refreshAbilityBar();
          this.refreshAllBasketVisuals();
          return true;
        }
        if (basket.locked || basket.slots.length >= 3) {
          this.wobbleBasket(basketIdx);
          this.showToast('Destination basket needs an open space!');
          return true;
        }
        this.pushUndoSnapshot();
        const rawSlotIdx = this.abilityStepSource.slotIndex ?? this.baskets[fromIdx].slots.length - 1;
        const res = executeHop(this.puzzle, fromIdx, rawSlotIdx, basketIdx, ctx);
        if (!res.ok || !res.movedItem) {
          this.undoStack.pop();
          return true;
        }
        this.clearHintHighlight();
        this.recordDiscoveries(res.discoveredKeys);
        const superHop = isAbilityUpgradedAtLevel('hop', ctx.highestUnlockedLevel, this.levelNum, ctx.upgradedAbilities);
        this.activeAbility = null;
        this.abilityStepSource = null;
        audioManager.playSfx('booster');
        this.refreshAllBasketVisuals();
        this.refreshAbilityBar();
        this.updateHudCounters();

        const destBv = this.basketVisuals[basketIdx];
        const landedSprite = destBv?.plushSprites[destBv.plushSprites.length - 1];
        if (landedSprite && !saveManager.getData().settings.reducedMotion) {
          const s = landedSprite.scaleX;
          this.tweens.add({
            targets: landedSprite,
            scaleX: s * 1.22,
            scaleY: s * 0.78,
            duration: 110,
            yoyo: true,
            ease: 'Quad.easeOut'
          });
        }

        if (res.pendingMergeBasketIndices.length > 0) {
          this.triggerMergeAnimation(res.pendingMergeBasketIndices[0]);
        } else {
          const movedTitle = getPlushieTitle(res.movedItem.family, res.movedItem.stage);
          this.showToast(superHop ? `🐸 Super Hopped ${movedTitle}!` : `🐸 Hopped ${movedTitle}!`);
          this.checkPostTurnConditions();
          this.syncWindowState('playing');
        }
        return true;
      }
    }

    if (this.activeAbility === 'swap') {
      if (basket.locked || basket.slots.length === 0) {
        this.wobbleBasket(basketIdx);
        this.showToast('Tap a basket with a plushie to Swap!');
        return true;
      }
      if (!this.abilityStepSource) {
        this.abilityStepSource = { type: 'basket', index: basketIdx };
        audioManager.playSfx('pickup');
        this.showToast('🐰 Now tap the 2nd basket to swap!');
        return true;
      } else {
        const fromIdx = this.abilityStepSource.index;
        if (fromIdx === basketIdx) {
          this.abilityStepSource = null;
          this.activeAbility = null;
          this.refreshAbilityBar();
          return true;
        }
        this.pushUndoSnapshot();
        const res = executeSwapBaskets(this.puzzle, fromIdx, basketIdx);
        if (!res.ok) {
          this.undoStack.pop();
          return true;
        }
        this.clearHintHighlight();
        this.activeAbility = null;
        this.abilityStepSource = null;
        audioManager.playSfx('booster');
        this.refreshAllBasketVisuals();
        this.refreshAbilityBar();

        if (res.pendingMergeBasketIndices.length > 0) {
          this.triggerMergeAnimation(res.pendingMergeBasketIndices[0]);
        } else {
          this.showToast('🐰 Plushies Swapped!');
          this.checkPostTurnConditions();
        }
        return true;
      }
    }

    return false;
  }

  private drawSupplySlotBg(
    g: Phaser.GameObjects.Graphics,
    isSelected: boolean,
    isCapsule: boolean
  ): void {
    g.clear();
    if (isSelected) {
      g.fillStyle(0xffd6e9, 1);
      g.fillRoundedRect(-31, -28, 62, 56, 15);
      g.lineStyle(4, 0xff4f8b, 1);
      g.strokeRoundedRect(-31, -28, 62, 56, 15);
    } else if (isCapsule) {
      g.fillStyle(0xfff0b3, 1);
      g.fillRoundedRect(-31, -28, 62, 56, 15);
      g.lineStyle(3, 0xffa800, 1);
      g.strokeRoundedRect(-31, -28, 62, 56, 15);
    } else {
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(-31, -28, 62, 56, 15);
      g.lineStyle(2.5, 0xd9b3ff, 1);
      g.strokeRoundedRect(-31, -28, 62, 56, 15);
    }
  }

  private createBoosterButton(
    x: number,
    y: number,
    w: number,
    h: number,
    fillHex: number,
    borderHex: number,
    label: string,
    initialCount: number,
    textColor: string,
    onClick: () => void
  ): { container: Phaser.GameObjects.Container; countText: Phaser.GameObjects.Text } {
    const c = this.add.container(x, y);
    const sh = this.add.graphics();
    sh.fillStyle(borderHex, 1);
    sh.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, 16);

    const bg = this.add.graphics();
    bg.fillStyle(fillHex, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    bg.lineStyle(3, borderHex, 1);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    bg.fillStyle(0xffffff, 0.35);
    bg.fillRoundedRect(-w / 2 + 8, -h / 2 + 4, w - 16, 14, 7);

    const lbl = this.add
      .text(0, -6, label, {
        fontFamily: 'LilitaOne, cursive',
        fontSize: w <= 92 ? '12px' : '14px',
        color: textColor
      })
      .setOrigin(0.5);

    const countText = this.add
      .text(0, 12, `x${initialCount}`, {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '12px',
        color: textColor
      })
      .setOrigin(0.5);

    c.add([sh, bg, lbl, countText]);
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => c.setScale(0.94));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => {
      c.setScale(1);
      if (!modalController.isOpen() && !this.isMerging && !this.levelEnded) {
        onClick();
      }
    });

    return { container: c, countText };
  }

  private refreshSupplyVisuals(animatedSlotIdx = -1): void {
    const reduced = saveManager.getData().settings.reducedMotion;

    this.supplySlots.forEach((item, idx) => {
      const sv = this.supplyVisuals[idx];
      if (!sv) return;
      if (sv.idleTween) {
        sv.idleTween.stop();
        sv.idleTween = null;
      }
      if (sv.sprite) {
        sv.sprite.destroy();
        sv.sprite = null;
      }
      if (sv.capsuleBadge) {
        sv.capsuleBadge.destroy();
        sv.capsuleBadge = null;
      }

      const isSelected = this.selected?.type === 'supply' && this.selected.index === idx;
      this.drawSupplySlotBg(sv.bg, isSelected, !!item?.isCapsule);

      if (item) {
        if (item.isCapsule) {
          const capScale = 0.2;
          sv.sprite = this.add
            .sprite(0, 2, 'mystery_capsule')
            .setScale(capScale)
            .setOrigin(0.5);
          sv.container.add(sv.sprite);

          sv.capsuleBadge = this.add
            .text(0, 20, 'TAP!', {
              fontFamily: 'LilitaOne, cursive',
              fontSize: '10px',
              color: '#ffffff',
              stroke: '#c92a63',
              strokeThickness: 3
            })
            .setOrigin(0.5);
          sv.container.add(sv.capsuleBadge);

          if (!reduced) {
            sv.idleTween = this.tweens.add({
              targets: sv.sprite,
              angle: { from: -8, to: 8 },
              y: -2,
              duration: 520,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut'
            });
          }
        } else {
          const fam = PLUSHIE_FAMILIES[item.family];
          const scale = 0.155 + (item.stage - 1) * 0.013;
          sv.sprite = this.add
            .sprite(0, 20, fam.textureKey, item.stage - 1)
            .setScale(scale)
            .setOrigin(0.5, 0.9);
          sv.container.add(sv.sprite);

          if (accessibilityManager.getSettings().colorblindBadges) {
            const cbInfo = COLORBLIND_BADGES[item.family];
            sv.capsuleBadge = this.add
              .text(0, 22, `${cbInfo.symbol}${item.stage}`, {
                fontFamily: 'LilitaOne, cursive',
                fontSize: '10px',
                color: cbInfo.fg,
                backgroundColor: cbInfo.bg,
                padding: { x: 4, y: 1 }
              })
              .setOrigin(0.5);
            sv.container.add(sv.capsuleBadge);
          }

          if (!reduced) {
            if (animatedSlotIdx === idx) {
              sv.sprite.setPosition(60, 6).setScale(scale * 0.35);
              this.tweens.add({
                targets: sv.sprite,
                x: 0,
                y: 20,
                scaleX: scale * 1.16,
                scaleY: scale * 0.84,
                duration: 240,
                ease: 'Back.easeOut',
                onComplete: () => {
                  if (!sv.sprite || !sv.sprite.scene) return;
                  this.tweens.add({
                    targets: sv.sprite,
                    scaleX: scale,
                    scaleY: scale,
                    duration: 140,
                    ease: 'Elastic.easeOut'
                  });
                }
              });
            }
            sv.idleTween = this.tweens.add({
              targets: sv.sprite,
              y: 17,
              duration: 950 + idx * 140,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
              delay: idx * 150
            });
          }
        }
      }
    });

    if (this.nextPreviewSprite) {
      this.nextPreviewSprite.destroy();
      this.nextPreviewSprite = null;
    }
    const nextUp = this.supplyQueue[0];
    if (nextUp) {
      if (nextUp.isCapsule) {
        this.nextPreviewSprite = this.add
          .sprite(0, 4, 'mystery_capsule')
          .setScale(0.165)
          .setOrigin(0.5);
      } else {
        const fam = PLUSHIE_FAMILIES[nextUp.family];
        this.nextPreviewSprite = this.add
          .sprite(0, 16, fam.textureKey, nextUp.stage - 1)
          .setScale(0.125)
          .setOrigin(0.5, 0.9);
      }
      this.nextPreviewContainer.add(this.nextPreviewSprite);
    }

    const activeSupply = this.supplySlots.filter(Boolean).length;
    this.queueCountText.setText(`${activeSupply + this.supplyQueue.length} left`);
    this.drawSelectionRing();
  }

  // ==================== MYSTERY CAPSULE POP ====================
  private openCapsuleInSlot(slotIdx: number): void {
    const existing = this.supplySlots[slotIdx];
    if (!existing || !existing.isCapsule) return;

    this.clearHintHighlight();
    this.pushUndoSnapshot();
    const item = openCapsule(this.puzzle, slotIdx);
    if (!item) return;
    this.recordDiscoveries([plushieKey(item.family, item.stage)], true);

    audioManager.playSfx('unlock');
    const sv = this.supplyVisuals[slotIdx];
    this.refreshSupplyVisuals();

    if (sv) {
      this.spawnCapsuleBurstInTray(sv.container.x, sv.container.y);
      this.spawnFloatingText(
        this.bottomTrayContainer,
        sv.container.x,
        sv.container.y - 36,
        `SURPRISE! ${getPlushieTitle(item.family, item.stage)}`,
        '#ff4f8b',
        '15px'
      );
    }

    this.selected = { type: 'supply', index: slotIdx, item };
    this.drawSelectionRing();
    this.updateHudCounters();
    this.syncWindowState('playing');
  }

  private spawnCapsuleBurstInTray(localX: number, localY: number): void {
    const count = saveManager.getData().settings.reducedMotion ? 4 : 10;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const dist = Phaser.Math.Between(26, 52);
      const p = this.add
        .image(localX, localY, 'sparkle_star')
        .setScale(0.42)
        .setTint(CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
      this.bottomTrayContainer.add(p);
      this.tweens.add({
        targets: p,
        x: localX + Math.cos(angle) * dist,
        y: localY + Math.sin(angle) * dist - 10,
        scale: 0.08,
        alpha: 0,
        angle: 140,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy()
      });
    }
  }

  // ==================== INPUT: TAP-TO-PLACE & DRAG-AND-DROP ====================
  private onSupplyPointerDown(slotIdx: number, pointer: Phaser.Input.Pointer): void {
    if (this.isMerging || this.levelEnded || modalController.isOpen()) return;
    audioManager.unlockAndPlayBgm();
    const item = this.supplySlots[slotIdx];
    if (!item) return;

    // Super Swap can swap a selected basket plushie with a supply plushie
    if (this.activeAbility === 'swap' && this.abilityStepSource?.type === 'basket') {
      const ctx = this.getAbilityContext();
      if (isAbilityUpgradedAtLevel('swap', ctx.highestUnlockedLevel, this.levelNum, ctx.upgradedAbilities)) {
        this.pushUndoSnapshot();
        const res = executeSuperSwapWithSupply(this.puzzle, this.abilityStepSource.index, slotIdx, ctx);
        if (!res.ok) {
          this.undoStack.pop();
          return;
        }
        this.clearHintHighlight();
        this.recordDiscoveries(res.discoveredKeys);
        this.activeAbility = null;
        this.abilityStepSource = null;
        audioManager.playSfx('booster');
        this.refreshAllBasketVisuals();
        this.refreshSupplyVisuals();
        this.refreshAbilityBar();
        if (res.pendingMergeBasketIndices.length > 0) {
          this.triggerMergeAnimation(res.pendingMergeBasketIndices[0]);
        } else {
          this.showToast('🐰 Super Swapped with supply!');
        }
        return;
      }
    }

    audioManager.playSfx('pickup');
    this.draggingSource = { type: 'supply', index: slotIdx, item };
    this.dragStartX = pointer.x;
    this.dragStartY = pointer.y;
    this.isDragging = false;
  }

  private onBasketPointerDown(basketIdx: number, pointer: Phaser.Input.Pointer): void {
    if (this.isMerging || this.levelEnded || modalController.isOpen()) return;
    audioManager.unlockAndPlayBgm();

    if (this.handleAbilityBasketTap(basketIdx, pointer)) return;

    const basket = this.baskets[basketIdx];
    if (!basket) return;

    if (basket.locked) {
      this.wobbleBasket(basketIdx);
      this.resetCombo();
      const rem = Math.max(1, basket.unlockMergesNeeded - this.mergesDone);
      this.showToast(`🔒 Merge ${rem} more time${rem > 1 ? 's' : ''} to untie!`);
      return;
    }

    if (this.selected) {
      if (this.selected.type === 'basket' && this.selected.index === basketIdx) {
        this.selected = null;
        this.drawSelectionRing();
        return;
      }
      if (basket.slots.length < 3) {
        this.executeMove(this.selected, basketIdx);
        return;
      } else {
        this.wobbleBasket(basketIdx);
        this.resetCombo();
        this.showToast('Basket is full! Try another or use an ability.');
        return;
      }
    }

    // If tapping a Mystery Basket with hidden plushie & nothing selected, reveal 1 hidden plushie!
    if (basket.slots.some((s) => s.hidden)) {
      this.clearHintHighlight();
      this.pushUndoSnapshot();
      const hiddenItem = revealHiddenInBasket(this.puzzle, basketIdx);
      if (hiddenItem) {
        this.recordDiscoveries([plushieKey(hiddenItem.family, hiddenItem.stage)]);
        audioManager.playSfx('unlock');
        const bv = this.basketVisuals[basketIdx];
        if (bv) this.spawnMergeParticles(bv.container.x, bv.container.y, 8);
        this.refreshBasketVisual(basketIdx);
        this.updateHudCounters();
        this.showToast(`🎁 Revealed ${getPlushieTitle(hiddenItem.family, hiddenItem.stage)}!`);
      }
      return;
    }

    if (basket.kind === 'sleepy' && basket.sleepTurnsLeft > 0) {
      this.wobbleBasket(basketIdx);
      this.resetCombo();
      this.showToast(`💤 Sleepy basket! Merge ${basket.sleepTurnsLeft}x or use Froggy Hop.`);
      return;
    }

    if (basket.slots.length > 0) {
      const slotIndex = basket.slots.length - 1;
      const item = basket.slots[slotIndex];
      audioManager.playSfx('pickup');
      this.draggingSource = { type: 'basket', index: basketIdx, slotIndex, item };
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.isDragging = false;
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.draggingSource || !pointer.isDown) return;

    const dist = Phaser.Math.Distance.Between(
      this.dragStartX,
      this.dragStartY,
      pointer.x,
      pointer.y
    );

    if (!this.isDragging && dist > 10) {
      this.isDragging = true;
      this.selected = null;
      this.drawSelectionRing();
      const item = this.draggingSource.item;
      if (item.isCapsule) {
        this.dragSprite = this.add
          .sprite(pointer.x, pointer.y, 'mystery_capsule')
          .setScale(0.21 * this.boardScale)
          .setDepth(50)
          .setAlpha(0.95);
      } else {
        const fam = PLUSHIE_FAMILIES[item.family];
        this.dragSprite = this.add
          .sprite(pointer.x, pointer.y, fam.textureKey, item.stage - 1)
          .setScale(0.165 * this.boardScale)
          .setDepth(50)
          .setAlpha(0.95);
      }
    }

    if (this.isDragging && this.dragSprite) {
      this.dragSprite.setPosition(pointer.x, pointer.y - 16);
      const hitIdx = this.findBasketAtWorldPoint(pointer.x, pointer.y);
      if (hitIdx !== this.hoveredBasketIdx) {
        const prev = this.hoveredBasketIdx;
        this.hoveredBasketIdx = hitIdx;
        if (prev >= 0) this.refreshBasketVisual(prev);
        if (hitIdx >= 0) this.refreshBasketVisual(hitIdx);
      }
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (!this.draggingSource) return;

    const src = this.draggingSource;
    this.draggingSource = null;

    if (this.dragSprite) {
      this.dragSprite.destroy();
      this.dragSprite = null;
    }

    const prevHover = this.hoveredBasketIdx;
    this.hoveredBasketIdx = -1;
    if (prevHover >= 0) this.refreshBasketVisual(prevHover);

    if (this.isDragging) {
      this.isDragging = false;
      const targetIdx = this.findBasketAtWorldPoint(pointer.x, pointer.y);
      if (targetIdx >= 0) {
        const targetBasket = this.baskets[targetIdx];
        const sameBasket = src.type === 'basket' && src.index === targetIdx;
        if (!sameBasket && targetBasket && !targetBasket.locked && targetBasket.slots.length < 3) {
          this.executeMove(src, targetIdx);
        } else if (!sameBasket && targetBasket) {
          this.wobbleBasket(targetIdx);
          this.resetCombo();
        }
      }
    } else {
      if (src.type === 'supply' && src.item.isCapsule) {
        this.openCapsuleInSlot(src.index);
        return;
      }

      const isSame =
        this.selected &&
        this.selected.type === src.type &&
        this.selected.index === src.index;
      this.selected = isSame ? null : src;
      this.drawSelectionRing();
      this.syncWindowState('playing');
    }
  }

  private findBasketAtWorldPoint(wx: number, wy: number): number {
    const lx = (wx - this.boardContainer.x) / this.boardContainer.scaleX;
    const ly = (wy - this.boardContainer.y) / this.boardContainer.scaleY;

    for (let i = 0; i < this.basketVisuals.length; i++) {
      if (this.basketVisuals[i].hitAreaRect.contains(lx, ly)) {
        return i;
      }
    }
    return -1;
  }

  private drawSelectionRing(): void {
    this.selectionRing.clear();

    this.supplyVisuals.forEach((sv, idx) => {
      const isSel = this.selected?.type === 'supply' && this.selected.index === idx;
      const isCap = !!this.supplySlots[idx]?.isCapsule;
      this.drawSupplySlotBg(sv.bg, isSel, isCap);
    });

    if (this.selected?.type === 'basket') {
      const bv = this.basketVisuals[this.selected.index];
      if (bv) {
        this.selectionRing.lineStyle(5, 0xff4f8b, 1);
        this.selectionRing.strokeEllipse(bv.container.x, bv.container.y + 6, 128, 108);
      }
    }

    if (this.activeAbility === 'hop' && this.abilityStepSource?.type === 'basket') {
      const bIdx = this.abilityStepSource.index;
      const basket = this.baskets[bIdx];
      const bv = this.basketVisuals[bIdx];
      if (basket && bv && basket.slots.length > 0) {
        const slotIdx = Math.max(
          0,
          Math.min(this.abilityStepSource.slotIndex ?? basket.slots.length - 1, basket.slots.length - 1)
        );
        const offsets = this.getSlotOffsetsInBasket(basket.slots.length);
        const off = offsets[slotIdx];
        if (off) {
          const rx = bv.container.x + off.x;
          const ry = bv.container.y + off.y - 24;
          this.selectionRing.lineStyle(6, 0xffffff, 0.95);
          this.selectionRing.strokeCircle(rx, ry, 26);
          this.selectionRing.lineStyle(4, 0x2ec98b, 1);
          this.selectionRing.strokeCircle(rx, ry, 26);
        }
      }
    }
  }

  // ==================== MOVE & SIGNATURE 3-TO-1 MERGE ====================
  private pushUndoSnapshot(): void {
    this.undoStack.push(createSnapshot(this.puzzle, this.mergeCombo));
    if (this.undoStack.length > 25) this.undoStack.shift();
  }

  private executeMove(src: SelectedSource, targetBasketIdx: number): void {
    const floatSourceBasketIdx = src.type === 'float' ? this.floatSlots[src.index]?.basketIdx ?? -1 : -1;
    this.pushUndoSnapshot();
    const res = executePlacement(
      this.puzzle,
      { type: src.type, index: src.index, slotIndex: src.slotIndex },
      targetBasketIdx
    );
    if (!res.ok) {
      this.undoStack.pop();
      return;
    }

    this.clearHintHighlight();
    this.selected = null;
    this.drawSelectionRing();
    this.recordDiscoveries(res.discoveredKeys);

    if (src.type === 'hug') {
      this.refreshHugDockVisuals();
    } else if (src.type === 'float' && floatSourceBasketIdx >= 0) {
      this.refreshBasketVisual(floatSourceBasketIdx);
    } else if (src.type === 'basket') {
      this.refreshBasketVisual(src.index);
    }

    audioManager.playSfx(res.poppedCapsule ? 'unlock' : 'place');
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(12);
    }

    this.refreshBasketVisual(targetBasketIdx);
    this.refreshSupplyVisuals(res.refilledSlot);
    this.updateHudCounters();

    const bv = this.basketVisuals[targetBasketIdx];
    if (res.poppedCapsule && bv) {
      this.spawnMergeParticles(bv.container.x, bv.container.y, 8);
      this.spawnFloatingText(
        this.boardContainer,
        bv.container.x,
        bv.container.y - 52,
        'SURPRISE!',
        '#ff4f8b',
        '18px'
      );
    }

    const placedSprite = bv?.plushSprites[bv.plushSprites.length - 1];
    if (placedSprite && !saveManager.getData().settings.reducedMotion) {
      const s = placedSprite.scaleX;
      this.tweens.add({
        targets: placedSprite,
        scaleX: s * 1.2,
        scaleY: s * 0.8,
        duration: 110,
        yoyo: true,
        ease: 'Quad.easeOut'
      });
    }

    if (res.pendingMergeBasketIdx !== null) {
      this.triggerMergeAnimation(res.pendingMergeBasketIdx);
    } else {
      if (this.baskets[targetBasketIdx].slots.length === 3) {
        this.wobbleBasket(targetBasketIdx);
      }
      this.checkPostTurnConditions();
    }

    this.syncWindowState('playing');
  }

  private triggerMergeAnimation(basketIdx: number): void {
    const basket = this.baskets[basketIdx];
    const bv = this.basketVisuals[basketIdx];
    if (!basket || !bv || !canBasketMerge(basket)) return;

    this.isMerging = true;
    const sprites = [...bv.plushSprites];
    const reduced = saveManager.getData().settings.reducedMotion;

    const completeMerge = () => {
      const mergeRes = resolveMerge(this.puzzle, basketIdx, this.getAbilityContext());
      if (!mergeRes) {
        this.isMerging = false;
        return;
      }

      const { family, nextStage } = mergeRes;
      const famDef = PLUSHIE_FAMILIES[family];

      // Cuddle Combo tracking (+Golden Basket combo boost!)
      const comboState = {
        count: this.mergeCombo,
        maxCombo: this.maxComboThisLevel,
        lastMergeTime: this.lastMergeTime
      };
      const comboOutcome = recordComboMerge(comboState, this.time.now);
      if (mergeRes.goldenComboBoost > 0) {
        comboState.count += mergeRes.goldenComboBoost;
        comboState.maxCombo = Math.max(comboState.maxCombo, comboState.count);
      }
      this.mergeCombo = comboState.count;
      this.maxComboThisLevel = comboState.maxCombo;
      this.lastMergeTime = comboState.lastMergeTime;
      this.refreshComboPill();

      // Achievement & Slumber Party tracking for merges & combos
      achievementTracker.increment('totalMerges', 1);
      awardStarlightPillows(1, getTodayDateKey());
      if (nextStage === 3) achievementTracker.increment('bigEvolutions', 1);
      if (nextStage === 4) achievementTracker.increment('giantEvolutions', 1);
      achievementTracker.setMax('maxCombo', this.mergeCombo);
      if (comboOutcome.cuddleActive) achievementTracker.increment('cuddleCombos', 1);

      if (mergeRes.goldenBonusTokens > 0) {
        saveManager.getData().tokens += mergeRes.goldenBonusTokens;
        saveManager.save();
        achievementTracker.increment('goldenMerges', 1);
        this.spawnFloatingText(
          this.boardContainer,
          bv.container.x,
          bv.container.y - 110,
          `✨ GOLDEN! +${mergeRes.goldenBonusTokens}★`,
          '#e09b00',
          '18px'
        );
      }

      if (mergeRes.thawedBaskets.length > 0) {
        achievementTracker.increment('icyThaws', mergeRes.thawedBaskets.length);
        audioManager.playSfx('booster');
        this.showToast(`❄️ Thawed ${mergeRes.thawedBaskets.length} Icy Basket!`);
      }
      if (mergeRes.conveyorShifts.length > 0) {
        for (const shift of mergeRes.conveyorShifts) {
          this.wobbleBasket(shift.toIdx);
        }
        this.showToast('➡️ Conveyor glided a plushie!');
      }

      const burstCount = reduced ? 6 : 14 + Math.min(this.mergeCombo, 4) * 3 + (nextStage >= 3 ? 6 : 0);
      this.spawnMergeParticles(bv.container.x, bv.container.y, burstCount);

      audioManager.playSfx('merge');
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([18, 25, 22]);
      }

      if (!reduced) {
        this.tweens.add({
          targets: bv.container,
          scaleX: 1.14,
          scaleY: 0.88,
          duration: 120,
          yoyo: true,
          ease: 'Back.easeOut',
          onComplete: () => bv.container.setScale(1)
        });
        if (nextStage >= 3) {
          this.cameras.main.shake(140, 0.004);
        }
      }

      const title = getPlushieTitle(family, nextStage);
      this.spawnFloatingText(
        this.boardContainer,
        bv.container.x,
        bv.container.y - 46,
        `+1 ${title}!`,
        famDef.accentColor,
        nextStage >= 3 ? '21px' : '18px'
      );

      // Cuddle Combo Celebration at 3+ consecutive merges!
      if (comboOutcome.cuddleActive) {
        saveManager.getData().tokens += comboOutcome.bonusTokens;
        saveManager.save();
        this.spawnCuddleHearts(bv.container.x, bv.container.y);
        this.spawnFloatingText(
          this.boardContainer,
          bv.container.x,
          bv.container.y - 78,
          `♥ CUDDLE COMBO x${comboOutcome.combo}! +${comboOutcome.bonusTokens}★`,
          '#ff4785',
          '19px'
        );
      } else if (comboOutcome.bonusTokens > 0) {
        saveManager.getData().tokens += comboOutcome.bonusTokens;
        saveManager.save();
        this.spawnFloatingText(
          this.boardContainer,
          bv.container.x,
          bv.container.y - 74,
          `♥ Combo x${comboOutcome.combo}! +${comboOutcome.bonusTokens}★`,
          '#ffb800',
          '17px'
        );
      }

      // Record collection discovery
      const isNew = saveManager.discover(plushieKey(family, nextStage));
      if (isNew) {
        this.newDiscoveriesThisLevel.push(title);
        audioManager.playSfx('unlock');
        this.showToast(`★ New Discovery: ${title}!`);
      }
      if (mergeRes.revealedItem) {
        saveManager.discover(plushieKey(mergeRes.revealedItem.family, mergeRes.revealedItem.stage));
      }

      for (const bIdx of mergeRes.bouncedBaskets) {
        this.wobbleBasket(bIdx);
      }
      if (mergeRes.unlockedAny) {
        audioManager.playSfx('booster');
        this.showToast('🎀 Ribbon Basket Untied!');
      } else if (mergeRes.wokeAny) {
        audioManager.playSfx('booster');
        this.showToast('☀️ Sleepy Basket Woke Up!');
      }

      this.refreshAllBasketVisuals();
      this.updateHudCounters();

      const newSprite = bv.plushSprites[0];
      if (newSprite && !reduced) {
        const targetScale = newSprite.scaleX;
        newSprite.setScale(0.02);
        this.tweens.add({
          targets: newSprite,
          scaleX: targetScale * 1.26,
          scaleY: targetScale * 0.82,
          duration: 180,
          ease: 'Back.easeOut',
          onComplete: () => {
            if (!newSprite.scene) return;
            this.tweens.add({
              targets: newSprite,
              scaleX: targetScale,
              scaleY: targetScale,
              duration: 180,
              ease: 'Elastic.easeOut'
            });
          }
        });
      }

      // Check Level-Gated Ability Unlock / Upgrade Showcase!
      let triggeredShowcase = false;
      const milestone = mergeRes.milestoneTriggered;
      if (milestone && !this.milestoneShownThisLevel) {
        const newlyUnlocked = saveManager.unlockAbility(milestone.abilityId, milestone.isUpgrade);
        this.milestoneShownThisLevel = true;
        if (newlyUnlocked || !this.levelEnded) {
          triggeredShowcase = true;
        }
      }

      // Show +1 ability charge feedback if granted by engine
      if (mergeRes.grantedAbility) {
        const famAb = ABILITIES[mergeRes.grantedAbility];
        this.refreshAbilityBar();
        const abLabel = famAb.id.charAt(0).toUpperCase() + famAb.id.slice(1);
        this.spawnFloatingText(
          this.boardContainer,
          bv.container.x,
          bv.container.y - 102,
          `+1 ${famAb.icon} ${abLabel}!`,
          famAb.color,
          '16px'
        );
        const av = this.abilityVisuals.find((v) => v.id === famAb.id);
        if (av && !reduced) {
          this.tweens.add({
            targets: av.container,
            scale: 1.18,
            duration: 140,
            yoyo: true,
            ease: 'Back.easeOut'
          });
        }
      } else {
        this.refreshAbilityBar();
      }

      if (triggeredShowcase && milestone) {
        this.showAbilityUnlockShowcase(milestone.abilityId, milestone.isUpgrade, () => {
          this.isMerging = false;
          this.checkPostTurnConditions();
          this.syncWindowState(this.levelEnded ? 'levelcomplete' : 'playing');
        });
      } else {
        this.isMerging = false;
        this.checkPostTurnConditions();
        this.syncWindowState(this.levelEnded ? 'levelcomplete' : 'playing');
      }
    };

    if (reduced) {
      completeMerge();
      return;
    }

    sprites.forEach((sp) => {
      const s = sp.scaleX;
      this.tweens.add({
        targets: sp,
        angle: { from: -10, to: 10 },
        scaleX: s * 1.25,
        scaleY: s * 0.72,
        duration: 90,
        yoyo: true,
        repeat: 1,
        ease: 'Sine.easeInOut'
      });
    });

    this.time.delayedCall(200, () => {
      let finished = 0;
      sprites.forEach((sp) => {
        this.tweens.add({
          targets: sp,
          x: 0,
          y: 8,
          scaleX: sp.scaleX * 0.55,
          scaleY: sp.scaleY * 0.55,
          alpha: 0.25,
          duration: 145,
          ease: 'Back.easeIn',
          onComplete: () => {
            finished++;
            if (finished === sprites.length) {
              completeMerge();
            }
          }
        });
      });
    });
  }

  // ==================== ABILITY UNLOCK SHOWCASE (1.8s) ====================
  private showAbilityUnlockShowcase(
    abilityId: AbilityId,
    isUpgrade: boolean,
    onDone: () => void
  ): void {
    if (this.showcaseContainer) {
      this.showcaseContainer.destroy();
    }

    const ab = ABILITIES[abilityId];
    const fam = PLUSHIE_FAMILIES[ab.family];
    const w = this.scale.width;
    const h = this.scale.height;

    audioManager.playSfx('win');

    this.showcaseContainer = this.add.container(w / 2, h / 2).setDepth(90);
    const dimmer = this.add.rectangle(0, 0, Math.max(w, 2000), Math.max(h, 2000), 0x361848, 0.58);
    this.showcaseContainer.add(dimmer);

    const card = this.add.container(0, 0);
    const cardScale = Math.min((w - 32) / 350, (h - 64) / 310, 1.15);
    card.setScale(cardScale * 0.7);

    const panel = this.add.graphics();
    panel.fillStyle(0xffffff, 1);
    panel.fillRoundedRect(-162, -138, 324, 276, 28);
    panel.lineStyle(6, ab.hex, 1);
    panel.strokeRoundedRect(-162, -138, 324, 276, 28);
    panel.lineStyle(3, 0xffd23f, 1);
    panel.strokeRoundedRect(-153, -129, 306, 258, 22);
    card.add(panel);

    const header = this.add
      .text(0, -104, isUpgrade ? '★ ABILITY UPGRADED! ★' : '★ NEW ABILITY UNLOCKED! ★', {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '20px',
        color: '#ff4785',
        stroke: '#ffffff',
        strokeThickness: 4
      })
      .setOrigin(0.5);

    const charSprite = this.add
      .sprite(0, -24, fam.textureKey, isUpgrade ? 2 : 1)
      .setScale(0.24);

    const powerTitle = this.add
      .text(0, 52, `${ab.icon} ${(isUpgrade ? ab.upgradeName : ab.baseName).toUpperCase()}!`, {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '24px',
        color: ab.color,
        stroke: '#4a2545',
        strokeThickness: 4
      })
      .setOrigin(0.5);

    const desc = this.add
      .text(0, 96, isUpgrade ? ab.upgradeDesc : ab.baseDesc, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '14px',
        color: '#5a2e6b',
        align: 'center',
        wordWrap: { width: 280 }
      })
      .setOrigin(0.5);

    card.add([header, charSprite, powerTitle, desc]);
    this.showcaseContainer.add(card);

    this.tweens.add({
      targets: card,
      scale: cardScale,
      duration: 240,
      ease: 'Back.easeOut'
    });

    if (!saveManager.getData().settings.reducedMotion) {
      this.tweens.add({
        targets: charSprite,
        y: -36,
        scaleX: 0.27,
        scaleY: 0.22,
        duration: 260,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeInOut'
      });
    }

    this.time.delayedCall(1850, () => {
      if (this.showcaseContainer) {
        this.showcaseContainer.destroy();
        this.showcaseContainer = null;
      }
      onDone();
    });
  }

  private spawnCuddleHearts(localX: number, localY: number): void {
    const count = saveManager.getData().settings.reducedMotion ? 4 : 10;
    for (let i = 0; i < count; i++) {
      const h = this.add
        .image(
          localX + Phaser.Math.Between(-36, 36),
          localY + Phaser.Math.Between(-10, 14),
          'cuddle_heart'
        )
        .setScale(Phaser.Math.FloatBetween(0.28, 0.48))
        .setDepth(42);
      this.boardContainer.add(h);
      this.tweens.add({
        targets: h,
        y: h.y - Phaser.Math.Between(55, 105),
        x: h.x + Phaser.Math.Between(-24, 24),
        alpha: 0,
        scale: 0.12,
        duration: Phaser.Math.Between(650, 950),
        ease: 'Sine.easeOut',
        onComplete: () => h.destroy()
      });
    }
  }

  private spawnFloatingText(
    parent: Phaser.GameObjects.Container,
    localX: number,
    localY: number,
    message: string,
    color: string,
    fontSize: string
  ): void {
    const txt = this.add
      .text(localX, localY, message, {
        fontFamily: 'LilitaOne, cursive',
        fontSize,
        color,
        stroke: '#ffffff',
        strokeThickness: 6
      })
      .setOrigin(0.5)
      .setDepth(45);
    parent.add(txt);

    const reduced = saveManager.getData().settings.reducedMotion;
    if (reduced) {
      this.time.delayedCall(850, () => txt.destroy());
      return;
    }

    txt.setScale(0.4);
    this.tweens.add({
      targets: txt,
      y: localY - 18,
      scale: 1.06,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: txt,
          y: localY - 34,
          alpha: 0,
          duration: 540,
          delay: 260,
          ease: 'Quad.easeOut',
          onComplete: () => txt.destroy()
        });
      }
    });
  }

  private spawnMergeParticles(localX: number, localY: number, count = 14): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.22, 0.22);
      const dist = Phaser.Math.Between(38, 86);
      const isPoof = i % 3 === 0;
      const tint = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const p = this.add
        .image(localX, localY + 4, isPoof ? 'cotton_poof' : 'sparkle_star')
        .setScale(isPoof ? 0.58 : 0.48)
        .setTint(tint)
        .setDepth(35);
      this.boardContainer.add(p);

      this.tweens.add({
        targets: p,
        x: localX + Math.cos(angle) * dist,
        y: localY + Math.sin(angle) * dist - 14,
        scale: isPoof ? 1.05 : 0.1,
        alpha: 0,
        angle: isPoof ? 0 : 150,
        duration: Phaser.Math.Between(380, 580),
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy()
      });
    }
  }

  private wobbleBasket(basketIdx: number): void {
    const bv = this.basketVisuals[basketIdx];
    if (!bv || saveManager.getData().settings.reducedMotion) return;
    this.tweens.add({
      targets: bv.container,
      scaleX: 1.09,
      scaleY: 0.92,
      angle: { from: -4, to: 4 },
      duration: 90,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        bv.container.setScale(1).setAngle(0);
      }
    });
  }

  // ==================== WIN / FAIL CHECKS ====================
  private checkPostTurnConditions(): void {
    if (this.levelEnded) return;

    if (isLevelWon(this.puzzle)) {
      // Multi-phase Boss Challenge: check if there is another phase before winning
      if (this.runMode === 'boss' && this.bossRun) {
        const trans = checkAndAdvanceBossPhase(this.bossRun, this.puzzle);
        if (trans.advanced && trans.newPhase) {
          audioManager.playSfx('unlock');
          this.levelPillText.setText(`BOSS P${this.bossRun.currentPhaseIdx + 1}`);
          this.rebuildObjectiveHud();
          this.refreshAllBasketVisuals();
          this.refreshSupplyVisuals();
          this.updateHudCounters();
          this.showToast(`${this.bossRun.boss.icon} ${trans.newPhase.title}! ${trans.hazardMessage ?? ''}`);
          this.syncWindowState('playing');
          return;
        }
      }

      this.handleLevelWin();
      return;
    }

    const lost = isLevelLost(this.puzzle);
    if (lost === 'out_of_moves') {
      this.handleLevelFail('Out of Moves!');
    } else if (lost === 'baskets_full') {
      this.handleLevelFail('All Baskets Full!');
    }
  }

  private rebuildObjectiveHud(): void {
    if (!this.objectiveContainer) return;
    this.objectiveContainer.removeAll(true);
    this.objectiveProgressTexts = [];
    this.config.objectives.forEach((obj, i) => {
      const ox = -110 + i * 110;
      const txt = this.add
        .text(ox, 0, `${obj.label ?? `Stage ${obj.stage}`} 0/${obj.target}`, {
          fontFamily: 'LilitaOne, cursive',
          fontSize: '13px',
          color: '#4a2545'
        })
        .setOrigin(0.5);
      this.objectiveContainer.add(txt);
      this.objectiveProgressTexts.push(txt);
    });
  }

  private calculateStarsEarned(): number {
    return calculateStars(this.puzzle, this.maxComboThisLevel);
  }

  private handleLevelWin(): void {
    this.levelEnded = true;
    audioManager.playSfx('win');

    const save = saveManager.getData();
    const stars = this.calculateStarsEarned();

    // Seamless Endless Wave transition!
    if (this.runMode === 'endless') {
      const movesLeft = Math.max(0, this.config.maxMoves - this.movesUsed);
      const waveScore = calculateEndlessWaveScore(
        this.endlessWave,
        movesLeft,
        this.maxComboThisLevel,
        this.mergesDone
      );
      this.endlessScore += waveScore;
      save.tokens += this.config.rewardTokens;
      saveManager.save();
      const rec = recordEndlessWaveCleared(this.endlessWave, this.endlessScore);
      statsStore.recordGameResult({
        mode: 'endless',
        won: true,
        movesUsed: this.movesUsed,
        maxMoves: this.config.maxMoves,
        stars,
        mergesDone: this.mergesDone,
        maxCombo: this.maxComboThisLevel,
        score: this.endlessScore,
        label: `Endless Wave ${this.endlessWave}`
      });
      achievementTracker.setMax('endlessBestWave', rec.progress.bestWave);
      achievementTracker.increment('endlessWavesCleared', 1);
      this.updateHudCounters();
      this.syncWindowState('levelcomplete');
      this.showToast(`🌊 Wave ${this.endlessWave} Clear! +${waveScore} pts • Next Wave!`);
      this.time.delayedCall(1200, () => {
        if (!this.scene.isActive()) return;
        this.scene.start('GameScene', {
          mode: 'endless',
          endlessWave: this.endlessWave + 1,
          endlessScore: this.endlessScore,
          endlessSeed: this.endlessSeed
        });
      });
      return;
    }

    if (this.runMode === 'daily') {
      const dateKey = this.dailyDateKey ?? getTodayDateKey();
      const rec = recordDailyCompletion(dateKey, this.movesUsed);
      if (rec.tokensAwarded > 0) {
        save.tokens += rec.tokensAwarded;
        saveManager.save();
      }
      statsStore.recordGameResult({
        mode: 'daily',
        won: true,
        movesUsed: this.movesUsed,
        maxMoves: this.config.maxMoves,
        stars,
        mergesDone: this.mergesDone,
        maxCombo: this.maxComboThisLevel,
        label: `Daily ${dateKey}`
      });
      achievementTracker.setMax('dailyCompleted', rec.progress.completedDates.length);
      achievementTracker.setMax('bestDailyStreak', rec.progress.bestStreak);
      this.updateHudCounters();
      this.syncWindowState('levelcomplete');
      const heading = rec.firstTimeToday
        ? `Daily Clear! 🔥 Streak ${rec.progress.currentStreak}`
        : 'Daily Challenge Clear!';
      this.showEndOverlay(true, heading, stars);
      return;
    }

    if (this.runMode === 'boss' && this.bossRun) {
      save.tokens += this.bossRun.boss.rewardTokens;
      if (this.bossRun.boss.rewardDecorId) {
        saveManager.unlockDecor(this.bossRun.boss.rewardDecorId, true);
      }
      saveManager.save();
      const rec = recordBossVictory(this.bossRun.boss.id, stars);
      statsStore.recordGameResult({
        mode: 'boss',
        won: true,
        movesUsed: this.movesUsed,
        maxMoves: this.config.maxMoves,
        stars,
        mergesDone: this.mergesDone,
        maxCombo: this.maxComboThisLevel,
        label: this.bossRun.boss.name
      });
      achievementTracker.setMax('bossesDefeated', rec.progress.defeatedIds.length);
      achievementTracker.syncFromSave();
      this.updateHudCounters();
      this.syncWindowState('levelcomplete');
      this.showEndOverlay(true, `${this.bossRun.boss.icon} ${this.bossRun.boss.name} Defeated!`, stars);
      return;
    }

    if (this.runMode === 'custom') {
      save.tokens += 25;
      saveManager.save();
      statsStore.recordGameResult({
        mode: 'custom',
        won: true,
        movesUsed: this.movesUsed,
        maxMoves: this.config.maxMoves,
        stars,
        mergesDone: this.mergesDone,
        maxCombo: this.maxComboThisLevel,
        label: this.config.title || 'Custom Level'
      });
      this.updateHudCounters();
      this.syncWindowState('levelcomplete');
      this.showEndOverlay(true, 'Custom Level Verified!', stars);
      return;
    }

    save.tokens += this.config.rewardTokens;
    saveManager.recordLevelStars(this.levelNum, stars);
    statsStore.recordGameResult({
      mode: 'campaign',
      won: true,
      level: this.levelNum,
      chapter: this.config.chapter,
      movesUsed: this.movesUsed,
      maxMoves: this.config.maxMoves,
      stars,
      mergesDone: this.mergesDone,
      maxCombo: this.maxComboThisLevel,
      label: `Lv.${this.levelNum} ${this.config.title}`
    });

    if (this.levelNum >= save.highestUnlockedLevel && this.levelNum < MAX_LEVEL) {
      save.highestUnlockedLevel = this.levelNum + 1;
    }

    // Ensure milestone ability is unlocked on level completion even if evolved differently
    let needsMilestoneShowcase = false;
    if (this.config.abilityMilestone) {
      saveManager.unlockAbility(
        this.config.abilityMilestone.abilityId,
        this.config.abilityMilestone.isUpgrade
      );
      if (!this.milestoneShownThisLevel) {
        this.milestoneShownThisLevel = true;
        needsMilestoneShowcase = true;
      }
    }

    // Special Cozy Room decoration rewards (Level 35 & Level 50)
    if (this.config.rewardDecorId) {
      saveManager.unlockDecor(this.config.rewardDecorId, true);
    }
    if (this.config.isFinale) {
      save.grandTrophyUnlocked = true;
      saveManager.unlockDecor('grand_trophy', true);
      saveManager.unlockDecor('party_arch', true);
    }

    saveManager.save();
    achievementTracker.syncFromSave();
    this.updateHudCounters();
    this.syncWindowState('levelcomplete');

    const openWinOverlay = () => {
      this.showEndOverlay(true, this.config.isFinale ? `${this.config.title}!` : 'Level Complete!', stars);
    };

    if (needsMilestoneShowcase && this.config.abilityMilestone) {
      this.showAbilityUnlockShowcase(
        this.config.abilityMilestone.abilityId,
        this.config.abilityMilestone.isUpgrade,
        openWinOverlay
      );
    } else {
      openWinOverlay();
    }
  }

  private handleLevelFail(reason: string): void {
    this.levelEnded = true;
    audioManager.playSfx('fail');
    statsStore.recordGameResult({
      mode: this.runMode,
      won: false,
      level: this.runMode === 'campaign' ? this.levelNum : undefined,
      chapter: this.runMode === 'campaign' ? this.config.chapter : undefined,
      movesUsed: this.movesUsed,
      maxMoves: this.config.maxMoves,
      stars: 0,
      mergesDone: this.mergesDone,
      maxCombo: this.maxComboThisLevel,
      score: this.runMode === 'endless' ? this.endlessScore : undefined,
      label:
        this.runMode === 'campaign'
          ? `Lv.${this.levelNum} ${this.config.title}`
          : this.runMode === 'endless'
          ? `Endless Wave ${this.endlessWave}`
          : this.config.title || this.runMode
    });
    this.syncWindowState('gameover');
    this.showEndOverlay(false, reason, 0);
  }

  private showEndOverlay(isWin: boolean, heading: string, starsEarned: number): void {
    if (this.overlayContainer) {
      this.overlayContainer.destroy();
    }

    const w = this.scale.width;
    const h = this.scale.height;
    this.overlayContainer = this.add.container(w / 2, h / 2).setDepth(80);

    const dimmer = this.add
      .rectangle(0, 0, Math.max(w, 2000), Math.max(h, 2000), 0x361848, 0.56)
      .setInteractive();
    this.overlayContainer.add(dimmer);

    const isFinaleWin = isWin && !!this.config.isFinale;
    const panelH = isFinaleWin ? 430 : 380;
    const card = this.add.container(0, 0);
    const cardScale = Math.min((w - 28) / 364, (h - 48) / (panelH + 36), 1.15);
    card.setScale(cardScale);

    const panel = this.add.graphics();
    panel.fillStyle(0xffffff, 1);
    panel.fillRoundedRect(-170, -panelH / 2, 340, panelH, 30);
    panel.lineStyle(6, isWin ? 0xff5c93 : 0xff7b54, 1);
    panel.strokeRoundedRect(-170, -panelH / 2, 340, panelH, 30);
    panel.lineStyle(3, 0xffd23f, 1);
    panel.strokeRoundedRect(-161, -panelH / 2 + 9, 322, panelH - 18, 24);
    card.add(panel);

    const title = this.add
      .text(0, -panelH / 2 + 40, heading, {
        fontFamily: 'LilitaOne, cursive',
        fontSize: isFinaleWin ? '24px' : '28px',
        color: isWin ? '#ff4785' : '#d94e2a',
        stroke: '#4a2545',
        strokeThickness: 4
      })
      .setOrigin(0.5);
    card.add(title);

    // 3-Star Rating Row on Win
    if (isWin) {
      const starStr = '★'.repeat(starsEarned) + '☆'.repeat(3 - starsEarned);
      const starsTxt = this.add
        .text(0, -panelH / 2 + 80, starStr, {
          fontFamily: 'LilitaOne, cursive',
          fontSize: '34px',
          color: '#ffb800',
          stroke: '#7a4400',
          strokeThickness: 4
        })
        .setOrigin(0.5);
      card.add(starsTxt);
    }

    // Showcase all 5 Giant Plushies on Level 50 Finale, otherwise primary objective mascot
    if (isFinaleWin) {
      const galleryBg = this.add.graphics();
      galleryBg.fillStyle(0xfff4d6, 0.95);
      galleryBg.fillRoundedRect(-152, -92, 304, 88, 18);
      galleryBg.lineStyle(2.5, 0xffd23f, 1);
      galleryBg.strokeRoundedRect(-152, -92, 304, 88, 18);
      const galleryLbl = this.add
        .text(0, -80, '★ GIANT PLUSHIE GALLERY ★', {
          fontFamily: 'LilitaOne, cursive',
          fontSize: '11px',
          color: '#8a5000'
        })
        .setOrigin(0.5);
      card.add([galleryBg, galleryLbl]);

      const reduced = saveManager.getData().settings.reducedMotion;
      FAMILY_ORDER.forEach((fId, i) => {
        const fam = PLUSHIE_FAMILIES[fId];
        const gx = -112 + i * 56;
        const gSp = this.add.sprite(gx, -36, fam.textureKey, 3).setScale(0.145);
        card.add(gSp);
        if (!reduced) {
          this.tweens.add({
            targets: gSp,
            y: -44,
            duration: 650 + i * 90,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            delay: i * 110
          });
        }
      });
    } else {
      const mainObj = this.config.objectives[0];
      const mascotFamId: PlushieFamilyId =
        mainObj.family !== 'any'
          ? mainObj.family
          : this.objectiveFamiliesUsed[0]?.[0] ?? this.config.families[0] ?? 'teddy';
      const fam = PLUSHIE_FAMILIES[mascotFamId];
      const mascot = this.add
        .sprite(0, -34, fam.textureKey, mainObj.stage - 1)
        .setScale(0.22);
      card.add(mascot);
    }

    const save = saveManager.getData();
    let summaryLines = isWin
      ? `Earned +${this.config.rewardTokens} ★ Soft Toy Tokens!`
      : 'Try Undo, Extra Basket, or play again!';

    if (isFinaleWin) {
      summaryLines += `\n🏆 Grand Plushie Trophy & 🎉 Party Garland unlocked!`;
      summaryLines += `\n♥ Collection: ${save.discovered.length}/${TOTAL_COLLECTIBLES} Plushie Pals Discovered!`;
    } else if (isWin && this.config.rewardDecorId) {
      summaryLines += '\n🎊 Unlocked Friendship Bunting for My Cozy Room!';
    } else if (isWin && this.newDiscoveriesThisLevel.length > 0) {
      summaryLines += `\n♥ Discovered: ${this.newDiscoveriesThisLevel.slice(0, 2).join(', ')}`;
    }

    const subText = this.add
      .text(0, isFinaleWin ? 36 : 44, summaryLines, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#5a2e6b',
        align: 'center',
        wordWrap: { width: 296 }
      })
      .setOrigin(0.5);
    card.add(subText);

    if (isFinaleWin) {
      const roomBtn = this.makeOverlayPill(
        -76,
        106,
        142,
        44,
        0xa67bff,
        0x7042cc,
        'COZY ROOM',
        () => {
          audioManager.playSfx('click');
          modalController.openCozyRoom();
        }
      );
      const bookBtn = this.makeOverlayPill(
        76,
        106,
        142,
        44,
        0xffd23f,
        0xd99300,
        'COLLECTION',
        () => {
          audioManager.playSfx('click');
          modalController.openCollection();
        },
        '#5c3000'
      );
      const replayBtn = this.makeOverlayPill(
        0,
        164,
        220,
        46,
        0xff4f8b,
        0xc72661,
        'REPLAY LEVEL 1',
        () => {
          audioManager.playSfx('click');
          this.scene.start('GameScene', { level: 1 });
        }
      );
      card.add([roomBtn, bookBtn, replayBtn]);
    } else if (isWin) {
      const nextLv = this.levelNum < MAX_LEVEL ? this.levelNum + 1 : 1;
      const nextBtn = this.makeOverlayPill(
        0,
        104,
        240,
        50,
        0xff4f8b,
        0xc72661,
        this.levelNum < MAX_LEVEL ? `NEXT LEVEL ${nextLv}` : 'REPLAY LEVEL 1',
        () => {
          audioManager.playSfx('click');
          this.scene.start('GameScene', { level: nextLv });
        }
      );
      const roomBtn = this.makeOverlayPill(
        0,
        158,
        186,
        40,
        0xa67bff,
        0x7042cc,
        'MY COZY ROOM',
        () => {
          audioManager.playSfx('click');
          modalController.openCozyRoom();
        }
      );
      card.add([nextBtn, roomBtn]);
    } else {
      const retryBtn = this.makeOverlayPill(
        -74,
        126,
        134,
        50,
        0xff4f8b,
        0xc72661,
        'RETRY',
        () => {
          audioManager.playSfx('click');
          this.scene.start('GameScene', { level: this.levelNum });
        }
      );
      const undoRescueBtn = this.makeOverlayPill(
        74,
        126,
        134,
        50,
        0xbdf5dc,
        0x22b578,
        '↩ UNDO',
        () => {
          if (this.undoStack.length > 0 && saveManager.getData().boosters.undo > 0) {
            this.overlayContainer?.destroy();
            this.overlayContainer = null;
            this.levelEnded = false;
            this.useUndoBooster();
          } else {
            this.showToast('No Undo available — tap Retry!');
          }
        },
        '#125c3d'
      );
      card.add([retryBtn, undoRescueBtn]);
    }

    this.overlayContainer.add(card);
  }

  private makeOverlayPill(
    x: number,
    y: number,
    w: number,
    h: number,
    fillHex: number,
    borderHex: number,
    label: string,
    onClick: () => void,
    textColor = '#ffffff'
  ): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const sh = this.add.graphics();
    sh.fillStyle(borderHex, 1);
    sh.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, h / 2);

    const bg = this.add.graphics();
    bg.fillStyle(fillHex, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    bg.lineStyle(3, borderHex, 1);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);

    const t = this.add
      .text(0, 0, label, {
        fontFamily: 'LilitaOne, cursive',
        fontSize: h >= 46 ? '18px' : '15px',
        color: textColor
      })
      .setOrigin(0.5);

    c.add([sh, bg, t]);
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerup', () => onClick());
    return c;
  }

  // ==================== 3 BOOSTERS ====================
  private useUndoBooster(): void {
    if (this.undoStack.length === 0) {
      this.showToast('Nothing to undo yet!');
      return;
    }
    const save = saveManager.getData();
    if (save.boosters.undo <= 0) {
      if (save.tokens >= 15) {
        save.tokens -= 15;
        save.boosters.undo += 1;
      } else {
        this.showToast('Need 15 ★ Tokens for Undo!');
        return;
      }
    }

    save.boosters.undo--;
    saveManager.save();
    audioManager.playSfx('booster');
    this.clearHintHighlight();

    const snap = this.undoStack.pop()!;
    const basketCountChanged = snap.baskets.length !== this.baskets.length;
    restoreSnapshot(this.puzzle, snap);
    this.mergeCombo = snap.mergeCombo;
    this.selected = null;
    this.activeAbility = null;
    this.abilityStepSource = null;

    if (basketCountChanged) {
      this.buildBaskets();
    } else {
      this.refreshAllBasketVisuals();
    }
    this.refreshSupplyVisuals();
    this.refreshAbilityBar();
    this.refreshComboPill();
    this.updateHudCounters();
    this.syncWindowState('playing');
  }

  private useShuffleBooster(): void {
    const save = saveManager.getData();
    if (save.boosters.shuffle <= 0) {
      if (save.tokens >= 15) {
        save.tokens -= 15;
        save.boosters.shuffle += 1;
      } else {
        this.showToast('Need 15 ★ Tokens for Shuffle!');
        return;
      }
    }

    save.boosters.shuffle--;
    saveManager.save();
    audioManager.playSfx('booster');
    this.clearHintHighlight();

    const discovered = shuffleSupply(this.puzzle);
    this.recordDiscoveries(discovered);

    this.selected = null;
    this.refreshSupplyVisuals();
    this.updateHudCounters();
    this.showToast('✦ Supply Shuffled!');
  }

  private useExtraBasketBooster(): void {
    if (this.baskets.length >= 6) {
      this.showToast('Extra Basket already active!');
      return;
    }
    const save = saveManager.getData();
    if (save.boosters.extraBasket <= 0) {
      if (save.tokens >= 25) {
        save.tokens -= 25;
        save.boosters.extraBasket += 1;
      } else {
        this.showToast('Need 25 ★ Tokens for Extra Basket!');
        return;
      }
    }

    save.boosters.extraBasket--;
    saveManager.save();
    audioManager.playSfx('booster');
    this.clearHintHighlight();

    addExtraBasket(this.puzzle);
    this.buildBaskets();
    this.updateHudCounters();
    this.showToast('+ Extra Cozy Basket Added!');
    this.syncWindowState('playing');
  }

  // ==================== HUD SYNC & TOAST ====================
  public refreshTokensFromSave(): void {
    if (this.tokensText && this.tokensText.scene) {
      this.tokensText.setText(`★ ${saveManager.getData().tokens}`);
    }
  }

  private updateHudCounters(): void {
    const save = saveManager.getData();
    this.tokensText.setText(`★ ${save.tokens}`);
    this.albumText.setText(`♥ ${save.discovered.length}/${TOTAL_COLLECTIBLES}`);
    this.undoCountText.setText(save.boosters.undo > 0 ? `x${save.boosters.undo}` : '15★');
    this.shuffleCountText.setText(save.boosters.shuffle > 0 ? `x${save.boosters.shuffle}` : '15★');
    this.extraCountText.setText(save.boosters.extraBasket > 0 ? `x${save.boosters.extraBasket}` : '25★');

    const stageShort = (st: PlushieStage) =>
      st === 1 ? 'Mini' : st === 2 ? 'Med' : st === 3 ? 'Big' : 'Giant';

    this.config.objectives.forEach((obj, i) => {
      const txt = this.objectiveProgressTexts[i];
      if (!txt) return;
      const val = this.objectiveProgress[i];
      const done = val >= obj.target;
      if (obj.family === 'any') {
        const shortLbl = obj.label ?? `${obj.distinctFamilies ? 'Diff ' : ''}${stageShort(obj.stage)}`;
        txt.setText(done ? `${shortLbl} ✓` : `${shortLbl} ${val}/${obj.target}`);
      } else if (this.config.objectives.length === 1) {
        txt.setText(
          done
            ? `${getPlushieTitle(obj.family, obj.stage)}  ✓`
            : `${getPlushieTitle(obj.family, obj.stage)}  ${val}/${obj.target}`
        );
      } else {
        txt.setText(done ? '✓' : `${val}/${obj.target}`);
      }
      txt.setColor(done ? '#189e64' : '#4a2545');
    });

    if (this.movesPillText && this.config.maxMoves !== undefined) {
      const left = Math.max(0, this.config.maxMoves - this.movesUsed);
      this.movesPillText.setText(`${left}`);
      this.movesPillText.setColor(left <= 3 ? '#e6193c' : '#b83c18');
    }
  }

  private showToast(message: string): void {
    this.toastContainer.removeAll(true);
    const bg = this.add.graphics();
    const text = this.add
      .text(0, 0, message, {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '15px',
        color: '#4a2545'
      })
      .setOrigin(0.5);

    if (text.width > 334) {
      text.setScale(334 / text.width);
    }
    const pw = Math.min(358, text.displayWidth + 28);
    bg.fillStyle(0xfff5cc, 0.98);
    bg.fillRoundedRect(-pw / 2, -18, pw, 36, 18);
    bg.lineStyle(3, 0xff5c93, 1);
    bg.strokeRoundedRect(-pw / 2, -18, pw, 36, 18);

    this.toastContainer.add([bg, text]);
    this.toastContainer.setAlpha(1);

    this.tweens.killTweensOf(this.toastContainer);
    this.tweens.add({
      targets: this.toastContainer,
      alpha: 0,
      delay: 1800,
      duration: 350,
      ease: 'Quad.easeOut'
    });
  }

  // ==================== RESPONSIVE PORTRAIT LAYOUT ====================
  private layout(width: number, height: number): void {
    if (!this.bg) return;

    const bgScale = Math.max(width / this.bg.width, height / this.bg.height);
    this.bg.setPosition(width / 2, height / 2).setScale(bgScale);

    const designW = 396;
    const designH = 740;
    const scale = Math.min((width - 16) / designW, (height - 16) / designH, 1.32);
    this.boardScale = Math.max(0.48, scale);

    const cx = width / 2;

    const topMargin = Math.max(8, (height - designH * this.boardScale) * 0.2);
    this.topHudContainer.setPosition(cx, topMargin + 8 * this.boardScale);
    this.topHudContainer.setScale(this.boardScale);

    const bottomY = height - Math.max(10, (height - designH * this.boardScale) * 0.2) - 82 * this.boardScale;
    this.bottomTrayContainer.setPosition(cx, bottomY);
    this.bottomTrayContainer.setScale(this.boardScale);

    const topHudBottom = this.topHudContainer.y + 138 * this.boardScale;
    const bottomTrayTop = this.bottomTrayContainer.y - 120 * this.boardScale;
    const midY = (topHudBottom + bottomTrayTop) / 2;
    this.boardContainer.setPosition(cx, midY);
    this.boardContainer.setScale(this.boardScale);

    this.toastContainer.setPosition(cx, topHudBottom + 16 * this.boardScale);
    this.toastContainer.setScale(this.boardScale);

    if (this.overlayContainer) {
      this.overlayContainer.setPosition(cx, height / 2);
    }
    if (this.showcaseContainer) {
      this.showcaseContainer.setPosition(cx, height / 2);
    }
  }

  private syncWindowState(screen: 'title' | 'playing' | 'gameover' | 'levelcomplete'): void {
    if (!window.game) return;
    const save = saveManager.getData();
    window.game.state.screen = screen;
    window.game.state.mode = this.runMode;
    window.game.state.level = this.levelNum;
    window.game.state.tokens = save.tokens;
    window.game.state.score =
      this.runMode === 'endless' ? this.endlessScore : this.mergesDone * 100 + save.tokens;
    window.game.state.movesUsed = this.movesUsed;
    window.game.state.maxMoves = this.config.maxMoves;
    window.game.state.lives = Math.max(0, this.config.maxMoves - this.movesUsed);
    window.game.state.movesLeft = Math.max(0, this.config.maxMoves - this.movesUsed);
    window.game.state.mergesDone = this.mergesDone;
    window.game.state.combo = this.mergeCombo;
    window.game.state.cuddleComboActive = this.mergeCombo >= 3;
    window.game.state.objectiveProgress = [...this.objectiveProgress];
    window.game.state.discoveredCount = save.discovered.length;
    window.game.state.basketCounts = this.baskets.map((b) => b.slots.length);
    window.game.state.supplyCount = this.supplySlots.filter(Boolean).length;
    window.game.state.unlockedAbilities = [...save.unlockedAbilities];
    window.game.state.abilityCharges = { ...this.abilityUsesLeft };
    window.game.state.endlessWave = this.runMode === 'endless' ? this.endlessWave : 0;
    window.game.state.bossPhase =
      this.runMode === 'boss' && this.bossRun ? this.bossRun.currentPhaseIdx + 1 : 0;
    window.game.state.dailyDateKey = this.runMode === 'daily' ? this.dailyDateKey : null;
    window.game.state.player = {
      selectedPlushie: this.selected
        ? `${this.selected.item.family}_${this.selected.item.stage}`
        : null
    };
  }
}
