import { hydrateSave, saveManager } from '../platform';
import { AccessibilitySettings, SaveData } from '../types';
import { accessibilityManager } from './accessibility';

export interface ExportedSaveBundle {
  format: 'plushie_pals_backup_v1';
  exportedAt: string;
  checksum: string;
  save: SaveData;
  accessibility: AccessibilitySettings;
}

function computeChecksum(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function exportSaveToJson(): string {
  const save = structuredClone(saveManager.getData());
  const accessibility = accessibilityManager.getSettings();
  const coreStr = JSON.stringify({ save, accessibility });
  const bundle: ExportedSaveBundle = {
    format: 'plushie_pals_backup_v1',
    exportedAt: new Date().toISOString(),
    checksum: computeChecksum(coreStr),
    save,
    accessibility
  };
  return JSON.stringify(bundle, null, 2);
}

export function importSaveFromJson(
  rawJson: string
): { ok: true; level: number; tokens: number; discovered: number } | { ok: false; error: string } {
  if (!rawJson || !rawJson.trim()) {
    return { ok: false, error: 'Paste a save JSON backup first.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax — check for missing braces or quotes.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup must be a JSON object.' };
  }

  const obj = parsed as Partial<ExportedSaveBundle> & Partial<SaveData>;

  // Support both wrapped backup bundles and raw SaveData JSON objects
  let rawSave: unknown;
  let rawA11y: Partial<AccessibilitySettings> | null = null;

  if (obj.format === 'plushie_pals_backup_v1' && obj.save) {
    const coreStr = JSON.stringify({ save: obj.save, accessibility: obj.accessibility });
    const expected = computeChecksum(coreStr);
    if (obj.checksum && obj.checksum !== expected) {
      return { ok: false, error: 'Backup checksum mismatch — file may be altered or truncated.' };
    }
    rawSave = obj.save;
    rawA11y = obj.accessibility ?? null;
  } else if ('highestUnlockedLevel' in obj || 'tokens' in obj || 'discovered' in obj) {
    rawSave = obj;
  } else {
    return { ok: false, error: 'Unrecognized Plushie Pals backup format.' };
  }

  const sanitized = hydrateSave(rawSave);
  const target = saveManager.getData();
  Object.assign(target, sanitized);
  saveManager.save();

  if (rawA11y && typeof rawA11y === 'object') {
    accessibilityManager.update(rawA11y);
  }

  return {
    ok: true,
    level: sanitized.highestUnlockedLevel,
    tokens: sanitized.tokens,
    discovered: sanitized.discovered.length
  };
}
