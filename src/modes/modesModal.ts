import { audioManager } from '../audio';
import { BOSS_CHALLENGES, loadBossProgress } from '../boss';
import { saveManager } from '../platform';
import { getTodayDateKey } from './rng';
import { generateDailyChallenge, isDailyCompleted, loadDailyProgress } from './daily';
import { loadEndlessProgress } from './endless';
import {
  SLUMBER_PARTY_MILESTONES,
  claimSlumberMilestone,
  getNextUnclaimedMilestone,
  loadSlumberProgress,
  togglePajamaPartyMode
} from './slumberParty';

export interface ModesModalCallbacks {
  onPlayDaily: (dateKey: string) => void;
  onPlayEndless: () => void;
  onOpenBosses: () => void;
  onOpenEditor: () => void;
  onOpenCare: () => void;
  onOpenAchievements: () => void;
}

class ModesModalController {
  private callbacks: ModesModalCallbacks | null = null;
  private backdropId = 'modes-backdrop';

  init(callbacks: ModesModalCallbacks): void {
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
    backdrop.setAttribute('aria-label', 'Play Modes & Activities');
    backdrop.innerHTML = `
      <div class="cozy-modal">
        <div class="cozy-modal-header" style="background:linear-gradient(180deg,#ff9a5c 0%,#ff5c93 100%);">
          <h2 class="cozy-modal-title">🌟 Play Modes &amp; Fun</h2>
          <button id="modes-close" class="cozy-close-btn" aria-label="Close Modes">✕</button>
        </div>
        <div id="modes-body" class="cozy-modal-body"></div>
      </div>
    `;
    overlay.appendChild(backdrop);

    backdrop.querySelector('#modes-close')?.addEventListener('click', () => {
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
    this.render();
    document.getElementById(this.backdropId)?.classList.add('open');
  }

  close(): void {
    document.getElementById(this.backdropId)?.classList.remove('open');
  }

  private render(): void {
    const body = document.getElementById('modes-body');
    if (!body) return;
    body.innerHTML = '';

    const today = getTodayDateKey();
    const dailyInfo = generateDailyChallenge(today);
    const dailyProg = loadDailyProgress();
    const dailyDone = isDailyCompleted(today);
    const endlessProg = loadEndlessProgress();
    const bossProg = loadBossProgress();

    // 1. Daily Challenge Card
    const dailyCard = document.createElement('div');
    dailyCard.className = 'family-section';
    dailyCard.style.borderColor = '#ffb800';
    dailyCard.style.background = '#fffdf0';
    dailyCard.innerHTML = `
      <div class="family-header">
        <span class="family-name">📅 Daily Challenge (${today})</span>
        <span class="family-badge">${dailyDone ? '✓ Completed!' : `★ +${dailyInfo.streakRewardTokens}`}</span>
      </div>
      <p class="plush-detail-desc">Date-seeded, solver-verified puzzle! Keep your daily streak glowing for bigger token rewards.</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 8px;">
        <span class="family-ability-tag unlocked">🔥 Streak: ${dailyProg.currentStreak}</span>
        <span class="family-ability-tag">🏆 Best Streak: ${dailyProg.bestStreak}</span>
        <span class="family-ability-tag">✓ Par: ${dailyInfo.verifiedMinMoves} moves</span>
      </div>
    `;
    const dailyBtn = document.createElement('button');
    dailyBtn.type = 'button';
    dailyBtn.className = 'decor-action-btn';
    dailyBtn.style.width = '100%';
    dailyBtn.textContent = dailyDone ? '🔁 Replay Today’s Daily' : '▶ Play Daily Challenge';
    dailyBtn.addEventListener('click', () => {
      audioManager.unlockAndPlayBgm();
      audioManager.playSfx('click');
      this.close();
      this.callbacks?.onPlayDaily(today);
    });
    dailyCard.appendChild(dailyBtn);
    body.appendChild(dailyCard);

    // 2. Endless Mode Card
    const endlessCard = document.createElement('div');
    endlessCard.className = 'family-section';
    endlessCard.style.borderColor = '#2ec98b';
    endlessCard.style.background = '#f2fff9';
    endlessCard.innerHTML = `
      <div class="family-header">
        <span class="family-name">♾️ Endless Wave Mode</span>
        <span class="family-badge">Best Wave: ${endlessProg.bestWave}</span>
      </div>
      <p class="plush-detail-desc">Escalating sorting waves with bonus baskets, higher evolutions, and seamless wave transitions!</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 8px;">
        <span class="family-ability-tag unlocked">★ High Score: ${endlessProg.bestScore}</span>
        <span class="family-ability-tag">🌊 Waves Cleared: ${endlessProg.totalWavesCleared}</span>
      </div>
    `;
    const endlessBtn = document.createElement('button');
    endlessBtn.type = 'button';
    endlessBtn.className = 'decor-action-btn owned';
    endlessBtn.style.width = '100%';
    endlessBtn.textContent = '▶ Start Endless Run';
    endlessBtn.addEventListener('click', () => {
      audioManager.unlockAndPlayBgm();
      audioManager.playSfx('click');
      this.close();
      this.callbacks?.onPlayEndless();
    });
    endlessCard.appendChild(endlessBtn);
    body.appendChild(endlessCard);

    // 3. Nighttime Slumber Party Event Card
    const slumber = loadSlumberProgress();
    const nextMs = getNextUnclaimedMilestone(slumber);
    const slumberCard = document.createElement('div');
    slumberCard.className = 'family-section';
    slumberCard.style.borderColor = '#8f6cff';
    slumberCard.style.background = '#f7f2ff';
    const msPct = nextMs
      ? Math.min(100, Math.round((slumber.starlightPillows / nextMs.pillowsRequired) * 100))
      : 100;
    const canClaimNext = nextMs !== null && slumber.starlightPillows >= nextMs.pillowsRequired;

    slumberCard.innerHTML = `
      <div class="family-header">
        <span class="family-name">🌙 Nighttime Slumber Party</span>
        <span class="family-badge">🛏️ ${slumber.starlightPillows} Pillows</span>
      </div>
      <p class="plush-detail-desc" style="margin-bottom:6px;">
        ${
          nextMs
            ? `Next Reward: ${nextMs.icon} ${nextMs.title} (${slumber.starlightPillows}/${nextMs.pillowsRequired} Pillows)`
            : '★ All 5 Slumber Party Milestones Claimed!'
        }
      </p>
      <div class="collection-progress-bar" style="height:10px;margin-bottom:8px;">
        <div class="collection-progress-fill" style="width:${msPct}%"></div>
      </div>
    `;
    const slumberBtns = document.createElement('div');
    slumberBtns.style.display = 'flex';
    slumberBtns.style.gap = '6px';

    const pajamaBtn = document.createElement('button');
    pajamaBtn.type = 'button';
    pajamaBtn.className = `decor-action-btn ${slumber.pajamaModeEnabled ? 'owned' : ''}`;
    pajamaBtn.style.flex = '1';
    pajamaBtn.style.margin = '0';
    pajamaBtn.textContent = slumber.pajamaModeEnabled ? '🌙 Pajama Mode: ON' : '🌙 Pajama Mode: OFF';
    pajamaBtn.addEventListener('click', () => {
      audioManager.playSfx('click');
      togglePajamaPartyMode();
      this.render();
    });
    slumberBtns.appendChild(pajamaBtn);

    if (canClaimNext && nextMs) {
      const claimBtn = document.createElement('button');
      claimBtn.type = 'button';
      claimBtn.className = 'decor-action-btn';
      claimBtn.style.flex = '1';
      claimBtn.style.margin = '0';
      claimBtn.textContent = `🎁 Claim +${nextMs.rewardTokens}★`;
      claimBtn.addEventListener('click', () => {
        const res = claimSlumberMilestone(nextMs.id);
        if (res.ok) {
          saveManager.getData().tokens += res.tokens;
          if (res.decorId) saveManager.unlockDecor(res.decorId, true);
          saveManager.save();
          audioManager.playSfx('win');
          this.render();
        }
      });
      slumberBtns.appendChild(claimBtn);
    }

    slumberCard.appendChild(slumberBtns);
    body.appendChild(slumberCard);

    // 4. Quick Activity Grid: Boss Challenges, Level Editor, Plushie Care, Achievements
    const grid = document.createElement('div');
    grid.className = 'decor-grid';

    const items: { icon: string; title: string; sub: string; btn: string; action: () => void }[] = [
      {
        icon: '👑',
        title: 'Boss Chapter',
        sub: `${bossProg.defeatedIds.length}/${BOSS_CHALLENGES.length} Defeated`,
        btn: 'Challenge',
        action: () => {
          this.close();
          this.callbacks?.onOpenBosses();
        }
      },
      {
        icon: '🛠️',
        title: 'Level Editor',
        sub: 'Build & Share',
        btn: 'Open Studio',
        action: () => {
          this.close();
          this.callbacks?.onOpenEditor();
        }
      },
      {
        icon: '🛁',
        title: 'Plushie Care',
        sub: '3 Mini-Games',
        btn: 'Care & Play',
        action: () => {
          this.close();
          this.callbacks?.onOpenCare();
        }
      },
      {
        icon: '🏅',
        title: 'Achievements',
        sub: '34+ Rewards',
        btn: 'View Trophies',
        action: () => {
          this.close();
          this.callbacks?.onOpenAchievements();
        }
      }
    ];

    for (const item of items) {
      const card = document.createElement('div');
      card.className = 'decor-card';
      card.innerHTML = `
        <div class="decor-card-top">
          <span class="decor-icon">${item.icon}</span>
          <div>
            <div class="decor-name">${item.title}</div>
            <div class="decor-cat">${item.sub}</div>
          </div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'decor-action-btn';
      btn.textContent = item.btn;
      btn.addEventListener('click', () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        item.action();
      });
      card.appendChild(btn);
      grid.appendChild(card);
    }

    body.appendChild(grid);
  }
}

export const modesModal = new ModesModalController();
