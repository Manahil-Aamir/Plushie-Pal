import { audioManager } from '../audio';
import { ACHIEVEMENTS_CATALOG, ACHIEVEMENT_CATEGORIES, AchievementCategory } from './catalog';
import { achievementTracker } from './tracker';

export interface AchievementsModalCallbacks {
  onTokensChanged?: () => void;
}

class AchievementsModalController {
  private callbacks: AchievementsModalCallbacks | null = null;
  private backdropId = 'achievements-backdrop';
  private activeCat: AchievementCategory | 'all' = 'all';

  init(callbacks: AchievementsModalCallbacks): void {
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
    backdrop.setAttribute('aria-label', 'Achievements');
    backdrop.innerHTML = `
      <div class="cozy-modal" style="width:min(490px,100%);">
        <div class="cozy-modal-header" style="background:linear-gradient(180deg,#ffc947 0%,#f0932b 100%);">
          <h2 class="cozy-modal-title">🏅 Achievements</h2>
          <button id="achievements-close" class="cozy-close-btn" aria-label="Close Achievements">✕</button>
        </div>
        <div id="achievements-body" class="cozy-modal-body"></div>
      </div>
    `;
    overlay.appendChild(backdrop);

    backdrop.querySelector('#achievements-close')?.addEventListener('click', () => {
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
    achievementTracker.syncFromSave();
    this.render();
    document.getElementById(this.backdropId)?.classList.add('open');
  }

  close(): void {
    document.getElementById(this.backdropId)?.classList.remove('open');
  }

  private render(): void {
    const body = document.getElementById('achievements-body');
    if (!body) return;
    body.innerHTML = '';

    const data = achievementTracker.getData();
    const unlockedCount = Object.keys(data.unlockedAt).length;
    const total = ACHIEVEMENTS_CATALOG.length;
    const pct = Math.round((unlockedCount / total) * 100);
    const unclaimed = achievementTracker.getUnclaimedCount();

    const summary = document.createElement('div');
    summary.className = 'collection-summary';
    summary.innerHTML = `
      <div class="collection-progress-bar">
        <div class="collection-progress-fill" style="width:${pct}%"></div>
      </div>
      <div class="collection-pct">${unlockedCount}/${total} (${pct}%)</div>
    `;
    body.appendChild(summary);

    if (unclaimed > 0) {
      const claimAllBtn = document.createElement('button');
      claimAllBtn.type = 'button';
      claimAllBtn.className = 'decor-action-btn';
      claimAllBtn.style.width = '100%';
      claimAllBtn.style.marginBottom = '10px';
      claimAllBtn.textContent = `🎁 Claim All ${unclaimed} Rewards!`;
      claimAllBtn.addEventListener('click', () => {
        const gained = achievementTracker.claimAllRewards();
        if (gained > 0) {
          audioManager.playSfx('win');
          this.callbacks?.onTokensChanged?.();
          this.render();
        }
      });
      body.appendChild(claimAllBtn);
    }

    // Category filter pills
    const pills = document.createElement('div');
    pills.className = 'room-spot-pills';
    const allPill = document.createElement('button');
    allPill.type = 'button';
    allPill.className = `room-spot-pill ${this.activeCat === 'all' ? 'active' : ''}`;
    allPill.textContent = 'All';
    allPill.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.activeCat = 'all';
      this.render();
    });
    pills.appendChild(allPill);

    for (const cat of ACHIEVEMENT_CATEGORIES) {
      const p = document.createElement('button');
      p.type = 'button';
      p.className = `room-spot-pill ${this.activeCat === cat.id ? 'active' : ''}`;
      p.textContent = `${cat.icon} ${cat.label}`;
      p.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.activeCat = cat.id;
        this.render();
      });
      pills.appendChild(p);
    }
    body.appendChild(pills);

    const filtered =
      this.activeCat === 'all'
        ? ACHIEVEMENTS_CATALOG
        : ACHIEVEMENTS_CATALOG.filter((a) => a.category === this.activeCat);

    for (const ach of filtered) {
      const val = Math.min(ach.target, data.stats[ach.statKey] ?? 0);
      const unlocked = Boolean(data.unlockedAt[ach.id]);
      const claimed = data.claimedIds.includes(ach.id);
      const barPct = Math.round((val / ach.target) * 100);

      const card = document.createElement('div');
      card.className = 'family-section';
      card.style.borderColor = unlocked ? '#2ec98b' : '#f0dac9';
      card.style.background = unlocked ? '#f3fff9' : '#fffdf9';
      card.innerHTML = `
        <div class="family-header">
          <span class="family-name">${ach.icon} ${ach.title}</span>
          <span class="family-badge">${claimed ? '✓ Claimed' : `★ +${ach.rewardTokens}`}</span>
        </div>
        <p class="plush-detail-desc" style="margin-bottom:6px;">${ach.description}</p>
        <div style="display:flex;align-items:center;gap:8px;">
          <div class="collection-progress-bar" style="height:10px;">
            <div class="collection-progress-fill" style="width:${barPct}%"></div>
          </div>
          <span style="font-family:LilitaOne,cursive;font-size:12px;color:#6b4335;">${val}/${ach.target}</span>
        </div>
      `;

      if (unlocked && !claimed) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'decor-action-btn';
        btn.style.width = '100%';
        btn.style.marginTop = '6px';
        btn.textContent = `🎁 Claim +${ach.rewardTokens} ★ Tokens`;
        btn.addEventListener('click', () => {
          const res = achievementTracker.claimReward(ach.id);
          if (res.ok) {
            audioManager.playSfx('unlock');
            this.callbacks?.onTokensChanged?.();
            this.render();
          }
        });
        card.appendChild(btn);
      }

      body.appendChild(card);
    }
  }
}

export const achievementsModal = new AchievementsModalController();
