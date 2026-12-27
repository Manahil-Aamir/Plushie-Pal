export interface KeyboardShortcutDef {
  key: string;
  action: string;
  scope: 'Gameplay' | 'Navigation';
}

export const KEYBOARD_SHORTCUTS: KeyboardShortcutDef[] = [
  { key: 'Q / W / E / R', action: 'Select Supply Slot 1–4 (or open Mystery Capsule)', scope: 'Gameplay' },
  { key: '1 – 6', action: 'Place selected plushie into Basket 1–6 (or pick top plushie)', scope: 'Gameplay' },
  { key: 'H', action: 'Request a free solver-backed Hint', scope: 'Gameplay' },
  { key: 'U', action: 'Use Undo booster to revert last move', scope: 'Gameplay' },
  { key: 'Esc', action: 'Deselect plushie / cancel ability / close open modal', scope: 'Navigation' },
  { key: 'Enter / Space', action: 'Start game from Title Screen', scope: 'Navigation' }
];

export function formatShortcutsLegend(): string {
  return KEYBOARD_SHORTCUTS.map((s) => `${s.key}: ${s.action}`).join('\n');
}
