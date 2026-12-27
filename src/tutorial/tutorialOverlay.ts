import { audioManager } from '../audio';
import { TUTORIAL_STEPS, loadTutorialProgress, saveTutorialProgress } from './steps';

class TutorialOverlayController {
  private backdropId = 'tutorial-backdrop';
  private stepIdx = 0;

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
    backdrop.setAttribute('aria-label', 'Plushie Pals Interactive Guide');
    backdrop.innerHTML = `
      <div class="cozy-modal" style="width:min(420px,100%);">
        <div class="cozy-modal-header" style="background:linear-gradient(180deg,#ff8cb8 0%,#ff5c93 100%);">
          <h2 id="tut-header-title" class="cozy-modal-title">🧸 How to Play</h2>
          <button id="tut-skip-x" class="cozy-close-btn" aria-label="Close Tutorial">✕</button>
        </div>
        <div id="tut-body" class="cozy-modal-body"></div>
      </div>
    `;
    overlay.appendChild(backdrop);

    backdrop.querySelector('#tut-skip-x')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      this.skip();
    });
  }

  isOpen(): boolean {
    if (typeof document === 'undefined') return false;
    return Boolean(document.getElementById(this.backdropId)?.classList.contains('open'));
  }

  open(startStep = 0): void {
    this.ensureDom();
    this.stepIdx = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, startStep));
    this.render();
    document.getElementById(this.backdropId)?.classList.add('open');
  }

  openIfFirstTime(): boolean {
    const prog = loadTutorialProgress();
    if (prog.completed || prog.skipped) return false;
    this.open(0);
    return true;
  }

  close(): void {
    document.getElementById(this.backdropId)?.classList.remove('open');
  }

  skip(): void {
    saveTutorialProgress({ completed: false, skipped: true, lastStep: this.stepIdx });
    this.close();
  }

  finish(): void {
    saveTutorialProgress({ completed: true, skipped: false, lastStep: TUTORIAL_STEPS.length - 1 });
    audioManager.playSfx('unlock');
    this.close();
  }

  private render(): void {
    const body = document.getElementById('tut-body');
    const titleEl = document.getElementById('tut-header-title');
    if (!body) return;

    const step = TUTORIAL_STEPS[this.stepIdx];
    if (titleEl) {
      titleEl.textContent = `${step.icon} Guide (${this.stepIdx + 1}/${TUTORIAL_STEPS.length})`;
    }

    const dots = TUTORIAL_STEPS.map(
      (_, i) =>
        `<span style="display:inline-block;width:${i === this.stepIdx ? 18 : 8}px;height:8px;border-radius:99px;background:${
          i === this.stepIdx ? '#ff5c93' : '#f0c4d6'
        };transition:width 0.15s;"></span>`
    ).join('');

    body.innerHTML = `
      <div style="text-align:center;font-size:44px;margin:4px 0 6px;">${step.icon}</div>
      <h3 class="plush-detail-title" style="text-align:center;font-size:21px;margin-bottom:8px;">${step.title}</h3>
      <p class="plush-detail-desc" style="font-size:14px;text-align:center;margin-bottom:10px;">${step.body}</p>
      <div class="collection-summary" style="justify-content:center;font-size:12px;color:#6b3c00;margin-bottom:12px;">
        💡 ${step.tip}
      </div>
      <div style="display:flex;justify-content:center;gap:6px;margin-bottom:14px;">${dots}</div>
      <div style="display:flex;gap:8px;">
        <button id="tut-prev-btn" type="button" class="decor-action-btn owned" style="flex:1;margin:0;" ${
          this.stepIdx === 0 ? 'disabled' : ''
        }>← Back</button>
        <button id="tut-next-btn" type="button" class="decor-action-btn" style="flex:2;margin:0;background:#ff5c93;border-color:#c72661;color:#fff;">
          ${this.stepIdx === TUTORIAL_STEPS.length - 1 ? '★ Let’s Play!' : 'Next →'}
        </button>
      </div>
    `;

    body.querySelector('#tut-prev-btn')?.addEventListener('click', () => {
      if (this.stepIdx > 0) {
        audioManager.playSfx('click');
        this.stepIdx--;
        this.render();
      }
    });

    body.querySelector('#tut-next-btn')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      if (this.stepIdx < TUTORIAL_STEPS.length - 1) {
        this.stepIdx++;
        saveTutorialProgress({ completed: false, skipped: false, lastStep: this.stepIdx });
        this.render();
      } else {
        this.finish();
      }
    });
  }
}

export const tutorialOverlay = new TutorialOverlayController();
