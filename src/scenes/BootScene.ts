import Phaser from 'phaser';
import { FAMILY_ORDER, PLUSHIE_FAMILIES } from '../data/plushies';
import { BONUS_FAMILY_ORDER, getOrCreateBonusPlushieSheet } from '../baskets';
import { accessibilityManager } from '../settings';
import { saveManager } from '../platform';
import { audioManager } from '../audio';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.load.image('nursery_bg', 'assets/backgrounds/nursery_bg.png');
    this.load.image('cozy_room_bg', 'assets/backgrounds/cozy_room_bg.png');
    this.load.image('mystery_capsule', 'assets/sprites/mystery_capsule.png');
    this.load.spritesheet('basket_states', 'assets/sprites/basket_states_2x1.png', {
      frameWidth: 512,
      frameHeight: 512
    });

    for (const famId of FAMILY_ORDER) {
      const fam = PLUSHIE_FAMILIES[famId];
      this.load.spritesheet(fam.textureKey, fam.spritePath, {
        frameWidth: 512,
        frameHeight: 512
      });
    }
  }

  create(): void {
    accessibilityManager.applyToDocument();

    // Register programmatic stitched-fleece 4x1 spritesheets for the 5 bonus plushie families
    for (const famId of BONUS_FAMILY_ORDER) {
      const fam = PLUSHIE_FAMILIES[famId];
      if (!this.textures.exists(fam.textureKey)) {
        const sheetCanvas = getOrCreateBonusPlushieSheet(famId);
        if (sheetCanvas) {
          this.textures.addSpriteSheet(fam.textureKey, sheetCanvas as unknown as HTMLImageElement, {
            frameWidth: 512,
            frameHeight: 512
          });
        }
      }
    }

    if (!this.textures.exists('sparkle_star')) {
      const canvasTex = this.textures.createCanvas('sparkle_star', 64, 64);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.clearRect(0, 0, 64, 64);
        ctx.save();
        ctx.translate(32, 32);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.45, 'rgba(255, 236, 168, 0.92)');
        grad.addColorStop(1, 'rgba(255, 236, 168, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          const r = i % 2 === 0 ? 28 : 9;
          const px = Math.cos(angle) * r;
          const py = Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('cotton_poof')) {
      const canvasTex = this.textures.createCanvas('cotton_poof', 64, 64);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.clearRect(0, 0, 64, 64);
        const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
        grad.addColorStop(0, 'rgba(255, 252, 248, 0.95)');
        grad.addColorStop(0.65, 'rgba(255, 236, 242, 0.65)');
        grad.addColorStop(1, 'rgba(255, 236, 242, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(32, 32, 30, 0, Math.PI * 2);
        ctx.fill();
        canvasTex.refresh();
      }
    }

    // Soft pastel heart texture for Cuddle Combo particles
    if (!this.textures.exists('cuddle_heart')) {
      const canvasTex = this.textures.createCanvas('cuddle_heart', 64, 64);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.clearRect(0, 0, 64, 64);
        ctx.fillStyle = '#ff5c93';
        ctx.beginPath();
        ctx.moveTo(32, 54);
        ctx.bezierCurveTo(6, 36, 6, 14, 20, 12);
        ctx.bezierCurveTo(28, 11, 32, 19, 32, 22);
        ctx.bezierCurveTo(32, 19, 36, 11, 44, 12);
        ctx.bezierCurveTo(58, 14, 58, 36, 32, 54);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(22, 21, 5, 3, -0.4, 0, Math.PI * 2);
        ctx.fill();
        canvasTex.refresh();
      }
    }

    const fontsReady =
      typeof document !== 'undefined' && document.fonts?.load
        ? Promise.race([
            Promise.all([
              document.fonts.load('46px LilitaOne'),
              document.fonts.load('16px VarelaRound'),
              document.fonts.ready
            ]),
            new Promise((resolve) => setTimeout(resolve, 600))
          ])
        : Promise.resolve();

    Promise.all([saveManager.hydrate(), fontsReady]).then(() => {
      audioManager.init();
      this.scene.start('TitleScene');
    });
  }
}
