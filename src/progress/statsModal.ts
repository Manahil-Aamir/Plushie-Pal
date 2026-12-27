import { audioManager } from '../audio';
import { saveManager } from '../platform';
import {
  GAME_MODES_ORDER,
  GAME_MODE_LABELS,
  computeChapterStats,
  computeOverallWinRate,
  getFewestMovesRecords,
  getRecentChartSeries,
  statsStore
} from './statsStore';
import { RecentChartPoint } from './types';

export interface StatsModalCallbacks {
  onOpenLevelMap?: () => void;
}

type StatsTab = 'overview' | 'chapters' | 'records';

function buildRecentGamesChartSvg(points: RecentChartPoint[]): string {
  const width = 360;
  const height = 112;
  const padX = 14;
  const padTop = 18;
  const padBottom = 22;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;
  const maxMoves = Math.max(10, ...points.map((p) => p.movesUsed));
  const slotW = chartW / Math.max(1, points.length);
  const barW = Math.max(10, Math.min(22, slotW - 6));

  let bars = '';
  const sparkCoords: string[] = [];

  points.forEach((pt, idx) => {
    const cx = padX + idx * slotW + slotW / 2;
    const barH = Math.max(6, Math.round((pt.movesUsed / maxMoves) * chartH));
    const y = padTop + chartH - barH;
    const fill = pt.won ? '#2ec98b' : '#ff7b7b';
    const stroke = pt.won ? '#168557' : '#c93b4b';
    bars += `
      <rect x="${(cx - barW / 2).toFixed(1)}" y="${y}" width="${barW.toFixed(1)}" height="${barH}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.5" />
      <text x="${cx.toFixed(1)}" y="${height - 6}" text-anchor="middle" font-size="9" fill="#6b4335" font-family="VarelaRound, sans-serif">${pt.label}</text>
      <text x="${cx.toFixed(1)}" y="${Math.max(11, y - 4)}" text-anchor="middle" font-size="9" fill="#4a2545" font-weight="bold" font-family="VarelaRound, sans-serif">${pt.movesUsed}</text>
    `;
    const starY = padTop + chartH - Math.round((pt.stars / 3) * (chartH * 0.82));
    sparkCoords.push(`${cx.toFixed(1)},${starY}`);
  });

  const sparkLine =
    sparkCoords.length >= 2
      ? `<polyline points="${sparkCoords.join(' ')}" fill="none" stroke="#ffb800" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.88" />`
      : '';

  return `
    <svg viewBox="0 0 ${width} ${height}" class="stats-chart-svg" role="img" aria-label="Recent games moves and stars chart">
      <line x1="${padX}" y1="${padTop + chartH}" x2="${width - padX}" y2="${padTop + chartH}" stroke="#e2c6d4" stroke-width="1.5" />
      ${bars}
      ${sparkLine}
    </svg>
  `;
}

class StatsModalController {
  private callbacks: StatsModalCallbacks | null = null;
  private backdropId = 'stats-backdrop';
  private activeTab: StatsTab = 'overview';
  private confirmingReset = false;

  init(callbacks: StatsModalCallbacks): void {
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
    backdrop.setAttribute('aria-label', 'Player Statistics');
    backdrop.innerHTML = `
      <div class="cozy-modal progress-modal">
        <div class="cozy-modal-header progress-stats-header">
          <h2 class="cozy-modal-title">📊 Statistics</h2>
          <div class="cozy-header-right">
            <button id="stats-open-map-btn" type="button" class="progress-header-pill" aria-label="Open Level Map">🗺️ Map</button>
            <button id="stats-close" class="cozy-close-btn" aria-label="Close Statistics">✕</button>
          </div>
        </div>
        <div id="stats-body" class="cozy-modal-body progress-modal-body"></div>
      </div>
    `;
    overlay.appendChild(backdrop);

    backdrop.querySelector('#stats-close')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.close();
    });
    backdrop.querySelector('#stats-open-map-btn')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.close();
      this.callbacks?.onOpenLevelMap?.();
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

  open(tab?: StatsTab): void {
    this.ensureDom();
    if (tab) this.activeTab = tab;
    this.confirmingReset = false;
    this.render();
    document.getElementById(this.backdropId)?.classList.add('open');
  }

  close(): void {
    this.confirmingReset = false;
    document.getElementById(this.backdropId)?.classList.remove('open');
  }

  private render(): void {
    const body = document.getElementById('stats-body');
    if (!body) return;
    body.innerHTML = '';

    const stats = statsStore.getData();
    const save = saveManager.getData();
    const winRate = computeOverallWinRate(stats);

    // 1. Headline KPI Cards
    const kpiGrid = document.createElement('div');
    kpiGrid.className = 'stats-kpi-grid';
    kpiGrid.innerHTML = `
      <div class="stats-kpi-card">
        <div class="stats-kpi-val">${stats.totalGamesPlayed}</div>
        <div class="stats-kpi-label">Games Played</div>
      </div>
      <div class="stats-kpi-card mint">
        <div class="stats-kpi-val">${winRate}%</div>
        <div class="stats-kpi-label">Win Rate (${stats.totalWins}W)</div>
      </div>
      <div class="stats-kpi-card gold">
        <div class="stats-kpi-val">🔥 ${stats.bestWinStreak}</div>
        <div class="stats-kpi-label">Best Streak (Now ${stats.currentWinStreak})</div>
      </div>
      <div class="stats-kpi-card lavender">
        <div class="stats-kpi-val">${stats.totalMerges}</div>
        <div class="stats-kpi-label">Merges (Max ${stats.bestCombo}×)</div>
      </div>
    `;
    body.appendChild(kpiGrid);

    // 2. Section Tabs
    const tabs = document.createElement('div');
    tabs.className = 'room-tabs stats-tabs';
    const tabDefs: { id: StatsTab; label: string }[] = [
      { id: 'overview', label: 'Modes & Recent' },
      { id: 'chapters', label: 'By Chapter' },
      { id: 'records', label: 'Records' }
    ];
    for (const t of tabDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `room-tab-btn ${this.activeTab === t.id ? 'active' : ''}`;
      btn.dataset.statsTab = t.id;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.activeTab = t.id;
        this.render();
      });
      tabs.appendChild(btn);
    }
    body.appendChild(tabs);

    // 3. Active Tab Content
    if (this.activeTab === 'overview') {
      this.renderOverviewTab(body);
    } else if (this.activeTab === 'chapters') {
      this.renderChaptersTab(body);
    } else {
      this.renderRecordsTab(body);
    }

    // 4. Reset Statistics Section with Inline Confirmation
    const resetBox = document.createElement('div');
    resetBox.className = 'stats-reset-box';

    if (!this.confirmingReset) {
      const resetBtn = document.createElement('button');
      resetBtn.id = 'stats-reset-btn';
      resetBtn.type = 'button';
      resetBtn.className = 'stats-reset-btn';
      resetBtn.textContent = '🗑️ Reset Statistics';
      resetBtn.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.confirmingReset = true;
        this.render();
      });
      resetBox.appendChild(resetBtn);
    } else {
      resetBox.classList.add('confirming');
      const warn = document.createElement('p');
      warn.className = 'stats-reset-warn';
      warn.textContent =
        'Reset all game history, streaks, and move records? Your unlocked levels and stars will stay safe.';
      resetBox.appendChild(warn);

      const row = document.createElement('div');
      row.className = 'stats-reset-actions';

      const cancelBtn = document.createElement('button');
      cancelBtn.id = 'stats-reset-cancel';
      cancelBtn.type = 'button';
      cancelBtn.className = 'decor-action-btn owned';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.confirmingReset = false;
        this.render();
      });

      const confirmBtn = document.createElement('button');
      confirmBtn.id = 'stats-reset-confirm';
      confirmBtn.type = 'button';
      confirmBtn.className = 'stats-reset-confirm-btn';
      confirmBtn.textContent = 'Yes, Reset Stats';
      confirmBtn.addEventListener('click', () => {
        audioManager.playSfx('click');
        statsStore.resetStats();
        this.confirmingReset = false;
        this.render();
      });

      row.appendChild(cancelBtn);
      row.appendChild(confirmBtn);
      resetBox.appendChild(row);
    }

    // Subtle footer summarizing save progress
    const totalStars = Object.values(save.levelStars).reduce((a, b) => a + b, 0);
    const foot = document.createElement('div');
    foot.className = 'stats-save-foot';
    foot.textContent = `Campaign Progress: Lv.${save.currentLevel} • ★ ${totalStars} Stars Earned`;
    body.appendChild(foot);
    body.appendChild(resetBox);
  }

  private renderOverviewTab(container: HTMLElement): void {
    const stats = statsStore.getData();

    // Totals by Game Mode
    const modeCard = document.createElement('div');
    modeCard.className = 'family-section';
    modeCard.innerHTML = `<div class="family-header"><span class="family-name">🎮 Totals by Game Mode</span></div>`;

    for (const mode of GAME_MODES_ORDER) {
      const meta = GAME_MODE_LABELS[mode];
      const bucket = stats.byMode[mode];
      const rate = bucket.gamesPlayed > 0 ? Math.round((bucket.wins / bucket.gamesPlayed) * 100) : 0;

      const row = document.createElement('div');
      row.className = 'stats-mode-row';
      row.innerHTML = `
        <div class="stats-mode-top">
          <span class="stats-mode-name">${meta.icon} ${meta.label}</span>
          <span class="stats-mode-nums">${bucket.wins}W / ${bucket.gamesPlayed}G (${rate}%)</span>
        </div>
        <div class="stats-bar-track">
          <div class="stats-bar-fill" style="width:${rate}%;background:${meta.color};"></div>
        </div>
        <div class="stats-mode-sub">
          <span>Merges: ${bucket.totalMerges}</span>
          <span>Moves: ${bucket.totalMoves}</span>
          <span>${mode === 'endless' ? `Best Score: ${bucket.bestScore}` : `Best Moves: ${bucket.bestMoves ?? '—'}`}</span>
        </div>
      `;
      modeCard.appendChild(row);
    }
    container.appendChild(modeCard);

    // Recent Games Chart + List
    const recentCard = document.createElement('div');
    recentCard.className = 'family-section';
    recentCard.innerHTML = `
      <div class="family-header">
        <span class="family-name">📈 Recent Games</span>
        <span class="family-badge">Last ${Math.min(12, stats.recentGames.length)}</span>
      </div>
    `;

    const chartPoints = getRecentChartSeries(stats, 12);
    if (chartPoints.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'stats-empty-msg';
      empty.textContent = 'Play a level or challenge mode to see your recent game chart and history here!';
      recentCard.appendChild(empty);
    } else {
      const legend = document.createElement('div');
      legend.className = 'stats-chart-legend';
      legend.innerHTML = `
        <span><i class="legend-dot win"></i> Win (moves)</span>
        <span><i class="legend-dot loss"></i> Loss</span>
        <span><i class="legend-line"></i> Stars</span>
      `;
      recentCard.appendChild(legend);

      const chartWrap = document.createElement('div');
      chartWrap.className = 'stats-chart-wrap';
      chartWrap.innerHTML = buildRecentGamesChartSvg(chartPoints);
      recentCard.appendChild(chartWrap);

      const list = document.createElement('div');
      list.className = 'stats-recent-list';
      for (const g of stats.recentGames.slice(0, 8)) {
        const meta = GAME_MODE_LABELS[g.mode];
        const item = document.createElement('div');
        item.className = `stats-recent-item ${g.won ? 'win' : 'loss'}`;
        const starsStr = g.won && g.stars > 0 ? '★'.repeat(g.stars) : g.won ? '✓' : '✕';
        item.innerHTML = `
          <span class="stats-recent-badge">${meta.icon}</span>
          <span class="stats-recent-label">${g.label}</span>
          <span class="stats-recent-meta">${g.movesUsed}/${g.maxMoves}m</span>
          <span class="stats-recent-outcome ${g.won ? 'win' : 'loss'}">${starsStr}</span>
        `;
        list.appendChild(item);
      }
      recentCard.appendChild(list);
    }
    container.appendChild(recentCard);
  }

  private renderChaptersTab(container: HTMLElement): void {
    const stats = statsStore.getData();
    const save = saveManager.getData();
    const chapters = computeChapterStats(stats, save);

    const card = document.createElement('div');
    card.className = 'family-section';
    card.innerHTML = `<div class="family-header"><span class="family-name">📚 Totals by Chapter</span></div>`;

    for (const ch of chapters) {
      const pct = Math.round((ch.completedLevels / Math.max(1, ch.totalLevels)) * 100);
      const row = document.createElement('div');
      row.className = 'stats-chapter-row';
      row.innerHTML = `
        <div class="stats-mode-top">
          <span class="stats-mode-name">${ch.motif} Ch.${ch.chapter}: ${ch.title}</span>
          <span class="stats-mode-nums">★ ${ch.earnedStars}/${ch.maxStars}</span>
        </div>
        <div class="stats-bar-track">
          <div class="stats-bar-fill" style="width:${pct}%;background:#ff5c93;"></div>
        </div>
        <div class="stats-mode-sub">
          <span>Cleared: ${ch.completedLevels}/${ch.totalLevels}</span>
          <span>Games: ${ch.gamesPlayed} (${ch.wins}W)</span>
          <span>Merges: ${ch.totalMerges}</span>
        </div>
      `;
      card.appendChild(row);
    }
    container.appendChild(card);
  }

  private renderRecordsTab(container: HTMLElement): void {
    const stats = statsStore.getData();
    const save = saveManager.getData();
    const totalStars = Object.values(save.levelStars).reduce((a, b) => a + b, 0);
    const threeStarCount = Object.values(save.levelStars).filter((s) => s >= 3).length;

    const highlights = document.createElement('div');
    highlights.className = 'family-section';
    highlights.innerHTML = `
      <div class="family-header"><span class="family-name">🏆 Personal Records</span></div>
      <div class="stats-records-grid">
        <div class="stats-record-tile">
          <span class="stats-record-label">Best Win Streak</span>
          <span class="stats-record-val">🔥 ${stats.bestWinStreak}</span>
        </div>
        <div class="stats-record-tile">
          <span class="stats-record-label">Current Streak</span>
          <span class="stats-record-val">✨ ${stats.currentWinStreak}</span>
        </div>
        <div class="stats-record-tile">
          <span class="stats-record-label">Best Merge Combo</span>
          <span class="stats-record-val">⚡ ${stats.bestCombo}×</span>
        </div>
        <div class="stats-record-tile">
          <span class="stats-record-label">3-Star Levels</span>
          <span class="stats-record-val">★ ${threeStarCount} (${totalStars}★)</span>
        </div>
      </div>
    `;
    container.appendChild(highlights);

    const fewestCard = document.createElement('div');
    fewestCard.className = 'family-section';
    fewestCard.innerHTML = `<div class="family-header"><span class="family-name">⚡ Fewest Moves per Level</span></div>`;

    const records = getFewestMovesRecords(stats, save, 25);
    if (records.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'stats-empty-msg';
      empty.textContent = 'Complete campaign levels to record your fewest-moves personal bests!';
      fewestCard.appendChild(empty);
    } else {
      const list = document.createElement('div');
      list.className = 'stats-fewest-list';
      for (const rec of records) {
        const row = document.createElement('div');
        row.className = 'stats-fewest-row';
        const starStr = rec.stars > 0 ? '★'.repeat(rec.stars) : '☆';
        row.innerHTML = `
          <span class="stats-fewest-lv">Lv.${rec.level}</span>
          <span class="stats-fewest-title">${rec.title}</span>
          <span class="stats-fewest-moves">${rec.fewestMoves}/${rec.maxMoves}m</span>
          <span class="stats-fewest-stars">${starStr}</span>
        `;
        list.appendChild(row);
      }
      fewestCard.appendChild(list);
    }
    container.appendChild(fewestCard);
  }
}

export const statsModal = new StatsModalController();
