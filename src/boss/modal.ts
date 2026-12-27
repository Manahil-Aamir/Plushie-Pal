import { audioManager } from '../audio';
import { BASKET_KIND_META } from '../baskets';
import { BOSS_CHALLENGES } from './bosses';
import { loadBossProgress } from './engine';

export interface BossModalCallbacks {
  onPlayBoss: (bossId: string) => void;
}

class BossModalController {
  private callbacks: BossModalCallbacks | null = null;
  private backdropId = 'boss-backdrop';

  init(callbacks: BossModalCallbacks): void {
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
    backdrop.setAttribute('aria-label', 'Boss Challenges');
    backdrop.innerHTML = `
      <div class="cozy-modal">
        <div class="cozy-modal-header" style="background:linear-gradient(180deg,#ff6f91 0%,#d6336c 100%);">
          <h2 class="cozy-modal-title">👑 Boss Challenges</h2>
          <button id="boss-close" class="cozy-close-btn" aria-label="Close Boss Challenges">✕</button>
        </div>
        <div id="boss-body" class="cozy-modal-body"></div>
      </div>
    `;
    overlay.appendChild(backdrop);

    backdrop.querySelector('#boss-close')?.addEventListener('click', () => {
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
    const body = document.getElementById('boss-body');
    if (!body) return;

    const progress = loadBossProgress();
    body.innerHTML = '';

    const summary = document.createElement('div');
    summary.className = 'collection-summary';
    const pct = Math.round((progress.defeatedIds.length / BOSS_CHALLENGES.length) * 100);
    summary.innerHTML = `
      <div class="collection-progress-bar">
        <div class="collection-progress-fill" style="width:${pct}%"></div>
      </div>
      <div class="collection-pct">${progress.defeatedIds.length}/${BOSS_CHALLENGES.length} Defeated</div>
    `;
    body.appendChild(summary);

    for (const boss of BOSS_CHALLENGES) {
      const defeated = progress.defeatedIds.includes(boss.id);
      const stars = progress.bestStars[boss.id] ?? 0;

      const card = document.createElement('div');
      card.className = 'family-section';
      card.style.borderColor = boss.accentColor;

      const hazardTags = boss.specialBaskets
        .map((sb) => {
          const meta = BASKET_KIND_META[sb.kind];
          return `<span class="family-ability-tag">${meta.icon} ${meta.shortLabel}</span>`;
        })
        .join('');

      const starStr = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆';

      card.innerHTML = `
        <div class="family-header">
          <span class="family-name">${boss.icon} ${boss.name} — ${boss.title}</span>
          <span class="family-badge">${defeated ? `✓ ${starStr}` : boss.difficulty}</span>
        </div>
        <p class="plush-detail-desc" style="margin-bottom:8px;">${boss.description}</p>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;">
          <span class="family-ability-tag unlocked">${boss.phases.length} Phases</span>
          <span class="family-ability-tag">★ +${boss.rewardTokens} Tokens</span>
          ${hazardTags}
        </div>
      `;

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'decor-action-btn';
      playBtn.style.width = '100%';
      playBtn.textContent = defeated ? `⚔️ Rematch ${boss.name}` : `⚔️ Challenge ${boss.name}`;
      playBtn.addEventListener('click', () => {
        audioManager.unlockAndPlayBgm();
        audioManager.playSfx('click');
        this.close();
        this.callbacks?.onPlayBoss(boss.id);
      });

      card.appendChild(playBtn);
      body.appendChild(card);
    }
  }
}

export const bossModal = new BossModalController();
