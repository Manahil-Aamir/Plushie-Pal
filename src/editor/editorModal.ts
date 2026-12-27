import { audioManager } from '../audio';
import { ALL_BASKET_KINDS, BASKET_KIND_META } from '../baskets';
import { EXTENDED_FAMILY_ORDER, PLUSHIE_FAMILIES } from '../data/plushies';
import { BasketKind, LevelConfig, PlushieFamilyId, PlushieStage } from '../types';
import { decodeShareCode, encodeShareCode } from './shareCode';
import { EDITOR_PRESETS } from './presets';
import { createStarterDraft, deleteCustomLevel, loadCustomLevels, saveCustomLevel } from './storage';
import { CustomLevelDraft, ValidationReport } from './types';
import { draftToLevelConfig, validateCustomLevelWithSolver } from './validation';

export interface EditorModalCallbacks {
  onPlaytest: (config: LevelConfig, customLevelId: string) => void;
  onLevelSaved?: () => void;
}

class EditorModalController {
  private callbacks: EditorModalCallbacks | null = null;
  private backdropId = 'editor-backdrop';
  private draft: CustomLevelDraft = createStarterDraft();
  private activeTab: 'baskets' | 'supply' | 'goals' | 'saved' = 'baskets';
  private selectedBasketIdx = 0;
  private lastReport: ValidationReport | null = null;
  private statusBanner = '';

  init(callbacks: EditorModalCallbacks): void {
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
    backdrop.setAttribute('aria-label', 'Cozy Level Editor');
    backdrop.innerHTML = `
      <div class="cozy-modal" style="width:min(520px,100%);max-height:min(92dvh,800px);">
        <div class="cozy-modal-header" style="background:linear-gradient(180deg,#52c4ff 0%,#2684d9 100%);">
          <h2 class="cozy-modal-title">🛠️ Level Editor</h2>
          <button id="editor-close" class="cozy-close-btn" aria-label="Close Level Editor">✕</button>
        </div>
        <div id="editor-body" class="cozy-modal-body"></div>
      </div>
    `;
    overlay.appendChild(backdrop);

    backdrop.querySelector('#editor-close')?.addEventListener('click', () => {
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

  private setStatus(msg: string): void {
    this.statusBanner = msg;
    this.render();
  }

  private render(): void {
    const body = document.getElementById('editor-body');
    if (!body) return;
    body.innerHTML = '';

    // Top Meta Controls (Title + Max Moves + Families)
    const metaBox = document.createElement('div');
    metaBox.className = 'family-section';
    metaBox.innerHTML = `
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
        <input id="ed-title-input" type="text" maxlength="36" value="${this.draft.title.replace(/"/g, '&quot;')}"
          placeholder="Level Title" style="flex:1;padding:8px 10px;border-radius:12px;border:2px solid #e2c0a9;font-family:LilitaOne,cursive;font-size:15px;color:#4a2545;" />
        <label style="font-family:LilitaOne,cursive;font-size:13px;color:#6b4335;white-space:nowrap;">
          Moves:
          <input id="ed-moves-input" type="number" min="3" max="60" value="${this.draft.maxMoves}"
            style="width:58px;padding:6px;border-radius:10px;border:2px solid #e2c0a9;font-family:LilitaOne,cursive;font-size:14px;text-align:center;" />
        </label>
      </div>
      <div style="font-size:12px;font-weight:bold;color:#7c5948;margin-bottom:5px;">Active Plushie Families (1–5):</div>
      <div id="ed-family-pills" style="display:flex;flex-wrap:wrap;gap:5px;"></div>
    `;
    body.appendChild(metaBox);

    metaBox.querySelector('#ed-title-input')?.addEventListener('input', (e) => {
      this.draft.title = (e.target as HTMLInputElement).value;
      this.lastReport = null;
    });
    metaBox.querySelector('#ed-moves-input')?.addEventListener('change', (e) => {
      const val = Number((e.target as HTMLInputElement).value);
      this.draft.maxMoves = Math.max(3, Math.min(60, Math.floor(val || 16)));
      this.lastReport = null;
      this.render();
    });

    const famPills = metaBox.querySelector('#ed-family-pills')!;
    for (const famId of EXTENDED_FAMILY_ORDER) {
      const fam = PLUSHIE_FAMILIES[famId];
      const active = this.draft.families.includes(famId);
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `room-spot-pill ${active ? 'active' : ''}`;
      pill.textContent = `${fam.colorblindSymbol ?? ''} ${fam.name}`;
      pill.addEventListener('click', () => {
        audioManager.playSfx('click');
        if (active) {
          if (this.draft.families.length > 1) {
            this.draft.families = this.draft.families.filter((f) => f !== famId);
          }
        } else if (this.draft.families.length < 5) {
          this.draft.families.push(famId);
        }
        this.lastReport = null;
        this.render();
      });
      famPills.appendChild(pill);
    }

    // Editor Tabs
    const tabs = document.createElement('div');
    tabs.className = 'room-tabs';
    tabs.style.marginBottom = '10px';
    const tabDefs: { id: typeof this.activeTab; label: string }[] = [
      { id: 'baskets', label: '🧺 Baskets' },
      { id: 'supply', label: `📦 Supply (${this.draft.supplyOrder.length})` },
      { id: 'goals', label: `🎯 Goals (${this.draft.objectives.length})` },
      { id: 'saved', label: '💾 Saved/Code' }
    ];
    for (const td of tabDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `room-tab-btn ${this.activeTab === td.id ? 'active' : ''}`;
      btn.style.fontSize = '12px';
      btn.style.padding = '4px 6px';
      btn.textContent = td.label;
      btn.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.activeTab = td.id;
        this.render();
      });
      tabs.appendChild(btn);
    }
    body.appendChild(tabs);

    // Tab Body
    if (this.activeTab === 'baskets') {
      this.renderBasketsTab(body);
    } else if (this.activeTab === 'supply') {
      this.renderSupplyTab(body);
    } else if (this.activeTab === 'goals') {
      this.renderGoalsTab(body);
    } else {
      this.renderSavedAndShareTab(body);
    }

    // Validation Report Banner
    if (this.lastReport) {
      const repBox = document.createElement('div');
      repBox.className = 'family-section';
      repBox.style.borderColor = this.lastReport.valid ? '#2ec98b' : '#ff4f8b';
      repBox.style.background = this.lastReport.valid ? '#effff7' : '#fff0f5';
      const solverLine = this.lastReport.solver?.ran
        ? this.lastReport.solver.solvable
          ? `<div style="font-family:LilitaOne,cursive;color:#166644;font-size:14px;">✓ Solver Verified Winnable in ${this.lastReport.solver.movesFound} moves! (${this.lastReport.solver.nodesExpanded} states, ${this.lastReport.solver.elapsedMs}ms)</div>`
          : `<div style="font-family:LilitaOne,cursive;color:#b81f5b;font-size:14px;">✕ Solver could not win within ${this.draft.maxMoves} moves.</div>`
        : '';
      const issuesHtml = this.lastReport.issues
        .map(
          (iss) =>
            `<div style="font-size:12px;color:${iss.severity === 'error' ? '#a61c46' : '#8a5000'};">• ${iss.message}</div>`
        )
        .join('');
      repBox.innerHTML = solverLine + issuesHtml;
      body.appendChild(repBox);
    }

    if (this.statusBanner) {
      const st = document.createElement('div');
      st.className = 'collection-summary';
      st.style.fontFamily = 'LilitaOne, cursive';
      st.style.fontSize = '13px';
      st.textContent = this.statusBanner;
      body.appendChild(st);
    }

    // Action Footer: Validate & Solve, Save, Playtest
    const footer = document.createElement('div');
    footer.style.display = 'grid';
    footer.style.gridTemplateColumns = '1fr 1fr 1fr';
    footer.style.gap = '8px';
    footer.style.marginTop = '8px';

    const valBtn = document.createElement('button');
    valBtn.type = 'button';
    valBtn.className = 'decor-action-btn';
    valBtn.textContent = '✓ Validate';
    valBtn.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.lastReport = validateCustomLevelWithSolver(this.draft);
      audioManager.playSfx(this.lastReport.valid ? 'unlock' : 'fail');
      this.render();
    });

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'decor-action-btn owned';
    saveBtn.textContent = '💾 Save';
    saveBtn.addEventListener('click', () => {
      audioManager.playSfx('unlock');
      saveCustomLevel(this.draft);
      this.callbacks?.onLevelSaved?.();
      this.setStatus(`Saved "${this.draft.title}" locally!`);
    });

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'decor-action-btn';
    playBtn.style.background = '#ff5c93';
    playBtn.style.borderColor = '#c72661';
    playBtn.style.color = '#ffffff';
    playBtn.textContent = '▶ Playtest';
    playBtn.addEventListener('click', () => {
      const check = validateCustomLevelWithSolver(this.draft, { maxNodes: 8000, timeBudgetMs: 450 });
      this.lastReport = check;
      if (check.issues.some((i) => i.severity === 'error' && i.field !== 'solver')) {
        audioManager.playSfx('fail');
        this.render();
        return;
      }
      audioManager.unlockAndPlayBgm();
      audioManager.playSfx('click');
      this.close();
      this.callbacks?.onPlaytest(draftToLevelConfig(this.draft), this.draft.id);
    });

    footer.appendChild(valBtn);
    footer.appendChild(saveBtn);
    footer.appendChild(playBtn);
    body.appendChild(footer);
  }

  private renderBasketsTab(body: HTMLElement): void {
    const picker = document.createElement('div');
    picker.className = 'room-spot-pills';
    this.draft.baskets.forEach((b, idx) => {
      const meta = BASKET_KIND_META[b.kind];
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `room-spot-pill ${this.selectedBasketIdx === idx ? 'active' : ''}`;
      pill.textContent = `#${idx + 1} ${meta.icon} (${b.items.length}/3)`;
      pill.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.selectedBasketIdx = idx;
        this.render();
      });
      picker.appendChild(pill);
    });
    body.appendChild(picker);

    const b = this.draft.baskets[this.selectedBasketIdx];
    if (!b) return;

    const panel = document.createElement('div');
    panel.className = 'family-section';
    panel.innerHTML = `<div class="family-name" style="margin-bottom:6px;">Basket #${this.selectedBasketIdx + 1} Type</div>`;

    const kindRow = document.createElement('div');
    kindRow.style.display = 'flex';
    kindRow.style.flexWrap = 'wrap';
    kindRow.style.gap = '5px';
    kindRow.style.marginBottom = '8px';

    for (const kind of ALL_BASKET_KINDS) {
      const meta = BASKET_KIND_META[kind];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `room-spot-pill ${b.kind === kind ? 'active' : ''}`;
      btn.textContent = `${meta.icon} ${meta.shortLabel}`;
      btn.addEventListener('click', () => {
        audioManager.playSfx('click');
        b.kind = kind as BasketKind;
        if (kind === 'locked') b.mergesToUnlock = b.mergesToUnlock ?? 2;
        if (kind === 'sleepy') b.sleepTurns = b.sleepTurns ?? 2;
        if (kind === 'icy') b.iceLayers = b.iceLayers ?? 1;
        if (kind === 'conveyor') b.conveyorDir = b.conveyorDir ?? 1;
        if (kind === 'golden') b.goldenBonus = b.goldenBonus ?? 12;
        this.lastReport = null;
        this.render();
      });
      kindRow.appendChild(btn);
    }
    panel.appendChild(kindRow);

    // Basket-specific numeric parameter
    if (b.kind === 'locked' || b.kind === 'sleepy' || b.kind === 'icy' || b.kind === 'conveyor' || b.kind === 'golden') {
      const paramRow = document.createElement('div');
      paramRow.style.marginBottom = '8px';
      paramRow.style.fontSize = '13px';
      if (b.kind === 'conveyor') {
        const dirBtn = document.createElement('button');
        dirBtn.type = 'button';
        dirBtn.className = 'room-spot-pill active';
        dirBtn.textContent = (b.conveyorDir ?? 1) === 1 ? 'Direction: ➡️ Right' : 'Direction: ⬅️ Left';
        dirBtn.addEventListener('click', () => {
          b.conveyorDir = (b.conveyorDir ?? 1) === 1 ? -1 : 1;
          this.render();
        });
        paramRow.appendChild(dirBtn);
      } else {
        const label =
          b.kind === 'locked'
            ? 'Merges to Unlock:'
            : b.kind === 'sleepy'
            ? 'Sleep Turns:'
            : b.kind === 'icy'
            ? 'Ice Layers:'
            : 'Golden Bonus ★:';
        const val =
          b.kind === 'locked'
            ? b.mergesToUnlock ?? 2
            : b.kind === 'sleepy'
            ? b.sleepTurns ?? 2
            : b.kind === 'icy'
            ? b.iceLayers ?? 1
            : b.goldenBonus ?? 12;
        paramRow.innerHTML = `<label style="font-weight:bold;">${label} <input id="ed-bparam" type="number" min="1" max="30" value="${val}" style="width:54px;padding:4px;border-radius:8px;border:2px solid #e2c0a9;" /></label>`;
        paramRow.querySelector('#ed-bparam')?.addEventListener('change', (e) => {
          const n = Math.max(1, Math.floor(Number((e.target as HTMLInputElement).value) || 1));
          if (b.kind === 'locked') b.mergesToUnlock = Math.min(6, n);
          if (b.kind === 'sleepy') b.sleepTurns = Math.min(5, n);
          if (b.kind === 'icy') b.iceLayers = Math.min(3, n);
          if (b.kind === 'golden') b.goldenBonus = Math.min(30, n);
          this.lastReport = null;
        });
      }
      panel.appendChild(paramRow);
    }

    // Starting Plushies inside Basket
    const itemsHeader = document.createElement('div');
    itemsHeader.style.fontWeight = 'bold';
    itemsHeader.style.fontSize = '12px';
    itemsHeader.style.marginBottom = '5px';
    itemsHeader.textContent = `Starting Plushies (${b.items.length}/3):`;
    panel.appendChild(itemsHeader);

    const itemList = document.createElement('div');
    itemList.style.display = 'flex';
    itemList.style.flexWrap = 'wrap';
    itemList.style.gap = '6px';
    itemList.style.marginBottom = '8px';

    b.items.forEach((it, iIdx) => {
      const fam = PLUSHIE_FAMILIES[it.family];
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'room-spot-pill active';
      chip.textContent = `${fam.name} S${it.stage}${it.hidden ? ' ❓' : ''} ✕`;
      chip.addEventListener('click', () => {
        audioManager.playSfx('click');
        b.items.splice(iIdx, 1);
        this.lastReport = null;
        this.render();
      });
      itemList.appendChild(chip);
    });
    panel.appendChild(itemList);

    if (b.items.length < 3 && b.kind !== 'locked') {
      const addRow = document.createElement('div');
      addRow.style.display = 'flex';
      addRow.style.flexWrap = 'wrap';
      addRow.style.gap = '5px';
      for (const famId of this.draft.families) {
        const fam = PLUSHIE_FAMILIES[famId];
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'room-spot-pill';
        addBtn.textContent = `+ ${fam.name} S1`;
        addBtn.addEventListener('click', () => {
          audioManager.playSfx('click');
          b.items.push({ family: famId, stage: 1, hidden: b.kind === 'mystery' ? true : undefined });
          this.lastReport = null;
          this.render();
        });
        addRow.appendChild(addBtn);
      }
      panel.appendChild(addRow);
    }

    body.appendChild(panel);
  }

  private renderSupplyTab(body: HTMLElement): void {
    const panel = document.createElement('div');
    panel.className = 'family-section';
    panel.innerHTML = `<div class="family-name" style="margin-bottom:6px;">Supply Queue (${this.draft.supplyOrder.length} plushies)</div>`;

    const addBar = document.createElement('div');
    addBar.style.display = 'flex';
    addBar.style.flexWrap = 'wrap';
    addBar.style.gap = '5px';
    addBar.style.marginBottom = '8px';

    for (const famId of this.draft.families) {
      const fam = PLUSHIE_FAMILIES[famId];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'room-spot-pill';
      btn.textContent = `+ ${fam.name} S1`;
      btn.addEventListener('click', () => {
        audioManager.playSfx('click');
        if (this.draft.supplyOrder.length < 60) {
          this.draft.supplyOrder.push({ family: famId, stage: 1 });
          this.lastReport = null;
          this.render();
        }
      });
      addBar.appendChild(btn);

      const btn2 = document.createElement('button');
      btn2.type = 'button';
      btn2.className = 'room-spot-pill';
      btn2.textContent = `+ ${fam.name} S2`;
      btn2.addEventListener('click', () => {
        audioManager.playSfx('click');
        if (this.draft.supplyOrder.length < 60) {
          this.draft.supplyOrder.push({ family: famId, stage: 2 });
          this.lastReport = null;
          this.render();
        }
      });
      addBar.appendChild(btn2);
    }

    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = 'room-spot-pill active';
    autoBtn.textContent = '✨ Auto-Fill +3 Each';
    autoBtn.addEventListener('click', () => {
      audioManager.playSfx('booster');
      for (const f of this.draft.families) {
        for (let k = 0; k < 3 && this.draft.supplyOrder.length < 60; k++) {
          this.draft.supplyOrder.push({ family: f, stage: 1 });
        }
      }
      this.lastReport = null;
      this.render();
    });
    addBar.appendChild(autoBtn);

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'room-spot-pill';
    clearBtn.textContent = '🗑 Clear';
    clearBtn.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.draft.supplyOrder = [];
      this.lastReport = null;
      this.render();
    });
    addBar.appendChild(clearBtn);
    panel.appendChild(addBar);

    const seq = document.createElement('div');
    seq.style.display = 'flex';
    seq.style.flexWrap = 'wrap';
    seq.style.gap = '4px';
    seq.style.maxHeight = '140px';
    seq.style.overflowY = 'auto';

    this.draft.supplyOrder.forEach((sp, idx) => {
      const fam = PLUSHIE_FAMILIES[sp.family];
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'room-spot-pill';
      chip.textContent = `${idx + 1}. ${fam.name} S${sp.stage} ✕`;
      chip.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.draft.supplyOrder.splice(idx, 1);
        this.lastReport = null;
        this.render();
      });
      seq.appendChild(chip);
    });
    panel.appendChild(seq);
    body.appendChild(panel);
  }

  private renderGoalsTab(body: HTMLElement): void {
    const panel = document.createElement('div');
    panel.className = 'family-section';
    panel.innerHTML = `<div class="family-name" style="margin-bottom:6px;">Level Objectives (1–3)</div>`;

    this.draft.objectives.forEach((obj, idx) => {
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.gap = '6px';
      row.style.alignItems = 'center';
      row.style.marginBottom = '6px';

      const famSel = document.createElement('select');
      famSel.style.padding = '5px';
      famSel.style.borderRadius = '10px';
      famSel.style.border = '2px solid #e2c0a9';
      const anyOpt = document.createElement('option');
      anyOpt.value = 'any';
      anyOpt.textContent = 'Any Family';
      famSel.appendChild(anyOpt);
      for (const f of this.draft.families) {
        const opt = document.createElement('option');
        opt.value = f;
        opt.textContent = PLUSHIE_FAMILIES[f].name;
        famSel.appendChild(opt);
      }
      famSel.value = obj.family;
      famSel.addEventListener('change', () => {
        obj.family = famSel.value as PlushieFamilyId | 'any';
        this.lastReport = null;
      });

      const stSel = document.createElement('select');
      stSel.style.padding = '5px';
      stSel.style.borderRadius = '10px';
      stSel.style.border = '2px solid #e2c0a9';
      ([2, 3, 4] as PlushieStage[]).forEach((st) => {
        const opt = document.createElement('option');
        opt.value = String(st);
        opt.textContent = st === 2 ? 'Medium (S2)' : st === 3 ? 'Big (S3)' : 'Giant (S4)';
        stSel.appendChild(opt);
      });
      stSel.value = String(obj.stage);
      stSel.addEventListener('change', () => {
        obj.stage = Number(stSel.value) as PlushieStage;
        this.lastReport = null;
      });

      const tgtInp = document.createElement('input');
      tgtInp.type = 'number';
      tgtInp.min = '1';
      tgtInp.max = '4';
      tgtInp.value = String(obj.target);
      tgtInp.style.width = '48px';
      tgtInp.style.padding = '5px';
      tgtInp.style.borderRadius = '10px';
      tgtInp.style.border = '2px solid #e2c0a9';
      tgtInp.addEventListener('change', () => {
        obj.target = Math.max(1, Math.min(4, Math.floor(Number(tgtInp.value) || 1)));
        this.lastReport = null;
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'room-spot-pill';
      delBtn.textContent = '✕';
      delBtn.disabled = this.draft.objectives.length <= 1;
      delBtn.addEventListener('click', () => {
        this.draft.objectives.splice(idx, 1);
        this.lastReport = null;
        this.render();
      });

      row.appendChild(famSel);
      row.appendChild(stSel);
      row.appendChild(tgtInp);
      row.appendChild(delBtn);
      panel.appendChild(row);
    });

    if (this.draft.objectives.length < 3) {
      const addObjBtn = document.createElement('button');
      addObjBtn.type = 'button';
      addObjBtn.className = 'decor-action-btn owned';
      addObjBtn.textContent = '+ Add Objective';
      addObjBtn.addEventListener('click', () => {
        this.draft.objectives.push({ family: this.draft.families[0] ?? 'teddy', stage: 2, target: 1 });
        this.lastReport = null;
        this.render();
      });
      panel.appendChild(addObjBtn);
    }

    body.appendChild(panel);
  }

  private renderSavedAndShareTab(body: HTMLElement): void {
    // Share Code Export / Import
    const sharePanel = document.createElement('div');
    sharePanel.className = 'family-section';
    const currentCode = encodeShareCode(this.draft);
    sharePanel.innerHTML = `
      <div class="family-name" style="margin-bottom:5px;">🔗 Share Code (Checksummed)</div>
      <textarea id="ed-share-code" rows="3" style="width:100%;font-family:monospace;font-size:11px;padding:6px;border-radius:10px;border:2px solid #e2c0a9;user-select:text;">${currentCode}</textarea>
      <div style="display:flex;gap:6px;margin-top:6px;">
        <button id="ed-copy-code" type="button" class="decor-action-btn" style="flex:1;margin:0;">📋 Copy Code</button>
        <button id="ed-import-code" type="button" class="decor-action-btn owned" style="flex:1;margin:0;">📥 Import Code</button>
      </div>
    `;
    body.appendChild(sharePanel);

    sharePanel.querySelector('#ed-copy-code')?.addEventListener('click', () => {
      const ta = sharePanel.querySelector('#ed-share-code') as HTMLTextAreaElement;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(ta.value).catch(() => {});
      }
      audioManager.playSfx('unlock');
      this.setStatus('Share code copied!');
    });

    sharePanel.querySelector('#ed-import-code')?.addEventListener('click', () => {
      const ta = sharePanel.querySelector('#ed-share-code') as HTMLTextAreaElement;
      const decoded = decodeShareCode(ta.value);
      if (!decoded.ok) {
        audioManager.playSfx('fail');
        this.setStatus(`Import error: ${decoded.error}`);
        return;
      }
      this.draft = decoded.draft;
      this.lastReport = null;
      audioManager.playSfx('unlock');
      this.setStatus(`Imported "${this.draft.title}"!`);
    });

    // Starter Blueprints
    const presetPanel = document.createElement('div');
    presetPanel.className = 'family-section';
    presetPanel.innerHTML = `<div class="family-name" style="margin-bottom:6px;">✨ Starter Blueprints</div>`;
    const presetRow = document.createElement('div');
    presetRow.style.display = 'flex';
    presetRow.style.flexWrap = 'wrap';
    presetRow.style.gap = '6px';
    for (const preset of EDITOR_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'room-spot-pill';
      btn.title = preset.description;
      btn.textContent = preset.label;
      btn.addEventListener('click', () => {
        audioManager.playSfx('click');
        this.draft = preset.build();
        this.lastReport = null;
        this.activeTab = 'baskets';
        this.setStatus(`Loaded blueprint: ${this.draft.title}`);
      });
      presetRow.appendChild(btn);
    }
    presetPanel.appendChild(presetRow);
    body.appendChild(presetPanel);

    // Saved Levels List
    const savedPanel = document.createElement('div');
    savedPanel.className = 'family-section';
    const saved = loadCustomLevels();
    savedPanel.innerHTML = `
      <div class="family-header">
        <span class="family-name">Saved Levels (${saved.length})</span>
        <button id="ed-new-btn" type="button" class="room-spot-pill active">+ New Draft</button>
      </div>
    `;
    savedPanel.querySelector('#ed-new-btn')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.draft = createStarterDraft();
      this.lastReport = null;
      this.activeTab = 'baskets';
      this.setStatus('Created fresh draft!');
    });

    if (saved.length === 0) {
      const empty = document.createElement('div');
      empty.style.fontSize = '12px';
      empty.style.color = '#8b6a7a';
      empty.textContent = 'No saved levels yet. Tap Save below to keep your design!';
      savedPanel.appendChild(empty);
    } else {
      for (const lv of saved) {
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.alignItems = 'center';
        row.style.justifyContent = 'space-between';
        row.style.gap = '6px';
        row.style.padding = '5px 0';
        row.style.borderTop = '1px solid #f0dac9';
        row.innerHTML = `<span style="font-family:LilitaOne,cursive;font-size:13px;color:#4a2545;">${lv.title} (${lv.maxMoves}m)</span>`;

        const btns = document.createElement('div');
        btns.style.display = 'flex';
        btns.style.gap = '4px';

        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.className = 'room-spot-pill active';
        loadBtn.textContent = 'Load';
        loadBtn.addEventListener('click', () => {
          audioManager.playSfx('click');
          this.draft = structuredClone(lv);
          this.lastReport = null;
          this.setStatus(`Loaded "${lv.title}"`);
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'room-spot-pill';
        delBtn.textContent = '🗑';
        delBtn.addEventListener('click', () => {
          audioManager.playSfx('click');
          deleteCustomLevel(lv.id);
          this.render();
        });

        btns.appendChild(loadBtn);
        btns.appendChild(delBtn);
        row.appendChild(btns);
        savedPanel.appendChild(row);
      }
    }

    body.appendChild(savedPanel);
  }
}

export const editorModal = new EditorModalController();
