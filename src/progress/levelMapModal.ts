import { audioManager } from '../audio';
import { CHAPTERS } from '../data/levels';
import { saveManager } from '../platform';
import { getChapterForLevel, getChapterTheme } from './chapterThemes';
import {
  buildLevelPreview,
  buildSmoothSegmentPath,
  computeAllChaptersProgress,
  computeChapterPathPoints,
  computeOverallMapSummary
} from './mapLogic';
import { statsStore } from './statsStore';
import { ChapterTheme } from './types';

export interface LevelMapModalCallbacks {
  onSelectLevel: (levelNum: number) => void;
  onOpenStats?: () => void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAP_VIEW_W = 420;
const MAP_VIEW_H = 210;

function buildTerrainDecorSvg(theme: ChapterTheme): string {
  switch (theme.terrainPattern) {
    case 'clouds':
      return `
        <g opacity="0.55" fill="#ffffff">
          <ellipse cx="64" cy="40" rx="28" ry="12" />
          <ellipse cx="82" cy="36" rx="20" ry="10" />
          <ellipse cx="344" cy="44" rx="30" ry="13" />
          <ellipse cx="364" cy="40" rx="18" ry="9" />
          <ellipse cx="212" cy="182" rx="34" ry="11" />
        </g>`;
    case 'snow':
      return `
        <g opacity="0.72" fill="#ffffff">
          <circle cx="48" cy="34" r="4" />
          <circle cx="132" cy="24" r="3" />
          <circle cx="242" cy="32" r="4.5" />
          <circle cx="358" cy="28" r="3.5" />
          <circle cx="88" cy="178" r="3.5" />
          <circle cx="298" cy="176" r="4" />
          <circle cx="384" cy="154" r="3" />
        </g>`;
    case 'stars':
      return `
        <g opacity="0.55" fill="${theme.accent}">
          <circle cx="46" cy="30" r="3.2" />
          <circle cx="154" cy="26" r="2.5" />
          <circle cx="268" cy="28" r="3.6" />
          <circle cx="372" cy="36" r="2.8" />
          <circle cx="76" cy="180" r="3" />
          <circle cx="332" cy="178" r="3.4" />
        </g>`;
    case 'ribbon':
      return `
        <g opacity="0.28" stroke="${theme.border}" stroke-width="2" stroke-dasharray="6 6" fill="none">
          <path d="M 14 24 Q 210 4 406 24" />
          <path d="M 14 188 Q 210 206 406 188" />
        </g>`;
    case 'workshop':
      return `
        <g opacity="0.22" stroke="${theme.border}" stroke-width="2" fill="none">
          <rect x="16" y="14" width="388" height="182" rx="18" stroke-dasharray="10 6" />
        </g>`;
    case 'party':
    case 'castle':
      return `
        <g opacity="0.45">
          <circle cx="52" cy="30" r="5" fill="#ffd23f" />
          <circle cx="164" cy="24" r="4" fill="#ff5c93" />
          <circle cx="276" cy="26" r="5" fill="#2ec98b" />
          <circle cx="372" cy="34" r="4.5" fill="#8f5ce6" />
          <circle cx="110" cy="182" r="4" fill="#ff5c93" />
          <circle cx="316" cy="180" r="5" fill="#ffd23f" />
        </g>`;
    default:
      return `
        <g opacity="0.32" fill="${theme.border}">
          <circle cx="54" cy="172" r="14" />
          <circle cx="74" cy="178" r="10" />
          <circle cx="352" cy="174" r="15" />
          <circle cx="372" cy="178" r="10" />
          <circle cx="212" cy="26" r="9" />
        </g>`;
  }
}

class LevelMapModalController {
  private callbacks: LevelMapModalCallbacks | null = null;
  private backdropId = 'level-map-backdrop';
  private activeChapter = 1;
  private selectedLevel = 1;

  init(callbacks: LevelMapModalCallbacks): void {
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
    backdrop.setAttribute('aria-label', 'Adventure Level Map');
    backdrop.innerHTML = `
      <div class="cozy-modal progress-modal">
        <div class="cozy-modal-header progress-map-header">
          <h2 class="cozy-modal-title">🗺️ Adventure Map</h2>
          <div class="cozy-header-right">
            <button id="map-open-stats-btn" type="button" class="progress-header-pill" aria-label="Open Statistics">📊 Stats</button>
            <button id="level-map-close" class="cozy-close-btn" aria-label="Close Adventure Map">✕</button>
          </div>
        </div>
        <div id="level-map-body" class="cozy-modal-body progress-modal-body"></div>
      </div>
    `;
    overlay.appendChild(backdrop);

    backdrop.querySelector('#level-map-close')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.close();
    });
    backdrop.querySelector('#map-open-stats-btn')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.close();
      this.callbacks?.onOpenStats?.();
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

  open(focusLevel?: number): void {
    this.ensureDom();
    const save = saveManager.getData();
    const targetLevel = focusLevel ?? save.currentLevel;
    this.selectedLevel = Math.max(1, Math.min(100, targetLevel));
    this.activeChapter = getChapterForLevel(this.selectedLevel).chapter;
    this.render();
    document.getElementById(this.backdropId)?.classList.add('open');
    this.scrollActiveChapterPillIntoView();
  }

  close(): void {
    document.getElementById(this.backdropId)?.classList.remove('open');
  }

  jumpToCurrentLevel(): void {
    const save = saveManager.getData();
    this.selectedLevel = save.currentLevel;
    this.activeChapter = getChapterForLevel(save.currentLevel).chapter;
    this.render();
    this.scrollActiveChapterPillIntoView();
  }

  private scrollActiveChapterPillIntoView(): void {
    const strip = document.getElementById('map-chapter-strip');
    const activePill = strip?.querySelector('.map-chapter-pill.active') as HTMLElement | null;
    activePill?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  private render(): void {
    const body = document.getElementById('level-map-body');
    if (!body) return;
    body.innerHTML = '';

    const save = saveManager.getData();
    const stats = statsStore.getData();
    const overall = computeOverallMapSummary(save);
    const allChapters = computeAllChaptersProgress(save);
    const chapterMeta = CHAPTERS[this.activeChapter - 1] ?? CHAPTERS[0];
    const chapterProg = allChapters[this.activeChapter - 1] ?? allChapters[0];
    const theme = getChapterTheme(chapterMeta.chapter);

    // 1. Top Adventure Summary + Jump to Current Button
    const topBar = document.createElement('div');
    topBar.className = 'map-top-bar';
    topBar.innerHTML = `
      <div class="map-overall-badges">
        <span class="map-stat-chip">🏁 ${overall.completedLevels}/${overall.totalLevels} Cleared</span>
        <span class="map-stat-chip stars">★ ${overall.earnedStars}/${overall.maxStars}</span>
      </div>
    `;
    const jumpBtn = document.createElement('button');
    jumpBtn.id = 'map-jump-current-btn';
    jumpBtn.type = 'button';
    jumpBtn.className = 'map-jump-btn';
    jumpBtn.textContent = `📍 Current (Lv.${overall.currentLevel})`;
    jumpBtn.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.jumpToCurrentLevel();
    });
    topBar.appendChild(jumpBtn);
    body.appendChild(topBar);

    // 2. Scrollable Chapter Selector Strip
    const strip = document.createElement('div');
    strip.id = 'map-chapter-strip';
    strip.className = 'map-chapter-strip';
    strip.setAttribute('role', 'tablist');
    strip.setAttribute('aria-label', 'Chapters');

    for (const ch of allChapters) {
      const chTheme = getChapterTheme(ch.chapter);
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'map-chapter-pill';
      if (ch.chapter === this.activeChapter) pill.classList.add('active');
      if (ch.isCurrentChapter) pill.classList.add('has-current');
      if (!ch.isUnlocked) pill.classList.add('locked');
      pill.style.setProperty('--ch-accent', chTheme.accent);
      pill.style.setProperty('--ch-bg', chTheme.badgeBg);
      pill.setAttribute('role', 'tab');
      pill.setAttribute('aria-selected', String(ch.chapter === this.activeChapter));
      pill.innerHTML = `
        <span class="map-ch-pill-top">${chTheme.motif} Ch.${ch.chapter}</span>
        <span class="map-ch-pill-sub">${ch.isUnlocked ? `★ ${ch.earnedStars}/${ch.maxStars}` : '🔒'}</span>
      `;
      pill.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.activeChapter = ch.chapter;
        const defaultLv =
          save.currentLevel >= ch.startLevel && save.currentLevel <= ch.endLevel
            ? save.currentLevel
            : ch.startLevel;
        this.selectedLevel = defaultLv;
        this.render();
      });
      strip.appendChild(pill);
    }
    body.appendChild(strip);

    // 3. Active Chapter Progress Header + Drawn SVG Winding Path Board
    const board = document.createElement('div');
    board.className = 'map-chapter-board';
    board.style.background = `linear-gradient(160deg, ${theme.bgStart} 0%, ${theme.bgEnd} 100%)`;
    board.style.borderColor = theme.border;

    const chHead = document.createElement('div');
    chHead.className = 'map-chapter-board-head';
    chHead.innerHTML = `
      <div>
        <div class="map-chapter-heading" style="color:${theme.badgeText};">
          ${theme.motif} Chapter ${chapterMeta.chapter}: ${chapterMeta.title}
        </div>
        <div class="map-chapter-tagline">${theme.tagline} • Levels ${chapterMeta.startLevel}–${chapterMeta.endLevel}</div>
      </div>
      <div class="map-chapter-progress-pill" style="background:${theme.badgeBg};color:${theme.badgeText};border-color:${theme.border};">
        ${chapterProg.completedLevels}/${chapterProg.totalLevels} • ★ ${chapterProg.earnedStars}/${chapterProg.maxStars}
      </div>
    `;
    board.appendChild(chHead);

    const progBar = document.createElement('div');
    progBar.className = 'map-chapter-progress-bar';
    progBar.innerHTML = `<div class="map-chapter-progress-fill" style="width:${chapterProg.completionPct}%;background:${theme.accent};"></div>`;
    board.appendChild(progBar);

    // Drawn Path Canvas (SVG + interactive HTML nodes overlaid in exact percentage coords)
    const stage = document.createElement('div');
    stage.className = 'map-path-stage';

    const points = computeChapterPathPoints(
      chapterMeta.startLevel,
      chapterMeta.endLevel,
      MAP_VIEW_W,
      MAP_VIEW_H,
      chapterMeta.chapter
    );

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${MAP_VIEW_W} ${MAP_VIEW_H}`);
    svg.setAttribute('class', 'map-path-svg');
    svg.setAttribute('aria-hidden', 'true');

    let segmentsHtml = buildTerrainDecorSvg(theme);
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const d = buildSmoothSegmentPath(a, b);
      const segUnlocked = b.level <= save.highestUnlockedLevel;
      const segDone = (save.levelStars[a.level] ?? 0) > 0 && segUnlocked;

      // Soft outer halo / cushion stroke
      segmentsHtml += `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round" opacity="0.82" />`;
      // Inner themed stitched road
      segmentsHtml += `<path d="${d}" fill="none" stroke="${
        segDone ? theme.pathColor : theme.pathPending
      }" stroke-width="${segDone ? 7 : 5}" stroke-linecap="round" ${
        segDone ? '' : 'stroke-dasharray="8 8"'
      } />`;
      if (segDone) {
        segmentsHtml += `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 9" opacity="0.7" />`;
      }
    }
    svg.innerHTML = segmentsHtml;
    stage.appendChild(svg);

    for (const pt of points) {
      const unlocked = pt.level <= save.highestUnlockedLevel;
      const stars = save.levelStars[pt.level] ?? 0;
      const isCurrent = pt.level === save.currentLevel;
      const isSelected = pt.level === this.selectedLevel;

      const nodeBtn = document.createElement('button');
      nodeBtn.type = 'button';
      nodeBtn.className = 'map-level-node';
      nodeBtn.dataset.level = String(pt.level);
      if (!unlocked) nodeBtn.classList.add('locked');
      if (stars > 0) nodeBtn.classList.add('completed');
      if (isCurrent) nodeBtn.classList.add('current');
      if (isSelected) nodeBtn.classList.add('selected');

      nodeBtn.style.left = `${(pt.x / MAP_VIEW_W) * 100}%`;
      nodeBtn.style.top = `${(pt.y / MAP_VIEW_H) * 100}%`;
      if (unlocked) {
        nodeBtn.style.background = stars > 0 ? theme.nodeDoneFill : theme.nodeFill;
        nodeBtn.style.borderColor = stars > 0 ? theme.nodeDoneBorder : theme.nodeBorder;
      }

      const starText = unlocked
        ? stars > 0
          ? '★'.repeat(stars) + '☆'.repeat(3 - stars)
          : '☆☆☆'
        : '🔒';

      nodeBtn.setAttribute(
        'aria-label',
        unlocked ? `Level ${pt.level}, ${stars} stars` : `Level ${pt.level}, locked`
      );
      nodeBtn.innerHTML = `
        <span class="map-node-num">${pt.level}</span>
        <span class="map-node-stars">${starText}</span>
      `;

      nodeBtn.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.selectedLevel = pt.level;
        this.render();
      });
      stage.appendChild(nodeBtn);
    }

    board.appendChild(stage);
    body.appendChild(board);

    // 4. Tapped Level Preview Card
    const preview = buildLevelPreview(this.selectedLevel, save, stats);
    if (preview) {
      const card = document.createElement('div');
      card.id = 'map-level-preview';
      card.className = 'map-preview-card';
      card.style.borderColor = preview.theme.border;

      const starRow =
        preview.bestStars > 0
          ? '★'.repeat(preview.bestStars) + '☆'.repeat(3 - preview.bestStars)
          : '☆☆☆';

      const goalChipsHtml = preview.goalSummaries
        .map((g) => `<span class="map-preview-chip goal">🎯 ${g}</span>`)
        .join('');
      const specialHtml = preview.specialBasketSummaries
        .map((s) => `<span class="map-preview-chip special">${s}</span>`)
        .join('');

      const fewestText =
        preview.fewestMoves !== null ? `⚡ Best: ${preview.fewestMoves} moves` : '⚡ Best: —';

      card.innerHTML = `
        <div class="map-preview-top">
          <div>
            <div class="map-preview-title">Level ${preview.config.level}: ${preview.config.title}</div>
            <div class="map-preview-meta">
              <span>${preview.config.difficulty ?? 'Cozy'}</span>
              <span>•</span>
              <span>Move Limit: <strong>${preview.config.maxMoves}</strong></span>
              <span>•</span>
              <span>Reward: ★ ${preview.config.rewardTokens}</span>
            </div>
          </div>
          <div class="map-preview-stars-box">
            <div class="map-preview-stars">${starRow}</div>
            <div class="map-preview-best">${fewestText}</div>
          </div>
        </div>
        <div class="map-preview-goals">${goalChipsHtml}${specialHtml}</div>
        ${preview.config.hint ? `<p class="map-preview-hint">💡 ${preview.config.hint}</p>` : ''}
      `;

      const actionRow = document.createElement('div');
      actionRow.className = 'map-preview-actions';

      const playBtn = document.createElement('button');
      playBtn.id = 'map-preview-play-btn';
      playBtn.type = 'button';
      playBtn.className = 'map-play-btn';
      if (preview.unlocked) {
        playBtn.style.background = `linear-gradient(180deg, ${preview.theme.accent} 0%, ${preview.theme.nodeDoneBorder} 100%)`;
        playBtn.textContent = preview.completed
          ? `🔁 Replay Level ${preview.config.level}`
          : `▶ Play Level ${preview.config.level}`;
        playBtn.addEventListener('click', () => {
          audioManager.unlockAndPlayBgm();
          audioManager.playSfx('click');
          this.close();
          this.callbacks?.onSelectLevel(preview.config.level);
        });
      } else {
        playBtn.disabled = true;
        playBtn.classList.add('locked');
        playBtn.textContent = `🔒 Complete Level ${preview.config.level - 1} to Unlock`;
      }
      actionRow.appendChild(playBtn);
      card.appendChild(actionRow);
      body.appendChild(card);
    }
  }
}

export const levelMapModal = new LevelMapModalController();
