import { ALL_BASKET_KINDS } from '../baskets';
import { EXTENDED_FAMILY_ORDER } from '../data/plushies';
import { BasketKind, LevelObjective, PlushieFamilyId, PlushieStage, SupplySpec } from '../types';
import { CustomLevelDraft, EditorBasketDraft } from './types';

export const SHARE_CODE_PREFIX = 'PP1-';

interface CompactPayload {
  t: string; // title
  m: number; // maxMoves
  f: number[]; // family indices
  b: [number, number, [number, number, number?][]][]; // [kindIdx, param, items:[famIdx, stage, hidden?]]
  s: [number, number, number?][]; // supply: [famIdx, stage, isCapsule?]
  o: [number, number, number][]; // objectives: [famIdx (-1=any), stage, target]
}

function fnv1a16(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const folded = ((hash >>> 16) ^ (hash & 0xffff)) & 0xffff;
  return folded.toString(16).toUpperCase().padStart(4, '0');
}

function toBase64Url(str: string): string {
  const utf8Bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < utf8Bytes.length; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(utf8Bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64url: string): string {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(padded, 'base64').toString('utf8');
}

function familyToIndex(fam: PlushieFamilyId): number {
  const idx = EXTENDED_FAMILY_ORDER.indexOf(fam);
  return idx >= 0 ? idx : 0;
}

function indexToFamily(idx: number): PlushieFamilyId | null {
  return EXTENDED_FAMILY_ORDER[idx] ?? null;
}

function basketKindToIndex(kind: BasketKind): number {
  const idx = ALL_BASKET_KINDS.indexOf(kind);
  return idx >= 0 ? idx : 0;
}

function indexToBasketKind(idx: number): BasketKind | null {
  return ALL_BASKET_KINDS[idx] ?? null;
}

export function encodeShareCode(draft: CustomLevelDraft): string {
  const payload: CompactPayload = {
    t: draft.title.trim().slice(0, 36) || 'Cozy Level',
    m: Math.max(3, Math.min(60, Math.floor(draft.maxMoves))),
    f: draft.families.map(familyToIndex),
    b: draft.baskets.map((b) => {
      const param =
        b.kind === 'locked'
          ? b.mergesToUnlock ?? 2
          : b.kind === 'sleepy'
          ? b.sleepTurns ?? 2
          : b.kind === 'icy'
          ? b.iceLayers ?? 1
          : b.kind === 'conveyor'
          ? b.conveyorDir === -1
            ? 0
            : 1
          : b.kind === 'golden'
          ? b.goldenBonus ?? 12
          : 0;
      const items: [number, number, number?][] = b.items.map((it) =>
        it.hidden ? [familyToIndex(it.family), it.stage, 1] : [familyToIndex(it.family), it.stage]
      );
      return [basketKindToIndex(b.kind), param, items];
    }),
    s: draft.supplyOrder.map((sp) =>
      sp.isCapsule ? [familyToIndex(sp.family), sp.stage, 1] : [familyToIndex(sp.family), sp.stage]
    ),
    o: draft.objectives.map((ob) => [
      ob.family === 'any' ? -1 : familyToIndex(ob.family),
      ob.stage,
      ob.target
    ])
  };

  const json = JSON.stringify(payload);
  const encoded = toBase64Url(json);
  const checksum = fnv1a16(encoded);
  return `${SHARE_CODE_PREFIX}${checksum}-${encoded}`;
}

export function decodeShareCode(
  code: string
): { ok: true; draft: CustomLevelDraft } | { ok: false; error: string } {
  const cleaned = (code ?? '').trim();
  if (!cleaned.startsWith(SHARE_CODE_PREFIX)) {
    return { ok: false, error: 'Share code must start with "PP1-".' };
  }

  const rest = cleaned.slice(SHARE_CODE_PREFIX.length);
  const dashIdx = rest.indexOf('-');
  if (dashIdx !== 4) {
    return { ok: false, error: 'Malformed share code header.' };
  }

  const checksum = rest.slice(0, 4).toUpperCase();
  const body = rest.slice(5);
  if (!body) {
    return { ok: false, error: 'Share code payload is empty.' };
  }

  const expected = fnv1a16(body);
  if (checksum !== expected) {
    return { ok: false, error: 'Checksum mismatch — share code may be corrupted or truncated.' };
  }

  try {
    const json = fromBase64Url(body);
    const parsed = JSON.parse(json) as Partial<CompactPayload>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid share code JSON payload.' };
    }

    const families: PlushieFamilyId[] = [];
    for (const fi of parsed.f ?? []) {
      const fam = indexToFamily(fi);
      if (!fam) return { ok: false, error: 'Share code references unknown plushie family.' };
      if (!families.includes(fam)) families.push(fam);
    }

    const baskets: EditorBasketDraft[] = [];
    for (const rawB of parsed.b ?? []) {
      const kind = indexToBasketKind(rawB[0]);
      if (!kind) return { ok: false, error: 'Share code references unknown basket type.' };
      const param = rawB[1];
      const items: EditorBasketDraft['items'] = [];
      for (const it of rawB[2] ?? []) {
        const fam = indexToFamily(it[0]);
        if (!fam) return { ok: false, error: 'Invalid plushie in basket.' };
        const stage = Math.max(1, Math.min(4, Math.floor(it[1]))) as PlushieStage;
        items.push({ family: fam, stage, hidden: it[2] === 1 || undefined });
      }
      baskets.push({
        kind,
        mergesToUnlock: kind === 'locked' ? Math.max(1, param) : undefined,
        sleepTurns: kind === 'sleepy' ? Math.max(1, param) : undefined,
        iceLayers: kind === 'icy' ? Math.max(1, param) : undefined,
        conveyorDir: kind === 'conveyor' ? (param === 0 ? -1 : 1) : undefined,
        goldenBonus: kind === 'golden' ? Math.max(4, param) : undefined,
        items
      });
    }

    const supplyOrder: SupplySpec[] = [];
    for (const rawS of parsed.s ?? []) {
      const fam = indexToFamily(rawS[0]);
      if (!fam) return { ok: false, error: 'Invalid plushie in supply.' };
      const stage = Math.max(1, Math.min(4, Math.floor(rawS[1]))) as PlushieStage;
      supplyOrder.push({ family: fam, stage, isCapsule: rawS[2] === 1 || undefined });
    }

    const objectives: LevelObjective[] = [];
    for (const rawO of parsed.o ?? []) {
      const fam: PlushieFamilyId | 'any' =
        rawO[0] === -1 ? 'any' : indexToFamily(rawO[0]) ?? 'teddy';
      const stage = Math.max(2, Math.min(4, Math.floor(rawO[1]))) as PlushieStage;
      const target = Math.max(1, Math.min(4, Math.floor(rawO[2])));
      objectives.push({ family: fam, stage, target });
    }

    return {
      ok: true,
      draft: {
        id: `import_${Date.now().toString(36)}`,
        title: typeof parsed.t === 'string' && parsed.t.trim() ? parsed.t.trim() : 'Shared Cozy Level',
        maxMoves: Number.isFinite(parsed.m) ? Math.max(3, Math.min(60, Math.floor(parsed.m!))) : 16,
        families,
        baskets,
        supplyOrder,
        objectives,
        updatedAt: Date.now()
      }
    };
  } catch {
    return { ok: false, error: 'Could not decode share code data.' };
  }
}
