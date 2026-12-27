import Phaser from 'phaser';
import { FAMILY_ORDER, PLUSHIE_FAMILIES, TOTAL_COLLECTIBLES } from '../data/plushies';
import { MAX_LEVEL, saveManager } from '../platform';
import { audioManager } from '../audio';
import { modalController } from '../modals';

export class TitleScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private contentContainer!: Phaser.GameObjects.Container;
  private plushSprites: Phaser.GameObjects.Sprite[] = [];
  private basketSprite!: Phaser.GameObjects.Sprite;
  private playBtn!: Phaser.GameObjects.Container;
  private collectionBtn!: Phaser.GameObjects.Container;
  private roomBtn!: Phaser.GameObjects.Container;
  private settingsBtn!: Phaser.GameObjects.Container;
  private subtitleText!: Phaser.GameObjects.Text;
  private _starting = false;
  private onResizeBound?: (size: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'TitleScene' });
  }

  init(): void {
    this._starting = false;
    this.plushSprites = [];
  }

  create(): void {
    const save = saveManager.getData();
    if (window.game) {
      window.game.state.screen = 'title';
      window.game.state.level = save.currentLevel;
      window.game.state.tokens = save.tokens;
      window.game.state.discoveredCount = save.discovered.length;
      window.game.state.unlockedAbilities = save.unlockedAbilities;
    }

    this.bg = this.add.image(0, 0, 'nursery_bg').setOrigin(0.5);
    this.contentContainer = this.add.container(0, 0);

    // Decorative title badge with vivid toy-shop ribbon backing
    const titleRibbon = this.add.graphics();
    titleRibbon.fillStyle(0x4a2545, 0.16);
    titleRibbon.fillRoundedRect(-176, -252, 352, 114, 34);
    titleRibbon.fillStyle(0xffffff, 0.97);
    titleRibbon.fillRoundedRect(-176, -258, 352, 112, 34);
    titleRibbon.lineStyle(5.5, 0xff5c93, 1);
    titleRibbon.strokeRoundedRect(-176, -258, 352, 112, 34);
    titleRibbon.lineStyle(3, 0xffd23f, 1);
    titleRibbon.strokeRoundedRect(-167, -249, 334, 94, 28);
    this.contentContainer.add(titleRibbon);

    const titleText = this.add
      .text(0, -216, 'PLUSHIE PALS', {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '46px',
        color: '#ff4785',
        stroke: '#4a2545',
        strokeThickness: 7
      })
      .setOrigin(0.5);
    this.contentContainer.add(titleText);

    this.subtitleText = this.add
      .text(0, -170, 'Sort • Merge • Evolve • Collect', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '15px',
        color: '#6b3878'
      })
      .setOrigin(0.5);
    this.contentContainer.add(this.subtitleText);

    // Level Progress & Stars mini pill (tap to open Level Map)
    const totalStars = Object.values(save.levelStars).reduce((a, b) => a + b, 0);
    const progPillWrap = this.add.container(0, -124);
    const progPill = this.add.graphics();
    progPill.fillStyle(0xfff5cc, 0.96);
    progPill.fillRoundedRect(-130, -14, 260, 28, 14);
    progPill.lineStyle(2.5, 0xffb800, 1);
    progPill.strokeRoundedRect(-130, -14, 260, 28, 14);
    const progTxt = this.add
      .text(0, 0, `Level ${save.currentLevel}/${MAX_LEVEL}  •  ★ ${totalStars}  •  ♥ ${save.discovered.length}/${TOTAL_COLLECTIBLES}`, {
        fontFamily: 'LilitaOne, cursive',
        fontSize: '13px',
        color: '#6b3c00'
      })
      .setOrigin(0.5);
    progPillWrap.add([progPill, progTxt]);
    progPillWrap.setSize(260, 32);
    progPillWrap.setInteractive({ useHandCursor: true });
    progPillWrap.on('pointerup', () => {
      if (!modalController.isOpen()) {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        modalController.openLevelMap();
      }
    });
    this.contentContainer.add(progPillWrap);

    // Floating twinkling sparkles around showcase
    const sparkleColors = [0xffd23f, 0xff5c93, 0x2ec98b, 0xffffff];
    const sparkleCoords = [
      { x: -158, y: -96 },
      { x: 162, y: -88 },
      { x: -164, y: 22 },
      { x: 164, y: 28 }
    ];
    sparkleCoords.forEach((pt, idx) => {
      const st = this.add
        .image(pt.x, pt.y, 'sparkle_star')
        .setScale(0.45)
        .setTint(sparkleColors[idx % sparkleColors.length]);
      this.contentContainer.add(st);
      if (!save.settings.reducedMotion) {
        this.tweens.add({
          targets: st,
          scale: 0.68,
          alpha: 0.55,
          angle: 45,
          duration: 1200 + idx * 180,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut'
        });
      }
    });

    // Centerpiece quilted basket + all 5 adorable plushie families!
    this.basketSprite = this.add.sprite(0, 22, 'basket_states', 0).setScale(0.45);
    this.contentContainer.add(this.basketSprite);

    const showcaseSpecs = [
      { fam: FAMILY_ORDER[0], stage: 2, x: -94, y: -38, scale: 0.24 }, // Teddy
      { fam: FAMILY_ORDER[2], stage: 1, x: 0, y: -54, scale: 0.26 },   // Bunny
      { fam: FAMILY_ORDER[3], stage: 1, x: 94, y: -38, scale: 0.24 },  // Ducky
      { fam: FAMILY_ORDER[1], stage: 0, x: -122, y: 44, scale: 0.21 }, // Froggy
      { fam: FAMILY_ORDER[4], stage: 0, x: 122, y: 44, scale: 0.21 }   // Kitty
    ];

    showcaseSpecs.forEach((spec, idx) => {
      const fam = PLUSHIE_FAMILIES[spec.fam];
      const sp = this.add
        .sprite(spec.x, spec.y, fam.textureKey, spec.stage)
        .setScale(spec.scale);
      this.contentContainer.add(sp);
      this.plushSprites.push(sp);

      if (!save.settings.reducedMotion) {
        this.tweens.add({
          targets: sp,
          y: spec.y - 8,
          scaleX: spec.scale * 1.04,
          scaleY: spec.scale * 0.96,
          duration: 1100 + idx * 140,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
          delay: idx * 160
        });
      }
    });

    this.contentContainer.bringToTop(this.basketSprite);
    if (this.plushSprites[3]) this.contentContainer.bringToTop(this.plushSprites[3]);
    if (this.plushSprites[4]) this.contentContainer.bringToTop(this.plushSprites[4]);

    // Primary PLAY CTA Button
    this.playBtn = this.createPillButton(
      0,
      138,
      260,
      62,
      0xff4f8b,
      0xc72661,
      `PLAY LEVEL ${save.currentLevel}`,
      '26px',
      () => this.startGame()
    );
    this.contentContainer.add(this.playBtn);

    // Secondary row: Collection Book + My Cozy Room
    this.collectionBtn = this.createPillButton(
      -84,
      212,
      158,
      46,
      0xffd23f,
      0xd99300,
      `BOOK ${save.discovered.length}/${TOTAL_COLLECTIBLES}`,
      '15px',
      () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        modalController.openCollection();
      },
      '#5c3000'
    );
    this.contentContainer.add(this.collectionBtn);

    this.roomBtn = this.createPillButton(
      84,
      212,
      158,
      46,
      0xa67bff,
      0x7042cc,
      'COZY ROOM',
      '15px',
      () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        modalController.openCozyRoom();
      },
      '#ffffff'
    );
    this.contentContainer.add(this.roomBtn);

    // Level Map & Statistics row
    const mapBtn = this.createPillButton(
      -84,
      268,
      158,
      44,
      0xff85b3,
      0xc9387c,
      'LEVEL MAP',
      '14px',
      () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        modalController.openLevelMap();
      },
      '#ffffff'
    );
    this.contentContainer.add(mapBtn);

    const statsBtn = this.createPillButton(
      84,
      268,
      158,
      44,
      0x4cc3ff,
      0x1d88c9,
      'STATISTICS',
      '14px',
      () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        modalController.openStats();
      },
      '#ffffff'
    );
    this.contentContainer.add(statsBtn);

    // Settings & Modes row
    this.settingsBtn = this.createPillButton(
      -84,
      322,
      158,
      44,
      0xffa94d,
      0xd97316,
      'SETTINGS',
      '14px',
      () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        modalController.openSettings();
      },
      '#ffffff'
    );
    this.contentContainer.add(this.settingsBtn);

    const modesBtn = this.createPillButton(
      84,
      322,
      158,
      44,
      0x2ec98b,
      0x188c5e,
      'MODES & FUN',
      '14px',
      () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        modalController.openModes();
      },
      '#ffffff'
    );
    this.contentContainer.add(modesBtn);

    if (!save.settings.reducedMotion) {
      this.tweens.add({
        targets: this.playBtn,
        scale: 1.04,
        duration: 850,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }

    this.input.keyboard?.on('keydown-ENTER', () => this.startGame());
    this.input.keyboard?.on('keydown-SPACE', () => this.startGame());

    this.layout(this.scale.width, this.scale.height);
    this.onResizeBound = (size: Phaser.Structs.Size) => {
      this.layout(size.width, size.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
    });
  }

  private createPillButton(
    x: number,
    y: number,
    w: number,
    h: number,
    fillHex: number,
    borderHex: number,
    label: string,
    fontSize: string,
    onClick: () => void,
    textColor = '#fffdf9'
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const shadow = this.add.graphics();
    shadow.fillStyle(borderHex, 1);
    shadow.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, h / 2);

    const bg = this.add.graphics();
    bg.fillStyle(fillHex, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    bg.lineStyle(3.5, borderHex, 1);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    bg.fillStyle(0xffffff, 0.25);
    bg.fillRoundedRect(-w / 2 + 12, -h / 2 + 6, w - 24, h * 0.34, h / 4);

    const isLightText = textColor === '#fffdf9' || textColor === '#ffffff';
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: 'LilitaOne, cursive',
        fontSize,
        color: textColor,
        stroke: isLightText ? '#4a2545' : '#ffffff',
        strokeThickness: isLightText ? 4 : 3
      })
      .setOrigin(0.5);

    container.add([shadow, bg, txt]);
    container.setSize(w, h);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerdown', () => {
      container.setScale(0.95);
    });
    container.on('pointerout', () => {
      container.setScale(1);
    });
    container.on('pointerup', () => {
      container.setScale(1);
      if (!modalController.isOpen()) {
        onClick();
      }
    });

    return container;
  }

  private startGame(): void {
    if (this._starting || modalController.isOpen()) return;
    this._starting = true;
    audioManager.unlockAndPlayBgm();
    audioManager.playSfx('click');
    this.scene.start('GameScene', { level: saveManager.getData().currentLevel });
  }

  private layout(width: number, height: number): void {
    if (!this.bg || !this.contentContainer) return;

    const bgScale = Math.max(width / this.bg.width, height / this.bg.height);
    this.bg.setPosition(width / 2, height / 2).setScale(bgScale);

    const designW = 400;
    const designH = 650;
    const scale = Math.min((width - 28) / designW, (height - 36) / designH, 1.2);
    this.contentContainer.setPosition(width / 2, height / 2 - 20);
    this.contentContainer.setScale(Math.max(0.5, scale));
  }
}
