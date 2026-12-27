import { EngineAction } from '../engine';

export interface SolverOptions {
  /** Number of states retained per move depth in beam search (default: 260) */
  beamWidth?: number;
  /** Maximum total states expanded before stopping (default: 40000) */
  maxNodes?: number;
  /** Maximum wall-clock time in ms (default: 1500) */
  timeBudgetMs?: number;
  /** Optional cap on max moves to search (defaults to state.config.maxMoves) */
  maxMovesOverride?: number;
  /** Allow 0-move ability actions during search (default: true) */
  useAbilities?: boolean;
}

export interface SolverResult {
  solved: boolean;
  actions: EngineAction[];
  movesUsed: number;
  nodesExpanded: number;
  elapsedMs: number;
  /** Best partial action path if no winning path was found within budget */
  bestPartialActions: EngineAction[];
}

export interface HintResult {
  action: EngineAction | null;
  leadsToWin: boolean;
  estimatedMovesToWin: number | null;
  description: string;
}
