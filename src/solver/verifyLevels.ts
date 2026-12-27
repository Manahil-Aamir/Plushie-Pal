import { ABILITIES, ABILITY_ORDER } from '../data/abilities';
import { LEVELS } from '../data/levels';
import { AbilityContext, createPuzzleState } from '../engine';
import { AbilityId } from '../types';
import { solvePuzzle } from './solver';

export interface LevelVerificationRow {
  level: number;
  title: string;
  maxMoves: number;
  solved: boolean;
  movesUsed: number;
  slack: number;
  nodesExpanded: number;
  elapsedMs: number;
}

export function buildAbilityContextForLevel(levelNum: number): AbilityContext {
  const unlockedAbilities: AbilityId[] = [];
  const upgradedAbilities: AbilityId[] = [];
  for (const id of ABILITY_ORDER) {
    const def = ABILITIES[id];
    if (levelNum > def.unlockLevel) unlockedAbilities.push(id);
    if (levelNum > def.upgradeLevel) upgradedAbilities.push(id);
  }
  return {
    highestUnlockedLevel: levelNum,
    unlockedAbilities,
    upgradedAbilities
  };
}

export function verifyAllLevels(): LevelVerificationRow[] {
  const rows: LevelVerificationRow[] = [];

  for (const cfg of LEVELS) {
    const { state } = createPuzzleState(cfg);
    const ctx = buildAbilityContextForLevel(cfg.level);

    // Fast pass first
    let res = solvePuzzle(state, ctx, {
      beamWidth: 40,
      maxNodes: 25000,
      timeBudgetMs: 1000,
      useAbilities: true
    });

    // Deeper fallback pass if needed
    if (!res.solved) {
      res = solvePuzzle(state, ctx, {
        beamWidth: 90,
        maxNodes: 100000,
        timeBudgetMs: 4000,
        useAbilities: true
      });
    }

    rows.push({
      level: cfg.level,
      title: cfg.title,
      maxMoves: cfg.maxMoves,
      solved: res.solved,
      movesUsed: res.solved ? res.movesUsed : -1,
      slack: res.solved ? cfg.maxMoves - res.movesUsed : -1,
      nodesExpanded: res.nodesExpanded,
      elapsedMs: res.elapsedMs
    });
  }

  return rows;
}

const isMain =
  typeof process !== 'undefined' &&
  (process.env.VERIFY_LEVELS_CLI === '1' ||
    Boolean(process.argv[1] && /verifyLevels\.(ts|mts|js|mjs)$/.test(process.argv[1])));

if (isMain) {
  const t0 = Date.now();
  const rows = verifyAllLevels();
  const solvedCount = rows.filter((r) => r.solved).length;
  const tight = rows.filter((r) => r.solved && r.slack <= 2);
  const failed = rows.filter((r) => !r.solved);

  console.log(`=== Plushie Pals ${LEVELS.length}-Level Solver Verification ===`);
  for (const r of rows) {
    const status = r.solved
      ? `PASS  ${String(r.movesUsed).padStart(2)}/${String(r.maxMoves).padStart(2)} moves (slack ${String(r.slack).padStart(2)})`
      : `FAIL  --/${String(r.maxMoves).padStart(2)} moves`;
    console.log(
      `Lv.${String(r.level).padStart(2)} | ${status} | ${String(r.nodesExpanded).padStart(6)} nodes | ${String(r.elapsedMs).padStart(4)}ms | ${r.title}`
    );
  }
  console.log('-------------------------------------------------');
  console.log(`Solved: ${solvedCount}/${rows.length} in ${Date.now() - t0}ms`);
  if (tight.length > 0) {
    console.log(`Tight levels (slack <= 2): ${tight.map((r) => `Lv.${r.level} (slack ${r.slack})`).join(', ')}`);
  }
  if (failed.length > 0) {
    console.log(`Unsolvable / timed out: ${failed.map((r) => `Lv.${r.level}`).join(', ')}`);
    process.exitCode = 1;
  }
}
