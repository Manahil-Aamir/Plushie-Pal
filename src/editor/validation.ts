import { ALL_BASKET_KINDS } from '../baskets';
import { isValidFamilyId } from '../data/plushies';
import { BASE_BASKET_COUNT, BASKET_CAPACITY, createPuzzleState } from '../engine';
import { solvePuzzle } from '../solver';
import { LevelConfig, PlushieFamilyId, SpecialBasketConfig } from '../types';
import { CustomLevelDraft, SolverValidationSummary, ValidationIssue, ValidationReport } from './types';

export function draftToLevelConfig(draft: CustomLevelDraft): LevelConfig {
  const specialBaskets: SpecialBasketConfig[] = [];
  const initialBaskets: NonNullable<LevelConfig['initialBaskets']> = [];

  draft.baskets.forEach((b, idx) => {
    if (b.kind !== 'normal') {
      specialBaskets.push({
        index: idx,
        kind: b.kind,
        mergesToUnlock: b.kind === 'locked' ? b.mergesToUnlock ?? 2 : undefined,
        sleepTurns: b.kind === 'sleepy' ? b.sleepTurns ?? 2 : undefined,
        iceLayers: b.kind === 'icy' ? b.iceLayers ?? 1 : undefined,
        conveyorDir: b.kind === 'conveyor' ? b.conveyorDir ?? 1 : undefined,
        goldenBonus: b.kind === 'golden' ? b.goldenBonus ?? 12 : undefined
      });
    }
    if (b.items.length > 0 && b.kind !== 'locked') {
      initialBaskets.push({
        index: idx,
        items: b.items.map((it) => ({
          family: it.family,
          stage: it.stage,
          hidden: b.kind === 'mystery' ? Boolean(it.hidden) : undefined
        }))
      });
    }
  });

  return {
    level: 900,
    chapter: 12,
    chapterTitle: 'Custom Workshop',
    title: draft.title.trim() || 'Untitled Cozy Level',
    difficulty: 'Custom',
    families: [...draft.families],
    objectives: draft.objectives.map((o) => ({ ...o })),
    specialBaskets: specialBaskets.length > 0 ? specialBaskets : undefined,
    initialBaskets: initialBaskets.length > 0 ? initialBaskets : undefined,
    supplyOrder: draft.supplyOrder.map((s) => ({ ...s })),
    maxMoves: draft.maxMoves,
    rewardTokens: 35
  };
}

/**
 * Runs structural validation checks on a CustomLevelDraft without invoking the search solver.
 */
export function validateCustomLevelStructure(draft: CustomLevelDraft): ValidationReport {
  const issues: ValidationIssue[] = [];

  const trimmedTitle = (draft.title ?? '').trim();
  if (trimmedTitle.length === 0) {
    issues.push({ severity: 'error', field: 'title', message: 'Level title cannot be empty.' });
  } else if (trimmedTitle.length > 36) {
    issues.push({ severity: 'error', field: 'title', message: 'Level title must be 36 characters or fewer.' });
  }

  if (!Number.isInteger(draft.maxMoves) || draft.maxMoves < 3 || draft.maxMoves > 60) {
    issues.push({ severity: 'error', field: 'maxMoves', message: 'Move limit must be an integer between 3 and 60.' });
  }

  if (!Array.isArray(draft.families) || draft.families.length < 1 || draft.families.length > 5) {
    issues.push({ severity: 'error', field: 'families', message: 'Select between 1 and 5 plushie families.' });
  } else {
    for (const f of draft.families) {
      if (!isValidFamilyId(f)) {
        issues.push({ severity: 'error', field: 'families', message: `Unknown plushie family: ${String(f)}` });
      }
    }
  }

  if (!Array.isArray(draft.baskets) || draft.baskets.length !== BASE_BASKET_COUNT) {
    issues.push({
      severity: 'error',
      field: 'baskets',
      message: `Custom levels must configure exactly ${BASE_BASKET_COUNT} baskets.`
    });
  } else {
    let openUsableBaskets = 0;
    draft.baskets.forEach((b, idx) => {
      if (!ALL_BASKET_KINDS.includes(b.kind)) {
        issues.push({ severity: 'error', field: `baskets[${idx}]`, message: `Basket ${idx + 1} has invalid type.` });
      }
      if (b.kind !== 'locked' && b.kind !== 'icy') {
        openUsableBaskets++;
      }
      if (b.items.length > BASKET_CAPACITY) {
        issues.push({
          severity: 'error',
          field: `baskets[${idx}]`,
          message: `Basket ${idx + 1} cannot start with more than ${BASKET_CAPACITY} plushies.`
        });
      }
      if (b.kind === 'locked' && b.items.length > 0) {
        issues.push({
          severity: 'warning',
          field: `baskets[${idx}]`,
          message: `Basket ${idx + 1} is Locked; starting plushies in it will be ignored.`
        });
      }
      if (b.kind === 'locked' && (b.mergesToUnlock ?? 2) < 1) {
        issues.push({
          severity: 'error',
          field: `baskets[${idx}]`,
          message: `Locked Basket ${idx + 1} must require at least 1 merge to unlock.`
        });
      }
      for (const it of b.items) {
        if (!isValidFamilyId(it.family) || it.stage < 1 || it.stage > 4) {
          issues.push({
            severity: 'error',
            field: `baskets[${idx}]`,
            message: `Basket ${idx + 1} contains an invalid plushie.`
          });
        }
      }
    });

    if (openUsableBaskets < 2) {
      issues.push({
        severity: 'error',
        field: 'baskets',
        message: 'At least 2 baskets must start unlocked and unfrozen so players can sort.'
      });
    }
  }

  if (!Array.isArray(draft.supplyOrder) || draft.supplyOrder.length < 3) {
    issues.push({
      severity: 'error',
      field: 'supplyOrder',
      message: 'Supply sequence must contain at least 3 plushies.'
    });
  } else if (draft.supplyOrder.length > 60) {
    issues.push({
      severity: 'error',
      field: 'supplyOrder',
      message: 'Supply sequence cannot exceed 60 plushies.'
    });
  } else {
    draft.supplyOrder.forEach((spec, idx) => {
      if (!isValidFamilyId(spec.family) || spec.stage < 1 || spec.stage > 4) {
        issues.push({
          severity: 'error',
          field: `supplyOrder[${idx}]`,
          message: `Supply item #${idx + 1} is invalid.`
        });
      }
    });
  }

  if (!Array.isArray(draft.objectives) || draft.objectives.length < 1 || draft.objectives.length > 3) {
    issues.push({
      severity: 'error',
      field: 'objectives',
      message: 'Configure between 1 and 3 level objectives.'
    });
  } else {
    // Check mathematical feasibility of stage-1 equivalents per family
    const stageWeight = (st: number) => Math.pow(3, st - 1);
    const availableByFam = new Map<PlushieFamilyId, number>();
    for (const b of draft.baskets ?? []) {
      if (b.kind === 'locked') continue;
      for (const it of b.items) {
        availableByFam.set(it.family, (availableByFam.get(it.family) ?? 0) + stageWeight(it.stage));
      }
    }
    for (const s of draft.supplyOrder ?? []) {
      availableByFam.set(s.family, (availableByFam.get(s.family) ?? 0) + stageWeight(s.stage));
    }

    draft.objectives.forEach((obj, idx) => {
      if (obj.stage < 2 || obj.stage > 4) {
        issues.push({
          severity: 'error',
          field: `objectives[${idx}]`,
          message: `Objective #${idx + 1} must target stage 2 (Medium), 3 (Big), or 4 (Giant).`
        });
      }
      if (!Number.isInteger(obj.target) || obj.target < 1 || obj.target > 4) {
        issues.push({
          severity: 'error',
          field: `objectives[${idx}]`,
          message: `Objective #${idx + 1} target must be between 1 and 4.`
        });
      }
      if (obj.family !== 'any') {
        if (!isValidFamilyId(obj.family)) {
          issues.push({
            severity: 'error',
            field: `objectives[${idx}]`,
            message: `Objective #${idx + 1} has unknown family.`
          });
        } else {
          const neededWeight = stageWeight(obj.stage) * obj.target;
          const haveWeight = availableByFam.get(obj.family) ?? 0;
          if (haveWeight < neededWeight) {
            issues.push({
              severity: 'warning',
              field: `objectives[${idx}]`,
              message: `Objective #${idx + 1} needs more ${obj.family} plushies in baskets/supply (has ${haveWeight} Mini-eq, needs ${neededWeight}).`
            });
          }
        }
      }
    });
  }

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    issues
  };
}

/**
 * Runs both structural validation AND the real puzzle solver to verify the custom level
 * is winnable within `draft.maxMoves`.
 */
export function validateCustomLevelWithSolver(
  draft: CustomLevelDraft,
  options?: { maxNodes?: number; timeBudgetMs?: number; beamWidth?: number }
): ValidationReport {
  const structural = validateCustomLevelStructure(draft);
  if (!structural.valid) {
    return {
      ...structural,
      solver: {
        ran: false,
        solvable: false,
        movesFound: null,
        nodesExpanded: 0,
        elapsedMs: 0
      }
    };
  }

  const config = draftToLevelConfig(draft);
  const { state } = createPuzzleState(config);
  const res = solvePuzzle(
    state,
    { highestUnlockedLevel: 1, unlockedAbilities: [], upgradedAbilities: [] },
    {
      maxNodes: options?.maxNodes ?? 15000,
      timeBudgetMs: options?.timeBudgetMs ?? 900,
      beamWidth: options?.beamWidth ?? 36,
      useAbilities: false
    }
  );

  const solver: SolverValidationSummary = {
    ran: true,
    solvable: res.solved,
    movesFound: res.solved ? res.movesUsed : null,
    nodesExpanded: res.nodesExpanded,
    elapsedMs: res.elapsedMs
  };

  const issues = [...structural.issues];
  if (!res.solved) {
    issues.push({
      severity: 'error',
      field: 'solver',
      message: `Solver could not verify a win within ${draft.maxMoves} moves (searched ${res.nodesExpanded} states). Try adding more matching supply or increasing maxMoves.`
    });
  }

  return {
    valid: res.solved && !issues.some((i) => i.severity === 'error'),
    issues,
    solver
  };
}
