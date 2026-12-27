import { BasketKind, LevelObjective, PlushieFamilyId, PlushieStage, SupplySpec } from '../types';

export interface EditorBasketDraft {
  kind: BasketKind;
  mergesToUnlock?: number;
  sleepTurns?: number;
  iceLayers?: number;
  conveyorDir?: 1 | -1;
  goldenBonus?: number;
  items: { family: PlushieFamilyId; stage: PlushieStage; hidden?: boolean }[];
}

export interface CustomLevelDraft {
  id: string;
  title: string;
  author?: string;
  maxMoves: number;
  families: PlushieFamilyId[];
  baskets: EditorBasketDraft[];
  supplyOrder: SupplySpec[];
  objectives: LevelObjective[];
  updatedAt: number;
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  field: string;
  message: string;
}

export interface SolverValidationSummary {
  ran: boolean;
  solvable: boolean;
  movesFound: number | null;
  nodesExpanded: number;
  elapsedMs: number;
}

export interface ValidationReport {
  valid: boolean;
  issues: ValidationIssue[];
  solver?: SolverValidationSummary;
}
