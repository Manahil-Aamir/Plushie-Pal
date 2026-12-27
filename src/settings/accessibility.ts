import { AccessibilitySettings } from '../types';

const A11Y_STORAGE_KEY = 'plushie_pals_a11y_v1';
const memoryA11yStore = new Map<string, string>();

export const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  colorblindBadges: false,
  highContrast: false,
  uiScale: 'normal',
  keyboardNav: true
};

type A11yListener = (settings: AccessibilitySettings) => void;

class AccessibilityManager {
  private settings: AccessibilitySettings = { ...DEFAULT_ACCESSIBILITY };
  private listeners: A11yListener[] = [];

  constructor() {
    this.settings = this.load();
  }

  getSettings(): AccessibilitySettings {
    return { ...this.settings };
  }

  load(): AccessibilitySettings {
    try {
      const raw =
        typeof window !== 'undefined' && window.localStorage
          ? window.localStorage.getItem(A11Y_STORAGE_KEY)
          : memoryA11yStore.get(A11Y_STORAGE_KEY) ?? null;
      if (!raw) return { ...DEFAULT_ACCESSIBILITY };
      const p = JSON.parse(raw) as Partial<AccessibilitySettings>;
      return {
        colorblindBadges: Boolean(p.colorblindBadges),
        highContrast: Boolean(p.highContrast),
        uiScale: p.uiScale === 'large' ? 'large' : 'normal',
        keyboardNav: p.keyboardNav !== false
      };
    } catch {
      return { ...DEFAULT_ACCESSIBILITY };
    }
  }

  update(patch: Partial<AccessibilitySettings>): AccessibilitySettings {
    this.settings = { ...this.settings, ...patch };
    const serialized = JSON.stringify(this.settings);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(A11Y_STORAGE_KEY, serialized);
      } else {
        memoryA11yStore.set(A11Y_STORAGE_KEY, serialized);
      }
    } catch {
      memoryA11yStore.set(A11Y_STORAGE_KEY, serialized);
    }
    this.applyToDocument();
    for (const fn of this.listeners) fn(this.getSettings());
    return this.getSettings();
  }

  resetForTest(): void {
    this.settings = { ...DEFAULT_ACCESSIBILITY };
    memoryA11yStore.delete(A11Y_STORAGE_KEY);
    this.applyToDocument();
  }

  onChange(fn: A11yListener): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  applyToDocument(): void {
    if (typeof document === 'undefined' || !document.documentElement) return;
    const root = document.documentElement;
    root.classList.toggle('a11y-high-contrast', this.settings.highContrast);
    root.classList.toggle('a11y-large-ui', this.settings.uiScale === 'large');
    root.classList.toggle('a11y-colorblind', this.settings.colorblindBadges);
  }
}

export const accessibilityManager = new AccessibilityManager();
