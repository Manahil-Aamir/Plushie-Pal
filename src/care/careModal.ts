import { audioManager } from '../audio';
import { EXTENDED_FAMILY_ORDER, PLUSHIE_FAMILIES } from '../data/plushies';
import { saveManager } from '../platform';
import { PlushieFamilyId } from '../types';
import {
  BrushGameState,
  LullabyGameState,
  SnackGameState,
  brushAtPoint,
  completeCareSession,
  createBrushState,
  createLullabyState,
  createSnackState,
  loadCareProgress,
  stepBrushState,
  stepLullabyState,
  stepSnackState,
  tapLullabyBeat,
  tapSnackAtPoint
} from './minigames';
import {
  CARE_MINIGAMES,
  CARE_MINIGAME_ORDER,
  CareMiniGameKind,
  CareSessionResult,
  getFriendshipLevelFromXp
} from './types';

export interface CareModalCallbacks {
  onTokensEarned?: (tokens: number, result: CareSessionResult) => void;
}

class CareModalController {
  private callbacks: CareModalCallbacks | null = null;
  private backdropId = 'care-backdrop';
  private selectedFamily: PlushieFamilyId = 'teddy';
  private activeGame: CareMiniGameKind | null = null;
  private brushState: BrushGameState | null = null;
  private snackState: SnackGameState | null = null;
  private lullabyState: LullabyGameState | null = null;
  private lastResult: CareSessionResult | null = null;
  private rafId: number | null = null;
  private lastTs = 0;
  private pointerDown = false;

  init(callbacks: CareModalCallbacks): void {
    this.callbacks = callbacks;
    this.ensureDom();
  }

  private ensureDom(): void {
    if (typeof document === 'undefined') return;
    if (document.getElementById(this.backdropId)) return;

    const overlay = document.getElementById('ui-overlay');
    if (!overlay) return;

    const backdrop = document.createElement('div');
    backdrop.id = this.backdropId;
    backdrop.className = 'cozy-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Plushie Care Mini-Games');
    backdrop.innerHTML = `
      <div class="cozy-modal" style="width:min(480px,100%);">
        <div class="cozy-modal-header" style="background:linear-gradient(180deg,#5ce0b0 0%,#26a678 100%);">
          <h2 class="cozy-modal-title">🛁 Plushie Care</h2>
          <button id="care-close" class="cozy-close-btn" aria-label="Close Plushie Care">✕</button>
        </div>
        <div id="care-body" class="cozy-modal-body"></div>
      </div>
    `;
    overlay.appendChild(backdrop);

    backdrop.querySelector('#care-close')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.close();
    });
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        audioManager.playSfx('click');
        this.close();
      }
    });
  }

  isOpen(): boolean {
    if (typeof document === 'undefined') return false;
    return Boolean(document.getElementById(this.backdropId)?.classList.contains('open'));
  }

  open(): void {
    this.ensureDom();
    this.stopLoop();
    this.activeGame = null;
    this.lastResult = null;
    this.render();
    document.getElementById(this.backdropId)?.classList.add('open');
  }

  close(): void {
    this.stopLoop();
    this.activeGame = null;
    document.getElementById(this.backdropId)?.classList.remove('open');
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private getUnlockedFamilies(): PlushieFamilyId[] {
    const discovered = saveManager.getData().discovered;
    const fams = new Set<PlushieFamilyId>(['teddy']);
    for (const key of discovered) {
      const fam = key.split('_')[0] as PlushieFamilyId;
      if (PLUSHIE_FAMILIES[fam]) fams.add(fam);
    }
    return EXTENDED_FAMILY_ORDER.filter((f) => fams.has(f));
  }

  private startMiniGame(kind: CareMiniGameKind): void {
    this.stopLoop();
    this.activeGame = kind;
    this.lastResult = null;
    this.brushState = kind === 'brush' ? createBrushState() : null;
    this.snackState = kind === 'snack' ? createSnackState() : null;
    this.lullabyState = kind === 'lullaby' ? createLullabyState() : null;
    this.render();

    this.lastTs = performance.now();
    const tick = (now: number) => {
      if (!this.activeGame || !this.isOpen()) return;
      const dt = Math.min(0.05, Math.max(0.004, (now - this.lastTs) / 1000));
      this.lastTs = now;

      let finished = false;
      if (this.activeGame === 'brush' && this.brushState) {
        finished = stepBrushState(this.brushState, dt);
      } else if (this.activeGame === 'snack' && this.snackState) {
        finished = stepSnackState(this.snackState, dt);
      } else if (this.activeGame === 'lullaby' && this.lullabyState) {
        finished = stepLullabyState(this.lullabyState, dt);
      }

      this.drawMiniGameCanvas();

      if (finished) {
        this.finishActiveGame();
        return;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private finishActiveGame(): void {
    this.stopLoop();
    const game = this.activeGame;
    if (!game) return;
    const score =
      game === 'brush'
        ? this.brushState?.score ?? 0
        : game === 'snack'
        ? this.snackState?.score ?? 0
        : this.lullabyState?.score ?? 0;
    const maxCombo =
      game === 'brush'
        ? this.brushState?.maxCombo ?? 0
        : game === 'snack'
        ? this.snackState?.maxCombo ?? 0
        : this.lullabyState?.maxCombo ?? 0;

    const result = completeCareSession(game, this.selectedFamily, score, maxCombo);
    saveManager.getData().tokens += result.tokensEarned;
    saveManager.save();
    audioManager.playSfx('win');
    this.lastResult = result;
    this.activeGame = null;
    this.callbacks?.onTokensEarned?.(result.tokensEarned, result);
    this.render();
  }

  private render(): void {
    const body = document.getElementById('care-body');
    if (!body) return;
    body.innerHTML = '';

    if (this.activeGame) {
      this.renderActiveMiniGame(body);
      return;
    }

    const progress = loadCareProgress();
    const unlockedFams = this.getUnlockedFamilies();
    if (!unlockedFams.includes(this.selectedFamily)) {
      this.selectedFamily = unlockedFams[0] ?? 'teddy';
    }

    // Result celebration banner
    if (this.lastResult) {
      const r = this.lastResult;
      const fam = PLUSHIE_FAMILIES[r.family];
      const banner = document.createElement('div');
      banner.className = 'collection-complete-banner';
      banner.innerHTML = `${r.rating} ${fam.name} loved ${CARE_MINIGAMES[r.game].name}!<br>+${r.xpEarned} Friendship XP • +${r.tokensEarned} ★ Tokens${r.leveledUp ? ` • LEVEL ${r.newLevel}!` : ''}`;
      body.appendChild(banner);
    }

    // Plushie selector & Friendship XP bar
    const fam = PLUSHIE_FAMILIES[this.selectedFamily];
    const xp = progress.friendshipXp[this.selectedFamily] ?? 0;
    const lvInfo = getFriendshipLevelFromXp(xp);

    const famBox = document.createElement('div');
    famBox.className = 'family-section';
    famBox.innerHTML = `
      <div class="family-header">
        <span class="family-name">💖 ${fam.name} — Friendship Lv.${lvInfo.level}</span>
        <span class="family-badge">${lvInfo.currentLevelXp}/${lvInfo.nextLevelXp} XP</span>
      </div>
      <div class="collection-progress-bar" style="margin-bottom:8px;">
        <div class="collection-progress-fill" style="width:${lvInfo.progressPct}%"></div>
      </div>
      <div id="care-fam-pills" style="display:flex;flex-wrap:wrap;gap:5px;"></div>
    `;
    const pills = famBox.querySelector('#care-fam-pills')!;
    for (const fId of unlockedFams) {
      const fDef = PLUSHIE_FAMILIES[fId];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `room-spot-pill ${this.selectedFamily === fId ? 'active' : ''}`;
      btn.textContent = `${fDef.colorblindSymbol ?? ''} ${fDef.name}`;
      btn.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.selectedFamily = fId;
        this.render();
      });
      pills.appendChild(btn);
    }
    body.appendChild(famBox);

    // 3 Mini-Game Cards
    for (const kind of CARE_MINIGAME_ORDER) {
      const def = CARE_MINIGAMES[kind];
      const best = progress.bestScores[kind] ?? 0;
      const card = document.createElement('div');
      card.className = 'family-section';
      card.innerHTML = `
        <div class="family-header">
          <span class="family-name">${def.icon} ${def.name}</span>
          <span class="family-badge">Best: ${best}</span>
        </div>
        <p class="plush-detail-desc" style="margin-bottom:8px;">${def.tagline}</p>
      `;
      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'decor-action-btn owned';
      playBtn.style.width = '100%';
      playBtn.textContent = `▶ Play ${def.name} (+${def.baseXp} XP, +${def.baseTokens}★)`;
      playBtn.addEventListener('click', () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        this.startMiniGame(kind);
      });
      card.appendChild(playBtn);
      body.appendChild(card);
    }
  }

  private renderActiveMiniGame(body: HTMLElement): void {
    const def = CARE_MINIGAMES[this.activeGame!];
    const topInfo = document.createElement('div');
    topInfo.className = 'collection-summary';
    topInfo.innerHTML = `
      <span id="care-hud-score" class="family-name">${def.icon} Score: 0</span>
      <span id="care-hud-time" class="collection-pct">${def.durationSec}s</span>
    `;
    body.appendChild(topInfo);

    const canvas = document.createElement('canvas');
    canvas.id = 'care-canvas';
    canvas.width = 400;
    canvas.height = 300;
    canvas.style.width = '100%';
    canvas.style.aspectRatio = '4 / 3';
    canvas.style.borderRadius = '20px';
    canvas.style.border = '3px solid #ff85b3';
    canvas.style.background = '#fff5fa';
    canvas.style.touchAction = 'none';
    canvas.style.display = 'block';
    canvas.style.marginBottom = '10px';
    body.appendChild(canvas);

    const getNorm = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        nx: (e.clientX - rect.left) / Math.max(1, rect.width),
        ny: (e.clientY - rect.top) / Math.max(1, rect.height)
      };
    };

    canvas.addEventListener('pointerdown', (e) => {
      this.pointerDown = true;
      const { nx, ny } = getNorm(e);
      if (this.activeGame === 'brush' && this.brushState) {
        const hit = brushAtPoint(this.brushState, nx, ny);
        if (hit > 0) audioManager.playSfx('pickup');
      } else if (this.activeGame === 'snack' && this.snackState) {
        const res = tapSnackAtPoint(this.snackState, nx, ny);
        if (res === 'treat') audioManager.playSfx('merge');
        else if (res === 'decoy') audioManager.playSfx('fail');
      } else if (this.activeGame === 'lullaby' && this.lullabyState) {
        const res = tapLullabyBeat(this.lullabyState);
        audioManager.playSfx(res === 'miss' ? 'fail' : 'merge');
      }
      this.drawMiniGameCanvas();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!this.pointerDown || this.activeGame !== 'brush' || !this.brushState) return;
      const { nx, ny } = getNorm(e);
      const hit = brushAtPoint(this.brushState, nx, ny);
      if (hit > 0) audioManager.playSfx('pickup');
    });

    const endPtr = () => {
      this.pointerDown = false;
    };
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);

    const hint = document.createElement('p');
    hint.className = 'plush-detail-desc';
    hint.style.textAlign = 'center';
    hint.textContent = def.instructions;
    body.appendChild(hint);

    const bottomRow = document.createElement('div');
    bottomRow.style.display = 'flex';
    bottomRow.style.gap = '8px';

    if (this.activeGame === 'lullaby') {
      const tapBtn = document.createElement('button');
      tapBtn.type = 'button';
      tapBtn.className = 'decor-action-btn';
      tapBtn.style.flex = '2';
      tapBtn.textContent = '⭐ TAP ON BEAT!';
      tapBtn.addEventListener('click', () => {
        if (!this.lullabyState) return;
        const res = tapLullabyBeat(this.lullabyState);
        audioManager.playSfx(res === 'miss' ? 'fail' : 'merge');
        this.drawMiniGameCanvas();
      });
      bottomRow.appendChild(tapBtn);
    }

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'decor-action-btn owned';
    doneBtn.style.flex = '1';
    doneBtn.textContent = 'Finish Early';
    doneBtn.addEventListener('click', () => {
      this.finishActiveGame();
    });
    bottomRow.appendChild(doneBtn);
    body.appendChild(bottomRow);

    this.drawMiniGameCanvas();
  }

  private drawMiniGameCanvas(): void {
    const canvas = document.getElementById('care-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const fam = PLUSHIE_FAMILIES[this.selectedFamily];

    ctx.clearRect(0, 0, W, H);

    // Cozy gradient background
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (this.activeGame === 'lullaby') {
      grad.addColorStop(0, '#36235c');
      grad.addColorStop(1, '#5e3b94');
    } else if (this.activeGame === 'snack') {
      grad.addColorStop(0, '#fff7d6');
      grad.addColorStop(1, '#ffe4ef');
    } else {
      grad.addColorStop(0, '#e8fbff');
      grad.addColorStop(1, '#fff0f8');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Center plushie emblem
    ctx.save();
    ctx.fillStyle = fam.accentColor;
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.54, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = fam.accentColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.54, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4a2545';
    ctx.font = 'bold 22px LilitaOne, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fam.name, W / 2, H * 0.54);
    ctx.restore();

    const scoreEl = document.getElementById('care-hud-score');
    const timeEl = document.getElementById('care-hud-time');

    if (this.activeGame === 'brush' && this.brushState) {
      if (scoreEl) scoreEl.textContent = `🪥 Score: ${this.brushState.score} (x${this.brushState.combo})`;
      if (timeEl) timeEl.textContent = `${Math.ceil(this.brushState.timeLeft)}s`;

      for (const s of this.brushState.spots) {
        const sx = s.x * W;
        const sy = s.y * H;
        const sr = s.radius * W;
        if (s.fluffed) {
          ctx.fillStyle = `rgba(255, 210, 63, ${s.sparkle})`;
          ctx.font = '24px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✨', sx, sy);
        } else {
          ctx.fillStyle = 'rgba(205, 190, 224, 0.92)';
          ctx.strokeStyle = '#7c5295';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#4a2545';
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('☁️', sx, sy);
        }
      }
    } else if (this.activeGame === 'snack' && this.snackState) {
      if (scoreEl) scoreEl.textContent = `🍓 Score: ${this.snackState.score} (x${this.snackState.combo})`;
      if (timeEl) timeEl.textContent = `${Math.ceil(this.snackState.timeLeft)}s`;

      for (const it of this.snackState.items) {
        ctx.font = '32px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.icon, it.x * W, it.y * H);
      }
    } else if (this.activeGame === 'lullaby' && this.lullabyState) {
      if (scoreEl) scoreEl.textContent = `🎵 Score: ${this.lullabyState.score} (x${this.lullabyState.combo})`;
      if (timeEl) timeEl.textContent = `${Math.ceil(this.lullabyState.timeLeft)}s`;

      // Golden target ring
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.54, 62, 0, Math.PI * 2);
      ctx.stroke();

      for (const n of this.lullabyState.notes) {
        const radius = Math.max(18, 138 - n.progress * 76);
        ctx.strokeStyle = Math.abs(n.progress - 1) <= 0.12 ? '#2ec98b' : '#ff85b3';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(W / 2, H * 0.54, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(n.label, W / 2, H * 0.54 - radius);
      }

      ctx.fillStyle = '#fff5cc';
      ctx.font = 'bold 16px LilitaOne, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.lullabyState.lastJudgement, W / 2, 26);
    }
  }
}

export const careModal = new CareModalController();
