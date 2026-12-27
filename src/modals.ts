import Phaser from 'phaser';
import {
  ALL_STAGES,
  EXTENDED_FAMILY_ORDER,
  FAMILY_ORDER,
  PLUSHIE_FAMILIES,
  TOTAL_ALL_COLLECTIBLES,
  plushieKey
} from './data/plushies';
import {
  ABILITIES,
  isAbilityUnlockedAtLevel,
  isAbilityUpgradedAtLevel
} from './data/abilities';
import { CHAPTERS, LEVELS } from './data/levels';
import { ALL_ROOM_DECORATIONS, ROOM_PLUSHIE_SPOTS } from './data/room';
import { BONUS_FAMILY_ORDER, getOrCreateBonusPlushieSheet } from './baskets';
import {
  EXPANDED_ROOM_DECOR,
  ROOM_LAYOUT_PRESETS,
  ROOM_THEMES,
  applyRoomLayoutPreset,
  getPlushieSpotCoords,
  getRoomThemeById,
  loadRoomCustomization,
  setDecorCustomPosition,
  setPlushieSpotPosition,
  unlockOrSelectTheme
} from './room';
import { editorModal } from './editor';
import { modesModal } from './modes';
import { bossModal } from './boss';
import { careModal } from './care';
import { achievementTracker, achievementsModal } from './achievements';
import { tutorialOverlay } from './tutorial';
import { accessibilityManager, exportSaveToJson, importSaveFromJson } from './settings';
import { levelMapModal, statsModal } from './progress';
import { saveManager } from './platform';
import { audioManager } from './audio';
import { BonusPlushieFamilyId, LevelConfig, PlushieFamilyId, PlushieStage } from './types';

interface ModalCallbacks {
  game?: Phaser.Game;
  onSelectLevel?: (levelNum: number) => void;
  onPlayCustomLevel?: (config: LevelConfig, customLevelId: string) => void;
  onPlayDaily?: (dateKey: string) => void;
  onPlayEndless?: () => void;
  onPlayBoss?: (bossId: string) => void;
  onSettingsChanged?: () => void;
  onTokensChanged?: () => void;
}

class ModalController {
  private game: Phaser.Game | null = null;
  private callbacks: ModalCallbacks = {};
  private selectedFamily: PlushieFamilyId = 'teddy';
  private selectedStage: PlushieStage = 1;
  private roomTab: 'decor' | 'themes' | 'plushies' = 'decor';
  private selectedRoomSpot = 0;
  private initialized = false;
  private fallbackImages = new Map<string, HTMLImageElement>();

  init(callbacks: ModalCallbacks): void {
    this.callbacks = callbacks;
    if (callbacks.game) {
      this.game = callbacks.game;
    }

    editorModal.init({
      onPlaytest: (config, id) => {
        this.callbacks.onPlayCustomLevel?.(config, id);
      },
      onLevelSaved: () => {
        achievementTracker.increment('customLevelsSaved', 1);
      }
    });

    bossModal.init({
      onPlayBoss: (bossId) => {
        this.callbacks.onPlayBoss?.(bossId);
      }
    });

    careModal.init({
      onTokensEarned: (_tokens, result) => {
        achievementTracker.increment('careSessions', 1);
        achievementTracker.setMax('maxFriendshipLevel', result.newLevel);
        this.callbacks.onTokensChanged?.();
      }
    });

    achievementsModal.init({
      onTokensChanged: () => this.callbacks.onTokensChanged?.()
    });

    modesModal.init({
      onPlayDaily: (dateKey) => this.callbacks.onPlayDaily?.(dateKey),
      onPlayEndless: () => this.callbacks.onPlayEndless?.(),
      onOpenBosses: () => this.openBosses(),
      onOpenEditor: () => this.openEditor(),
      onOpenCare: () => this.openCare(),
      onOpenAchievements: () => this.openAchievements()
    });

    levelMapModal.init({
      onSelectLevel: (levelNum) => this.callbacks.onSelectLevel?.(levelNum),
      onOpenStats: () => this.openStats()
    });

    statsModal.init({
      onOpenLevelMap: () => this.openLevelMap()
    });

    if (this.initialized) return;
    this.initialized = true;

    const bindModalClose = (backdropId: string, closeId: string) => {
      const backdrop = document.getElementById(backdropId);
      const closeBtn = document.getElementById(closeId);
      closeBtn?.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.closeAll();
      });
      backdrop?.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          audioManager.playSfx('click');
          this.closeAll();
        }
      });
    };

    bindModalClose('collection-backdrop', 'collection-close');
    bindModalClose('room-backdrop', 'room-close');
    bindModalClose('settings-backdrop', 'settings-close');

    // Escape closes any active modal
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        audioManager.playSfx('click');
        this.closeAll();
      }
    });

    const musicSlider = document.getElementById('music-vol-slider') as HTMLInputElement | null;
    const musicVal = document.getElementById('music-vol-val');
    const sfxSlider = document.getElementById('sfx-vol-slider') as HTMLInputElement | null;
    const sfxVal = document.getElementById('sfx-vol-val');
    const reducedBtn = document.getElementById('reduced-motion-btn');
    const colorblindBtn = document.getElementById('colorblind-btn');
    const highContrastBtn = document.getElementById('high-contrast-btn');
    const uiScaleBtn = document.getElementById('ui-scale-btn');
    const keyboardNavBtn = document.getElementById('keyboard-nav-btn');

    musicSlider?.addEventListener('input', () => {
      const pct = Number(musicSlider.value);
      if (musicVal) musicVal.textContent = `${pct}%`;
      audioManager.unlockAndPlayBgm();
      audioManager.setMusicVolume(pct / 100);
    });

    sfxSlider?.addEventListener('input', () => {
      const pct = Number(sfxSlider.value);
      if (sfxVal) sfxVal.textContent = `${pct}%`;
      audioManager.unlockAndPlayBgm();
      audioManager.setSfxVolume(pct / 100);
    });

    sfxSlider?.addEventListener('change', () => {
      audioManager.playSfx('click');
    });

    reducedBtn?.addEventListener('click', () => {
      audioManager.unlockAndPlayBgm();
      audioManager.playSfx('click');
      const data = saveManager.getData();
      data.settings.reducedMotion = !data.settings.reducedMotion;
      saveManager.save();
      this.syncSettingsUI();
      this.callbacks.onSettingsChanged?.();
    });

    colorblindBtn?.addEventListener('click', () => {
      audioManager.unlockAndPlayBgm();
      audioManager.playSfx('click');
      const cur = accessibilityManager.getSettings();
      accessibilityManager.update({ colorblindBadges: !cur.colorblindBadges });
      this.syncSettingsUI();
      this.callbacks.onSettingsChanged?.();
    });

    highContrastBtn?.addEventListener('click', () => {
      audioManager.unlockAndPlayBgm();
      audioManager.playSfx('click');
      const cur = accessibilityManager.getSettings();
      accessibilityManager.update({ highContrast: !cur.highContrast });
      this.syncSettingsUI();
      this.callbacks.onSettingsChanged?.();
    });

    uiScaleBtn?.addEventListener('click', () => {
      audioManager.unlockAndPlayBgm();
      audioManager.playSfx('click');
      const cur = accessibilityManager.getSettings();
      accessibilityManager.update({ uiScale: cur.uiScale === 'large' ? 'normal' : 'large' });
      this.syncSettingsUI();
      this.callbacks.onSettingsChanged?.();
    });

    keyboardNavBtn?.addEventListener('click', () => {
      audioManager.unlockAndPlayBgm();
      audioManager.playSfx('click');
      const cur = accessibilityManager.getSettings();
      accessibilityManager.update({ keyboardNav: !cur.keyboardNav });
      this.syncSettingsUI();
      this.callbacks.onSettingsChanged?.();
    });

    // Settings Quick Mode Launchers
    document.getElementById('settings-open-level-map')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.openLevelMap();
    });
    document.getElementById('settings-open-stats')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.openStats();
    });
    document.getElementById('settings-open-modes')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.openModes();
    });
    document.getElementById('settings-open-editor')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.openEditor();
    });
    document.getElementById('settings-open-bosses')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.openBosses();
    });
    document.getElementById('settings-open-care')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.openCare();
    });
    document.getElementById('settings-open-achievements')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.openAchievements();
    });
    document.getElementById('settings-replay-tutorial')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.openTutorial();
    });

    // Save Export / Import JSON
    const jsonBox = document.getElementById('save-json-box') as HTMLTextAreaElement | null;
    const statusEl = document.getElementById('save-transfer-status');
    document.getElementById('save-export-btn')?.addEventListener('click', () => {
      audioManager.playSfx('unlock');
      const json = exportSaveToJson();
      if (jsonBox) jsonBox.value = json;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(json).catch(() => {});
      }
      if (statusEl) statusEl.textContent = '✓ Save JSON exported & copied!';
    });
    document.getElementById('save-import-btn')?.addEventListener('click', () => {
      const raw = jsonBox?.value ?? '';
      const res = importSaveFromJson(raw);
      if (!res.ok) {
        audioManager.playSfx('fail');
        if (statusEl) statusEl.textContent = `✕ ${res.error}`;
        return;
      }
      audioManager.playSfx('win');
      if (statusEl) {
        statusEl.textContent = `✓ Imported! Level ${res.level}, ★${res.tokens}, ${res.discovered} plushies.`;
      }
      this.syncSettingsUI();
      this.renderLevelSelect();
      this.callbacks.onTokensChanged?.();
      this.callbacks.onSettingsChanged?.();
    });
  }

  private getPlushieSourceImage(famId: PlushieFamilyId): CanvasImageSource | null {
    const fam = PLUSHIE_FAMILIES[famId];
    if (!fam) return null;

    if ((BONUS_FAMILY_ORDER as string[]).includes(famId)) {
      return getOrCreateBonusPlushieSheet(famId as BonusPlushieFamilyId);
    }

    if (this.game && this.game.textures.exists(fam.textureKey)) {
      const src = this.game.textures.get(fam.textureKey).getSourceImage() as CanvasImageSource | null;
      if (src) {
        if (src instanceof HTMLImageElement) {
          if (src.complete && src.naturalWidth > 0) return src;
        } else {
          return src;
        }
      }
    }

    const cached = this.fallbackImages.get(fam.spritePath);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      return cached;
    }
    return null;
  }

  private createPlushieCanvas(
    famId: PlushieFamilyId,
    stage: PlushieStage,
    displaySizePx: number,
    options?: { locked?: boolean; scale?: number; className?: string }
  ): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    const internalSize = 160;
    canvas.width = internalSize;
    canvas.height = internalSize;
    canvas.className = options?.className ?? 'plush-thumb-canvas';
    if (options?.locked) canvas.classList.add('locked');
    canvas.style.width = `${displaySizePx}px`;
    canvas.style.height = `${displaySizePx}px`;
    if (options?.scale && options.scale !== 1) {
      canvas.style.transform = `scale(${options.scale})`;
    }

    const drawFromSource = (src: CanvasImageSource) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, internalSize, internalSize);
      const naturalW =
        src instanceof HTMLImageElement
          ? src.naturalWidth
          : src instanceof HTMLCanvasElement
          ? src.width
          : 2048;
      const naturalH =
        src instanceof HTMLImageElement
          ? src.naturalHeight
          : src instanceof HTMLCanvasElement
          ? src.height
          : 512;
      const frameW = Math.max(1, naturalW / 4);
      const frameH = Math.max(1, naturalH);
      const sx = (Math.max(1, Math.min(4, stage)) - 1) * frameW;
      ctx.drawImage(src, sx, 0, frameW, frameH, 0, 0, internalSize, internalSize);
    };

    const src = this.getPlushieSourceImage(famId);
    if (src) {
      drawFromSource(src);
    } else {
      const fam = PLUSHIE_FAMILIES[famId];
      if (fam) {
        let img = this.fallbackImages.get(fam.spritePath);
        if (!img) {
          img = new Image();
          img.src = fam.spritePath;
          this.fallbackImages.set(fam.spritePath, img);
        }
        img.addEventListener('load', () => drawFromSource(img!), { once: true });
      }
    }

    return canvas;
  }

  private createCozyRoomBgCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.className = 'room-bg-img';
    canvas.width = 640;
    canvas.height = 480;
    canvas.setAttribute('aria-label', 'My Cozy Room');

    const drawCover = (src: CanvasImageSource) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const sw =
        src instanceof HTMLImageElement
          ? src.naturalWidth
          : src instanceof HTMLCanvasElement
          ? src.width
          : 1024;
      const sh =
        src instanceof HTMLImageElement
          ? src.naturalHeight
          : src instanceof HTMLCanvasElement
          ? src.height
          : 1024;
      if (sw <= 0 || sh <= 0) return;

      const scale = Math.max(canvas.width / sw, canvas.height / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      const dx = (canvas.width - dw) / 2;
      const dy = (canvas.height - dh) / 2;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(src, dx, dy, dw, dh);
    };

    if (this.game && this.game.textures.exists('cozy_room_bg')) {
      const src = this.game.textures.get('cozy_room_bg').getSourceImage() as CanvasImageSource | null;
      if (src) {
        if (!(src instanceof HTMLImageElement) || (src.complete && src.naturalWidth > 0)) {
          drawCover(src);
          return canvas;
        }
      }
    }

    let img = this.fallbackImages.get('assets/backgrounds/cozy_room_bg.png');
    if (!img) {
      img = new Image();
      img.src = 'assets/backgrounds/cozy_room_bg.png';
      this.fallbackImages.set('assets/backgrounds/cozy_room_bg.png', img);
    }
    if (img.complete && img.naturalWidth > 0) {
      drawCover(img);
    } else {
      img.addEventListener('load', () => drawCover(img!), { once: true });
    }

    return canvas;
  }

  isOpen(): boolean {
    const c = document.getElementById('collection-backdrop')?.classList.contains('open');
    const r = document.getElementById('room-backdrop')?.classList.contains('open');
    const s = document.getElementById('settings-backdrop')?.classList.contains('open');
    return Boolean(
      c ||
        r ||
        s ||
        editorModal.isOpen() ||
        modesModal.isOpen() ||
        bossModal.isOpen() ||
        careModal.isOpen() ||
        achievementsModal.isOpen() ||
        tutorialOverlay.isOpen() ||
        levelMapModal.isOpen() ||
        statsModal.isOpen()
    );
  }

  closeAll(): void {
    document.getElementById('collection-backdrop')?.classList.remove('open');
    document.getElementById('room-backdrop')?.classList.remove('open');
    document.getElementById('settings-backdrop')?.classList.remove('open');
    editorModal.close();
    modesModal.close();
    bossModal.close();
    careModal.close();
    achievementsModal.close();
    tutorialOverlay.close();
    levelMapModal.close();
    statsModal.close();
  }

  openCollection(): void {
    this.closeAll();
    this.renderCollection();
    document.getElementById('collection-backdrop')?.classList.add('open');
  }

  openCozyRoom(): void {
    this.closeAll();
    this.renderCozyRoom();
    document.getElementById('room-backdrop')?.classList.add('open');
  }

  openSettings(): void {
    this.closeAll();
    this.syncSettingsUI();
    this.renderLevelSelect();
    document.getElementById('settings-backdrop')?.classList.add('open');
  }

  openEditor(): void {
    this.closeAll();
    editorModal.open();
  }

  openModes(): void {
    this.closeAll();
    modesModal.open();
  }

  openBosses(): void {
    this.closeAll();
    bossModal.open();
  }

  openCare(): void {
    this.closeAll();
    careModal.open();
  }

  openAchievements(): void {
    this.closeAll();
    achievementsModal.open();
  }

  openTutorial(): void {
    this.closeAll();
    tutorialOverlay.open(0);
  }

  openLevelMap(focusLevel?: number): void {
    this.closeAll();
    levelMapModal.open(focusLevel);
  }

  openStats(): void {
    this.closeAll();
    statsModal.open();
  }

  private syncSettingsUI(): void {
    const { musicVolume, sfxVolume, reducedMotion } = saveManager.getData().settings;
    const a11y = accessibilityManager.getSettings();
    const musicSlider = document.getElementById('music-vol-slider') as HTMLInputElement | null;
    const musicVal = document.getElementById('music-vol-val');
    const sfxSlider = document.getElementById('sfx-vol-slider') as HTMLInputElement | null;
    const sfxVal = document.getElementById('sfx-vol-val');
    const reducedBtn = document.getElementById('reduced-motion-btn');
    const colorblindBtn = document.getElementById('colorblind-btn');
    const highContrastBtn = document.getElementById('high-contrast-btn');
    const uiScaleBtn = document.getElementById('ui-scale-btn');
    const keyboardNavBtn = document.getElementById('keyboard-nav-btn');

    if (musicSlider) musicSlider.value = String(Math.round(musicVolume * 100));
    if (musicVal) musicVal.textContent = `${Math.round(musicVolume * 100)}%`;
    if (sfxSlider) sfxSlider.value = String(Math.round(sfxVolume * 100));
    if (sfxVal) sfxVal.textContent = `${Math.round(sfxVolume * 100)}%`;
    if (reducedBtn) {
      reducedBtn.textContent = reducedMotion ? 'ON' : 'OFF';
      reducedBtn.classList.toggle('on', reducedMotion);
    }
    if (colorblindBtn) {
      colorblindBtn.textContent = a11y.colorblindBadges ? 'ON' : 'OFF';
      colorblindBtn.classList.toggle('on', a11y.colorblindBadges);
    }
    if (highContrastBtn) {
      highContrastBtn.textContent = a11y.highContrast ? 'ON' : 'OFF';
      highContrastBtn.classList.toggle('on', a11y.highContrast);
    }
    if (uiScaleBtn) {
      uiScaleBtn.textContent = a11y.uiScale === 'large' ? 'LARGE' : 'NORMAL';
      uiScaleBtn.classList.toggle('on', a11y.uiScale === 'large');
    }
    if (keyboardNavBtn) {
      keyboardNavBtn.textContent = a11y.keyboardNav ? 'ON' : 'OFF';
      keyboardNavBtn.classList.toggle('on', a11y.keyboardNav);
    }
  }

  private renderLevelSelect(): void {
    const container = document.getElementById('level-select-grid');
    if (!container) return;
    const data = saveManager.getData();
    container.innerHTML = '';

    for (const ch of CHAPTERS) {
      const block = document.createElement('div');
      block.className = 'chapter-block';

      const title = document.createElement('div');
      title.className = 'chapter-title';
      title.textContent = `Ch. ${ch.chapter}: ${ch.title}`;
      block.appendChild(title);

      const grid = document.createElement('div');
      grid.className = 'level-select-grid';

      for (let lvNum = ch.startLevel; lvNum <= ch.endLevel; lvNum++) {
        const lv = LEVELS[lvNum - 1];
        if (!lv) continue;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'level-pill';
        const unlocked = lv.level <= data.highestUnlockedLevel;
        const stars = data.levelStars[lv.level] ?? 0;
        if (!unlocked) btn.classList.add('locked');
        if (lv.level === data.currentLevel) btn.classList.add('current');

        if (unlocked) {
          const starStr = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆';
          btn.innerHTML = `<span>${lv.level}</span><span class="level-pill-stars">${starStr}</span>`;
          btn.addEventListener('click', () => {
            audioManager.playSfx('click');
            this.closeAll();
            this.callbacks.onSelectLevel?.(lv.level);
          });
        } else {
          btn.textContent = '🔒';
          btn.disabled = true;
        }
        grid.appendChild(btn);
      }

      block.appendChild(grid);
      container.appendChild(block);
    }
  }

  private renderCollection(): void {
    const body = document.getElementById('collection-body');
    if (!body) return;
    const data = saveManager.getData();
    const discoveredSet = new Set(data.discovered);
    const count = discoveredSet.size;
    const pct = Math.round((count / TOTAL_ALL_COLLECTIBLES) * 100);

    body.innerHTML = '';

    if (count >= TOTAL_ALL_COLLECTIBLES) {
      const banner = document.createElement('div');
      banner.className = 'collection-complete-banner';
      banner.textContent = '★ COMPLETE COLLECTION! All 40 Plushie Pals Discovered! ★';
      body.appendChild(banner);
    }

    const summary = document.createElement('div');
    summary.className = 'collection-summary';
    summary.innerHTML = `
      <div class="collection-progress-bar">
        <div class="collection-progress-fill" style="width:${pct}%"></div>
      </div>
      <div class="collection-pct">${count}/${TOTAL_ALL_COLLECTIBLES} (${pct}%)</div>
    `;
    body.appendChild(summary);

    // Selected plushie detail card with Ability info
    const selFam = PLUSHIE_FAMILIES[this.selectedFamily];
    const selStageInfo = selFam.stages[this.selectedStage];
    const selDiscovered = discoveredSet.has(plushieKey(this.selectedFamily, this.selectedStage));
    const ab = ABILITIES[selFam.abilityId];
    const abUnlocked = isAbilityUnlockedAtLevel(
      ab.id,
      data.highestUnlockedLevel,
      data.currentLevel,
      data.unlockedAbilities
    );
    const abUpgraded = isAbilityUpgradedAtLevel(
      ab.id,
      data.highestUnlockedLevel,
      data.currentLevel,
      data.upgradedAbilities
    );

    const detail = document.createElement('div');
    detail.className = 'plush-detail-card';
    const abilityLine = abUpgraded
      ? `${ab.icon} ${ab.upgradeName} (Upgraded!): ${ab.upgradeDesc}`
      : abUnlocked
      ? `${ab.icon} ${ab.baseName} (Unlocked): ${ab.baseDesc} (Upgrades at Lv.${ab.upgradeLevel})`
      : `🔒 ${ab.baseName} — Unlocks at Level ${ab.unlockLevel}`;

    const detailCanvas = this.createPlushieCanvas(this.selectedFamily, this.selectedStage, 68, {
      locked: !selDiscovered,
      className: 'plush-detail-thumb'
    });
    const detailInfo = document.createElement('div');
    detailInfo.innerHTML = `
      <h3 class="plush-detail-title">${selDiscovered ? selStageInfo.title : `??? (${selStageInfo.stageName} ${selFam.name})`}</h3>
      <p class="plush-detail-desc">${
        selDiscovered
          ? selStageInfo.description
          : 'Merge 3 plushies of the previous stage in a basket to discover this fluffy friend!'
      }</p>
      <div class="plush-detail-ability">${abilityLine}</div>
    `;
    detail.appendChild(detailCanvas);
    detail.appendChild(detailInfo);
    body.appendChild(detail);

    // All 10 Family sections (Core 5 + Bonus 5)
    for (const famId of EXTENDED_FAMILY_ORDER) {
      const fam = PLUSHIE_FAMILIES[famId];
      const famAb = ABILITIES[fam.abilityId];
      const famAbUnlocked = isAbilityUnlockedAtLevel(
        famAb.id,
        data.highestUnlockedLevel,
        data.currentLevel,
        data.unlockedAbilities
      );
      const famAbUpgraded = isAbilityUpgradedAtLevel(
        famAb.id,
        data.highestUnlockedLevel,
        data.currentLevel,
        data.upgradedAbilities
      );

      let famFound = 0;
      for (const st of ALL_STAGES) {
        if (discoveredSet.has(plushieKey(famId, st))) famFound++;
      }

      const sec = document.createElement('div');
      sec.className = 'family-section';

      const header = document.createElement('div');
      header.className = 'family-header';
      const abLabel = famAbUpgraded
        ? `${famAb.icon} ${famAb.upgradeName}`
        : famAbUnlocked
        ? `${famAb.icon} ${famAb.baseName}`
        : `🔒 ${famAb.baseName} (Lv.${famAb.unlockLevel})`;
      const bonusTag = fam.isProceduralPlaceholder ? ' ✨' : '';

      header.innerHTML = `
        <span class="family-name">${fam.colorblindSymbol ?? ''} ${fam.name}${bonusTag}</span>
        <span class="family-ability-tag ${famAbUnlocked ? 'unlocked' : ''}">${abLabel}</span>
        <span class="family-badge">${famFound === 4 ? '★ 4/4' : `${famFound}/4`}</span>
      `;
      sec.appendChild(header);

      const grid = document.createElement('div');
      grid.className = 'stage-grid';

      for (const st of ALL_STAGES) {
        const key = plushieKey(famId, st);
        const found = discoveredSet.has(key);
        const card = document.createElement('div');
        card.className = 'plush-card';
        if (famId === this.selectedFamily && st === this.selectedStage) {
          card.classList.add('selected');
        }
        const thumbCanvas = this.createPlushieCanvas(famId, st, 54, { locked: !found });
        const label = document.createElement('div');
        label.className = 'plush-stage-label';
        label.textContent = found ? fam.stages[st].stageName : '???';
        card.appendChild(thumbCanvas);
        card.appendChild(label);
        card.addEventListener('click', () => {
          audioManager.playSfx('click');
          this.selectedFamily = famId;
          this.selectedStage = st;
          this.renderCollection();
        });
        grid.appendChild(card);
      }

      sec.appendChild(grid);
      body.appendChild(sec);
    }
  }

  private roomFeedback = '';
  private roomFeedbackTimer: number | null = null;

  private setRoomFeedback(msg: string): void {
    this.roomFeedback = msg;
    if (this.roomFeedbackTimer !== null) {
      window.clearTimeout(this.roomFeedbackTimer);
    }
    this.roomFeedbackTimer = window.setTimeout(() => {
      this.roomFeedback = '';
      this.roomFeedbackTimer = null;
      const el = document.getElementById('room-feedback-banner');
      if (el) el.remove();
    }, 2200);
  }

  private bindRoomDragSnap(
    el: HTMLElement,
    stage: HTMLElement,
    onDrop: (leftPct: number, topPct: number) => void,
    onTap?: () => void
  ): void {
    let startX = 0;
    let startY = 0;
    let dragging = false;
    let moved = false;

    el.addEventListener('pointerdown', (e) => {
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      el.setPointerCapture?.(e.pointerId);
    });

    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) {
        moved = true;
      }
      if (!moved) return;
      const rect = stage.getBoundingClientRect();
      const leftPct = Math.max(10, Math.min(90, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
      const topPct = Math.max(12, Math.min(88, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
      el.style.left = `${leftPct}%`;
      el.style.top = `${topPct}%`;
    });

    const finish = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (moved) {
        const rect = stage.getBoundingClientRect();
        const leftPct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const topPct = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        onDrop(leftPct, topPct);
      } else {
        onTap?.();
      }
    };
    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', finish);
  }

  private renderCozyRoom(preserveScroll = false): void {
    const body = document.getElementById('room-body');
    const tokPill = document.getElementById('room-tokens-pill');
    if (!body) return;
    const prevScroll = preserveScroll
      ? (body.querySelector('.room-panel-scroll') as HTMLElement | null)?.scrollTop ?? 0
      : 0;

    const data = saveManager.getData();
    const roomCustom = loadRoomCustomization();
    const activeTheme = getRoomThemeById(roomCustom.activeThemeId);
    if (tokPill) tokPill.textContent = `★ ${data.tokens}`;

    body.innerHTML = '';

    // Pinned Visual Cozy Room Stage with Theme + Drag-and-Snap
    const stage = document.createElement('div');
    stage.className = 'room-stage';
    stage.style.borderColor = activeTheme.borderColor;

    const bgCanvas = this.createCozyRoomBgCanvas();
    if (activeTheme.filterCss && activeTheme.filterCss !== 'none') {
      bgCanvas.style.filter = activeTheme.filterCss;
    }
    stage.appendChild(bgCanvas);

    const themeTint = document.createElement('div');
    themeTint.className = 'room-theme-tint';
    themeTint.style.background = activeTheme.overlayGradient;
    stage.appendChild(themeTint);

    const decorLayer = document.createElement('div');
    decorLayer.className = 'room-decor-layer';
    const placed = new Set(data.roomDecorPlaced);

    if (placed.has('wallpaper')) {
      const stars = document.createElement('div');
      stars.className = 'room-wallpaper-stars';
      decorLayer.appendChild(stars);
    }
    if (placed.has('shelf')) {
      const shelfTrim = document.createElement('div');
      shelfTrim.className = 'room-cloud-shelf';
      decorLayer.appendChild(shelfTrim);
    }
    if (placed.has('fairy_lights')) {
      const lights = document.createElement('div');
      lights.className = 'room-fairy-lights';
      for (let i = 0; i < 9; i++) {
        const b = document.createElement('span');
        b.className = 'room-bulb';
        lights.appendChild(b);
      }
      decorLayer.appendChild(lights);
    }
    if (placed.has('curtains')) {
      const cl = document.createElement('div');
      cl.className = 'room-curtain-l';
      const cr = document.createElement('div');
      cr.className = 'room-curtain-r';
      decorLayer.appendChild(cl);
      decorLayer.appendChild(cr);
    }
    if (placed.has('friendship_banner')) {
      const bun = document.createElement('div');
      bun.className = 'room-bunting';
      bun.textContent = '🎊✨🎀✨🎊';
      decorLayer.appendChild(bun);
    }
    if (placed.has('party_arch')) {
      const arch = document.createElement('div');
      arch.className = 'room-party-arch';
      arch.textContent = '🎉🌟🎀🌟🎉';
      decorLayer.appendChild(arch);
    }
    if (placed.has('grand_trophy')) {
      const tr = document.createElement('div');
      tr.className = 'room-trophy';
      tr.textContent = '🏆';
      decorLayer.appendChild(tr);
    }
    if (placed.has('rug')) {
      const rug = document.createElement('div');
      rug.className = 'room-rug';
      decorLayer.appendChild(rug);
    }
    if (placed.has('bed')) {
      const bed = document.createElement('div');
      bed.className = 'room-bed';
      bed.textContent = '🛏️';
      decorLayer.appendChild(bed);
    }
    if (placed.has('pillows')) {
      const pil = document.createElement('div');
      pil.className = 'room-pillows';
      pil.textContent = '🩷⭐';
      decorLayer.appendChild(pil);
    }
    if (placed.has('plant')) {
      const pl = document.createElement('div');
      pl.className = 'room-plant';
      pl.textContent = '🪴';
      decorLayer.appendChild(pl);
    }
    if (placed.has('nightstand')) {
      const ns = document.createElement('div');
      ns.className = 'room-nightstand';
      ns.textContent = '🛋️';
      decorLayer.appendChild(ns);
    }
    if (placed.has('toy_basket')) {
      const tb = document.createElement('div');
      tb.className = 'room-basket-decor';
      tb.textContent = '🧺';
      decorLayer.appendChild(tb);
    }

    stage.appendChild(decorLayer);

    // Draggable Expanded Furniture & Shelves
    for (const ext of EXPANDED_ROOM_DECOR) {
      if (!placed.has(ext.id)) continue;
      const customPos = roomCustom.decorPositions[ext.id];
      const leftPct = customPos?.leftPct ?? ext.defaultLeftPct ?? 50;
      const topPct = customPos?.topPct ?? ext.defaultTopPct ?? 50;
      const itemEl = document.createElement('div');
      itemEl.className = 'room-custom-decor-item';
      itemEl.style.left = `${leftPct}%`;
      itemEl.style.top = `${topPct}%`;
      itemEl.title = `${ext.name} (drag to move)`;
      itemEl.textContent = ext.icon;
      this.bindRoomDragSnap(itemEl, stage, (lp, tp) => {
        const res = setDecorCustomPosition(ext.id, lp, tp);
        audioManager.playSfx('place');
        this.setRoomFeedback(
          res.snappedLabel ? `Snapped ${ext.name} to ${res.snappedLabel}!` : `Moved ${ext.name}!`
        );
        this.renderCozyRoom(true);
      });
      stage.appendChild(itemEl);
    }

    // Interactive Drag-and-Snap Plushie Display Spots
    for (const spot of ROOM_PLUSHIE_SPOTS) {
      const coords = getPlushieSpotCoords(spot.id, roomCustom);
      const spotEl = document.createElement('button');
      spotEl.type = 'button';
      spotEl.className = 'room-plush-spot';
      spotEl.style.left = `${coords.leftPct}%`;
      spotEl.style.top = `${coords.topPct}%`;
      spotEl.title = `${spot.label} (tap to pick, drag to move!)`;
      spotEl.setAttribute('aria-label', spot.label);

      const plushKey = data.roomPlushieSlots[spot.id];
      if (plushKey) {
        spotEl.classList.add('occupied');
        const [famId, stStr] = plushKey.split('_');
        const fam = PLUSHIE_FAMILIES[famId as PlushieFamilyId];
        const stageNum = Number(stStr) as PlushieStage;
        if (fam) {
          const plushCanvas = this.createPlushieCanvas(fam.id, stageNum, 74, {
            scale: spot.scale
          });
          spotEl.appendChild(plushCanvas);
        }
      } else {
        const plus = document.createElement('span');
        plus.className = 'room-spot-plus';
        plus.textContent = '+';
        spotEl.appendChild(plus);
      }

      if (this.roomTab === 'plushies' && this.selectedRoomSpot === spot.id) {
        spotEl.classList.add('selected-spot');
      }

      this.bindRoomDragSnap(
        spotEl,
        stage,
        (lp, tp) => {
          const res = setPlushieSpotPosition(spot.id, lp, tp);
          audioManager.playSfx('place');
          this.setRoomFeedback(
            res.snappedLabel ? `Snapped to ${res.snappedLabel}!` : 'Moved plushie spot!'
          );
          this.renderCozyRoom(true);
        },
        () => {
          audioManager.playSfx('click');
          this.roomTab = 'plushies';
          this.selectedRoomSpot = spot.id;
          this.renderCozyRoom(false);
        }
      );
      stage.appendChild(spotEl);
    }

    if (this.roomFeedback) {
      const fb = document.createElement('div');
      fb.id = 'room-feedback-banner';
      fb.className = 'room-feedback-banner';
      fb.textContent = this.roomFeedback;
      stage.appendChild(fb);
    }

    body.appendChild(stage);

    // 3 Tabs: Room Decor | Themes | Display Plushies
    const tabs = document.createElement('div');
    tabs.className = 'room-tabs';
    const decorTab = document.createElement('button');
    decorTab.type = 'button';
    decorTab.className = `room-tab-btn ${this.roomTab === 'decor' ? 'active' : ''}`;
    decorTab.style.fontSize = '13px';
    decorTab.textContent = `Decor (${data.roomDecorUnlocked.length}/${ALL_ROOM_DECORATIONS.length})`;
    decorTab.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.roomTab = 'decor';
      this.renderCozyRoom(false);
    });

    const themeTab = document.createElement('button');
    themeTab.type = 'button';
    themeTab.className = `room-tab-btn ${this.roomTab === 'themes' ? 'active' : ''}`;
    themeTab.style.fontSize = '13px';
    themeTab.textContent = `Themes (${roomCustom.unlockedThemeIds.length}/${ROOM_THEMES.length})`;
    themeTab.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.roomTab = 'themes';
      this.renderCozyRoom(false);
    });

    const plushTab = document.createElement('button');
    plushTab.type = 'button';
    plushTab.className = `room-tab-btn ${this.roomTab === 'plushies' ? 'active' : ''}`;
    plushTab.style.fontSize = '13px';
    const placedPlushCount = data.roomPlushieSlots.filter(Boolean).length;
    plushTab.textContent = `Plushies (${placedPlushCount}/${ROOM_PLUSHIE_SPOTS.length})`;
    plushTab.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.roomTab = 'plushies';
      this.renderCozyRoom(false);
    });

    tabs.appendChild(decorTab);
    tabs.appendChild(themeTab);
    tabs.appendChild(plushTab);
    body.appendChild(tabs);

    const scrollPanel = document.createElement('div');
    scrollPanel.className = 'room-panel-scroll';

    if (this.roomTab === 'decor') {
      const grid = document.createElement('div');
      grid.className = 'decor-grid';

      for (const item of ALL_ROOM_DECORATIONS) {
        const isUnlocked = data.roomDecorUnlocked.includes(item.id);
        const isPlaced = data.roomDecorPlaced.includes(item.id);

        const card = document.createElement('div');
        card.className = `decor-card ${isPlaced ? 'placed' : ''}`;
        card.innerHTML = `
          <div class="decor-card-top">
            <span class="decor-icon">${item.icon}</span>
            <div>
              <div class="decor-name">${item.name}</div>
              <div class="decor-cat">${item.category}</div>
            </div>
          </div>
        `;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'decor-action-btn';

        if (isUnlocked) {
          btn.classList.add('owned');
          btn.textContent = isPlaced ? '✓ Placed (Hide)' : 'Place in Room';
          btn.addEventListener('click', () => {
            audioManager.playSfx('click');
            const toggled = saveManager.toggleDecorPlacement(item.id);
            this.setRoomFeedback(toggled.placed ? `Placed ${item.name}!` : `Hid ${item.name}`);
            this.renderCozyRoom(true);
          });
        } else if (item.specialUnlock) {
          btn.classList.add('locked-special');
          btn.textContent = `🔒 ${item.specialUnlock}`;
          btn.disabled = true;
        } else {
          const canAfford = data.tokens >= item.cost;
          if (!canAfford) btn.classList.add('cant-afford');
          btn.textContent = `Unlock ★ ${item.cost}`;
          btn.addEventListener('click', () => {
            const res = saveManager.purchaseDecor(item.id);
            if (!res.ok) {
              audioManager.playSfx('fail');
              this.setRoomFeedback(
                res.shortfall ? `Need ${res.shortfall} more ★ Tokens!` : res.reason ?? 'Cannot unlock'
              );
              this.renderCozyRoom(true);
              return;
            }
            audioManager.playSfx('unlock');
            achievementTracker.syncFromSave();
            this.setRoomFeedback(`Unlocked ${item.name}!`);
            this.callbacks.onTokensChanged?.();
            this.renderCozyRoom(true);
          });
        }

        card.appendChild(btn);
        grid.appendChild(card);
      }

      scrollPanel.appendChild(grid);
    } else if (this.roomTab === 'themes') {
      const presetBar = document.createElement('div');
      presetBar.className = 'room-spot-pills';
      for (const preset of ROOM_LAYOUT_PRESETS) {
        const pBtn = document.createElement('button');
        pBtn.type = 'button';
        pBtn.className = 'room-spot-pill';
        pBtn.textContent = `${preset.icon} ${preset.name}`;
        pBtn.title = preset.description;
        pBtn.addEventListener('click', () => {
          audioManager.playSfx('place');
          applyRoomLayoutPreset(preset.id);
          this.setRoomFeedback(`Applied ${preset.name} layout!`);
          this.renderCozyRoom(true);
        });
        presetBar.appendChild(pBtn);
      }
      scrollPanel.appendChild(presetBar);

      const grid = document.createElement('div');
      grid.className = 'decor-grid';

      for (const theme of ROOM_THEMES) {
        const unlocked = roomCustom.unlockedThemeIds.includes(theme.id);
        const active = roomCustom.activeThemeId === theme.id;
        const card = document.createElement('div');
        card.className = `decor-card ${active ? 'placed' : ''}`;
        card.innerHTML = `
          <div class="decor-card-top">
            <span class="decor-icon">${theme.icon}</span>
            <div>
              <div class="decor-name">${theme.name}</div>
              <div class="decor-cat">${theme.description}</div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `decor-action-btn ${unlocked ? 'owned' : data.tokens < theme.cost ? 'cant-afford' : ''}`;
        btn.textContent = active ? '✓ Active Theme' : unlocked ? 'Apply Theme' : `Unlock ★ ${theme.cost}`;
        btn.addEventListener('click', () => {
          const res = unlockOrSelectTheme(theme.id, data.tokens);
          if (!res.ok) {
            audioManager.playSfx('fail');
            this.setRoomFeedback(res.reason ?? 'Cannot unlock theme');
            this.renderCozyRoom(true);
            return;
          }
          if (res.costSpent > 0) {
            data.tokens -= res.costSpent;
            saveManager.save();
            this.callbacks.onTokensChanged?.();
            achievementTracker.setMax('themesUnlocked', res.data.unlockedThemeIds.length);
            audioManager.playSfx('unlock');
            this.setRoomFeedback(`Unlocked ${theme.name}!`);
          } else {
            audioManager.playSfx('click');
            this.setRoomFeedback(`Applied ${theme.name}!`);
          }
          this.renderCozyRoom(true);
        });
        card.appendChild(btn);
        grid.appendChild(card);
      }
      scrollPanel.appendChild(grid);
    } else {
      const spotPills = document.createElement('div');
      spotPills.className = 'room-spot-pills';
      for (const spot of ROOM_PLUSHIE_SPOTS) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `room-spot-pill ${this.selectedRoomSpot === spot.id ? 'active' : ''}`;
        pill.textContent = spot.label;
        pill.addEventListener('click', () => {
          audioManager.playSfx('click');
          this.selectedRoomSpot = spot.id;
          this.renderCozyRoom(true);
        });
        spotPills.appendChild(pill);
      }
      scrollPanel.appendChild(spotPills);

      const spotInfo = ROOM_PLUSHIE_SPOTS[this.selectedRoomSpot] ?? ROOM_PLUSHIE_SPOTS[0];
      const helper = document.createElement('div');
      helper.className = 'collection-summary';
      helper.innerHTML = `
        <span class="family-name">Spot: ${spotInfo.label} (Drag to Snap!)</span>
        <button id="clear-room-spot-btn" type="button" class="decor-action-btn owned" style="margin:0;padding:0 12px;">Clear Spot</button>
      `;
      scrollPanel.appendChild(helper);

      helper.querySelector('#clear-room-spot-btn')?.addEventListener('click', () => {
        audioManager.playSfx('click');
        saveManager.placeRoomPlushie(this.selectedRoomSpot, null);
        this.setRoomFeedback(`Cleared ${spotInfo.label}`);
        this.renderCozyRoom(true);
      });

      const picker = document.createElement('div');
      picker.className = 'plush-picker-grid';

      const sortedDiscovered = [...data.discovered].sort((a, b) => {
        const [fa, sa] = a.split('_');
        const [fb, sb] = b.split('_');
        const famDiff =
          EXTENDED_FAMILY_ORDER.indexOf(fa as PlushieFamilyId) -
          EXTENDED_FAMILY_ORDER.indexOf(fb as PlushieFamilyId);
        return famDiff !== 0 ? famDiff : Number(sa) - Number(sb);
      });

      for (const key of sortedDiscovered) {
        const [famId, stStr] = key.split('_');
        const fam = PLUSHIE_FAMILIES[famId as PlushieFamilyId];
        const st = Number(stStr) as PlushieStage;
        if (!fam) continue;
        const card = document.createElement('div');
        card.className = 'plush-card';
        if (data.roomPlushieSlots[this.selectedRoomSpot] === key) {
          card.classList.add('selected');
        }
        const thumbCanvas = this.createPlushieCanvas(fam.id, st, 54);
        const label = document.createElement('div');
        label.className = 'plush-stage-label';
        label.textContent = `${fam.stages[st].stageName} ${fam.name}`;
        card.appendChild(thumbCanvas);
        card.appendChild(label);
        card.addEventListener('click', () => {
          audioManager.playSfx('place');
          saveManager.placeRoomPlushie(this.selectedRoomSpot, key);
          this.setRoomFeedback(`Placed ${fam.stages[st].title} on ${spotInfo.label}!`);
          this.renderCozyRoom(true);
        });
        picker.appendChild(card);
      }

      scrollPanel.appendChild(picker);
    }

    body.appendChild(scrollPanel);
    if (preserveScroll) {
      scrollPanel.scrollTop = prevScroll;
    }
  }
}

export const modalController = new ModalController();
