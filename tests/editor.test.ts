import { describe, expect, it } from 'vitest';
import {
  EDITOR_PRESETS,
  SHARE_CODE_PREFIX,
  createStarterDraft,
  decodeShareCode,
  deleteCustomLevel,
  draftToLevelConfig,
  encodeShareCode,
  loadCustomLevels,
  saveCustomLevel,
  validateCustomLevelStructure,
  validateCustomLevelWithSolver
} from '../src/editor';

describe('Feature 3 — Level Editor, Validation & Share Codes', () => {
  it('validates starter draft and all preset templates structurally and via the puzzle solver', () => {
    const starter = createStarterDraft('test_starter');
    const struct = validateCustomLevelStructure(starter);
    expect(struct.valid).toBe(true);
    expect(struct.issues.filter((i) => i.severity === 'error')).toHaveLength(0);

    const solved = validateCustomLevelWithSolver(starter, { maxNodes: 8000, timeBudgetMs: 800 });
    expect(solved.valid).toBe(true);
    expect(solved.solver?.ran).toBe(true);
    expect(solved.solver?.solvable).toBe(true);
    expect(solved.solver?.movesFound).toBeGreaterThan(0);
    expect(solved.solver!.movesFound!).toBeLessThanOrEqual(starter.maxMoves);

    for (const preset of EDITOR_PRESETS) {
      const draft = preset.build();
      const rep = validateCustomLevelWithSolver(draft, { maxNodes: 10000, timeBudgetMs: 900 });
      expect(rep.valid, `Preset ${preset.id} should be solver-verified winnable`).toBe(true);
      expect(rep.solver?.solvable).toBe(true);
    }
  });

  it('catches structural errors and unwinnable levels clearly', () => {
    const bad = createStarterDraft('bad_draft');
    bad.title = '   ';
    bad.maxMoves = 1;
    bad.baskets = bad.baskets.slice(0, 3);
    bad.supplyOrder = [];
    bad.objectives = [];

    const rep = validateCustomLevelStructure(bad);
    expect(rep.valid).toBe(false);
    const fields = rep.issues.map((i) => i.field);
    expect(fields).toContain('title');
    expect(fields).toContain('maxMoves');
    expect(fields).toContain('baskets');
    expect(fields).toContain('supplyOrder');
    expect(fields).toContain('objectives');

    // Structurally valid but mathematically unwinnable (wants Giant Teddy in 3 moves with only 3 minis)
    const impossible = createStarterDraft('impossible');
    impossible.maxMoves = 3;
    impossible.baskets.forEach((b) => {
      b.items = [];
      b.kind = 'normal';
    });
    impossible.supplyOrder = [
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 }
    ];
    impossible.objectives = [{ family: 'teddy', stage: 4, target: 1 }];

    const solverRep = validateCustomLevelWithSolver(impossible, { maxNodes: 2000, timeBudgetMs: 250 });
    expect(solverRep.valid).toBe(false);
    expect(solverRep.solver?.solvable).toBe(false);
  });

  it('round-trips custom levels through compact checksummed share codes and rejects tampering', () => {
    const draft = createStarterDraft('share_me');
    draft.title = 'Slumber Party Puzzle';
    draft.baskets[1] = { kind: 'conveyor', conveyorDir: -1, items: [{ family: 'piglet', stage: 1 }] };
    draft.baskets[2] = { kind: 'golden', goldenBonus: 18, items: [] };
    draft.baskets[4] = { kind: 'icy', iceLayers: 2, items: [] };
    draft.families = ['teddy', 'bunny', 'panda', 'piglet'];

    const code = encodeShareCode(draft);
    expect(code.startsWith(SHARE_CODE_PREFIX)).toBe(true);

    const decoded = decodeShareCode(code);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.draft.title).toBe('Slumber Party Puzzle');
      expect(decoded.draft.maxMoves).toBe(draft.maxMoves);
      expect(decoded.draft.families).toEqual(draft.families);
      expect(decoded.draft.baskets[1].kind).toBe('conveyor');
      expect(decoded.draft.baskets[1].conveyorDir).toBe(-1);
      expect(decoded.draft.baskets[2].kind).toBe('golden');
      expect(decoded.draft.baskets[2].goldenBonus).toBe(18);
      expect(decoded.draft.baskets[4].kind).toBe('icy');
      expect(decoded.draft.baskets[4].iceLayers).toBe(2);
      expect(decoded.draft.supplyOrder).toHaveLength(draft.supplyOrder.length);
      expect(decoded.draft.objectives).toEqual(draft.objectives);
    }

    // Tamper with payload character -> checksum mismatch
    const tampered = code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A');
    const badRes = decodeShareCode(tampered);
    expect(badRes.ok).toBe(false);

    // Wrong prefix
    expect(decodeShareCode('WRONG-1234-abc').ok).toBe(false);
  });

  it('saves, loads, updates, and deletes custom levels locally and converts to LevelConfig', () => {
    const d1 = createStarterDraft('crud_1');
    d1.title = 'First Box';
    saveCustomLevel(d1);

    const d2 = createStarterDraft('crud_2');
    d2.title = 'Second Box';
    saveCustomLevel(d2);

    const list = loadCustomLevels();
    expect(list.some((l) => l.id === 'crud_1')).toBe(true);
    expect(list.some((l) => l.id === 'crud_2')).toBe(true);

    // Update existing
    d1.title = 'Updated First Box';
    saveCustomLevel(d1);
    expect(loadCustomLevels().find((l) => l.id === 'crud_1')?.title).toBe('Updated First Box');

    // Delete
    deleteCustomLevel('crud_1');
    expect(loadCustomLevels().some((l) => l.id === 'crud_1')).toBe(false);
    deleteCustomLevel('crud_2');

    // Draft -> LevelConfig conversion
    const cfg = draftToLevelConfig(d2);
    expect(cfg.title).toBe('Second Box');
    expect(cfg.maxMoves).toBe(d2.maxMoves);
    expect(cfg.families).toEqual(d2.families);
  });

  it('solves custom levels combining icy, conveyor, and golden baskets with bonus plushie families', () => {
    const comboDraft = createStarterDraft('combo_specials');
    comboDraft.title = 'Icy Conveyor Gold';
    comboDraft.maxMoves = 16;
    comboDraft.families = ['dino', 'puppy', 'whale'];
    comboDraft.baskets = [
      { kind: 'golden', goldenBonus: 15, items: [{ family: 'dino', stage: 1 }, { family: 'dino', stage: 1 }] },
      { kind: 'icy', iceLayers: 1, items: [] },
      { kind: 'conveyor', conveyorDir: 1, items: [{ family: 'puppy', stage: 1 }] },
      { kind: 'normal', items: [{ family: 'puppy', stage: 1 }] },
      { kind: 'normal', items: [] }
    ];
    comboDraft.supplyOrder = [
      { family: 'dino', stage: 1 },
      { family: 'puppy', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'puppy', stage: 1 }
    ];
    comboDraft.objectives = [
      { family: 'dino', stage: 2, target: 1 },
      { family: 'puppy', stage: 2, target: 1 }
    ];

    const rep = validateCustomLevelWithSolver(comboDraft, { maxNodes: 8000, timeBudgetMs: 800 });
    expect(rep.valid).toBe(true);
    expect(rep.solver?.solvable).toBe(true);
  });
});
