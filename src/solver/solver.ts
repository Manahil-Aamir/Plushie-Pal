import { ABILITIES } from '../data/abilities';
import { getPlushieTitle } from '../data/plushies';
import {
  AbilityContext,
  EngineAction,
  PuzzleState,
  applyEngineAction,
  clonePuzzleState,
  isLevelLost,
  isLevelWon
} from '../engine';
import { evaluateState, generateActions, hashPuzzleState } from './heuristic';
import { HintResult, SolverOptions, SolverResult } from './types';

interface SearchNode {
  state: PuzzleState;
  score: number;
  parent: SearchNode | null;
  action: EngineAction | null;
  zeroChain: number;
}

class MaxHeap {
  private items: SearchNode[] = [];

  get size(): number {
    return this.items.length;
  }

  push(node: SearchNode): void {
    this.items.push(node);
    this.bubbleUp(this.items.length - 1);
  }

  pop(): SearchNode | undefined {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0 && last) {
      this.items[0] = last;
      this.sinkDown(0);
    }
    return top;
  }

  private bubbleUp(idx: number): void {
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (this.items[idx].score <= this.items[parent].score) break;
      const tmp = this.items[idx];
      this.items[idx] = this.items[parent];
      this.items[parent] = tmp;
      idx = parent;
    }
  }

  private sinkDown(idx: number): void {
    const len = this.items.length;
    while (true) {
      let largest = idx;
      const left = idx * 2 + 1;
      const right = idx * 2 + 2;
      if (left < len && this.items[left].score > this.items[largest].score) largest = left;
      if (right < len && this.items[right].score > this.items[largest].score) largest = right;
      if (largest === idx) break;
      const tmp = this.items[idx];
      this.items[idx] = this.items[largest];
      this.items[largest] = tmp;
      idx = largest;
    }
  }
}

function reconstructPath(node: SearchNode): EngineAction[] {
  const path: EngineAction[] = [];
  let cur: SearchNode | null = node;
  while (cur && cur.action) {
    path.push(cur.action);
    cur = cur.parent;
  }
  path.reverse();
  return path;
}

function runBestFirstSearch(
  rootState: PuzzleState,
  ctx: AbilityContext,
  maxMoves: number,
  maxNodes: number,
  timeBudgetMs: number,
  useAbilities: boolean
): SolverResult {
  const startTime = Date.now();
  const rootNode: SearchNode = {
    state: clonePuzzleState(rootState),
    score: evaluateState(rootState),
    parent: null,
    action: null,
    zeroChain: 0
  };

  if (isLevelWon(rootNode.state)) {
    return {
      solved: true,
      actions: [],
      movesUsed: rootNode.state.movesUsed,
      nodesExpanded: 0,
      elapsedMs: 0,
      bestPartialActions: []
    };
  }

  const open = new MaxHeap();
  open.push(rootNode);

  const visitedBestMoves = new Map<string, number>();
  visitedBestMoves.set(hashPuzzleState(rootNode.state), rootNode.state.movesUsed);

  let nodesExpanded = 0;
  let bestOverall: SearchNode = rootNode;

  while (open.size > 0) {
    if (nodesExpanded >= maxNodes || Date.now() - startTime >= timeBudgetMs) break;
    const node = open.pop()!;
    if (node.state.movesUsed > maxMoves) continue;

    const { zeroMoveActions, moveActions } = generateActions(
      node.state,
      ctx,
      useAbilities && node.zeroChain < 2
    );

    const actionsToTry =
      node.state.movesUsed < maxMoves
        ? [...zeroMoveActions, ...moveActions]
        : zeroMoveActions;

    for (const act of actionsToTry) {
      const nextState = clonePuzzleState(node.state);
      const res = applyEngineAction(nextState, act, ctx);
      if (!res.ok) continue;
      nodesExpanded++;

      const nextNode: SearchNode = {
        state: nextState,
        score: evaluateState(nextState),
        parent: node,
        action: act,
        zeroChain: nextState.movesUsed === node.state.movesUsed ? node.zeroChain + 1 : 0
      };

      if (isLevelWon(nextState)) {
        const actions = reconstructPath(nextNode);
        return {
          solved: true,
          actions,
          movesUsed: nextState.movesUsed,
          nodesExpanded,
          elapsedMs: Date.now() - startTime,
          bestPartialActions: actions
        };
      }

      if (isLevelLost(nextState) !== null) continue;

      const key = hashPuzzleState(nextState);
      const prevMoves = visitedBestMoves.get(key);
      if (prevMoves !== undefined && prevMoves <= nextState.movesUsed) continue;
      visitedBestMoves.set(key, nextState.movesUsed);

      if (nextNode.score > bestOverall.score) bestOverall = nextNode;
      open.push(nextNode);
    }
  }

  return {
    solved: false,
    actions: [],
    movesUsed: bestOverall.state.movesUsed,
    nodesExpanded,
    elapsedMs: Date.now() - startTime,
    bestPartialActions: reconstructPath(bestOverall)
  };
}

function runBeamSearch(
  rootState: PuzzleState,
  ctx: AbilityContext,
  maxMoves: number,
  beamWidth: number,
  maxNodes: number,
  timeBudgetMs: number,
  useAbilities: boolean
): SolverResult {
  const startTime = Date.now();
  const rootNode: SearchNode = {
    state: clonePuzzleState(rootState),
    score: evaluateState(rootState),
    parent: null,
    action: null,
    zeroChain: 0
  };

  let currentLayer: SearchNode[] = [rootNode];
  const visitedBestMoves = new Map<string, number>();
  visitedBestMoves.set(hashPuzzleState(rootNode.state), rootNode.state.movesUsed);

  let nodesExpanded = 0;
  let bestOverall: SearchNode = rootNode;

  for (let depth = rootNode.state.movesUsed; depth <= maxMoves; depth++) {
    if (currentLayer.length === 0) break;
    if (nodesExpanded >= maxNodes || Date.now() - startTime >= timeBudgetMs) break;

    const expandedSameDepth: SearchNode[] = [...currentLayer];
    const zeroQueue: SearchNode[] = [...currentLayer];
    let zIdx = 0;

    while (zIdx < zeroQueue.length && expandedSameDepth.length < beamWidth * 2) {
      if (nodesExpanded >= maxNodes || Date.now() - startTime >= timeBudgetMs) break;
      const node = zeroQueue[zIdx++];
      if (node.zeroChain >= 2) continue;

      const { zeroMoveActions } = generateActions(node.state, ctx, useAbilities);
      for (const act of zeroMoveActions) {
        const nextState = clonePuzzleState(node.state);
        const res = applyEngineAction(nextState, act, ctx);
        if (!res.ok) continue;
        nodesExpanded++;

        const nextNode: SearchNode = {
          state: nextState,
          score: evaluateState(nextState),
          parent: node,
          action: act,
          zeroChain: node.zeroChain + 1
        };

        if (isLevelWon(nextState)) {
          const actions = reconstructPath(nextNode);
          return {
            solved: true,
            actions,
            movesUsed: nextState.movesUsed,
            nodesExpanded,
            elapsedMs: Date.now() - startTime,
            bestPartialActions: actions
          };
        }

        if (isLevelLost(nextState) !== null) continue;

        const key = hashPuzzleState(nextState);
        const prevMoves = visitedBestMoves.get(key);
        if (prevMoves !== undefined && prevMoves <= nextState.movesUsed) continue;
        visitedBestMoves.set(key, nextState.movesUsed);

        if (nextNode.score > bestOverall.score) bestOverall = nextNode;
        expandedSameDepth.push(nextNode);
        zeroQueue.push(nextNode);
      }
    }

    expandedSameDepth.sort((a, b) => b.score - a.score);
    const beam = expandedSameDepth.slice(0, beamWidth);
    if (depth >= maxMoves) break;

    const nextLayer: SearchNode[] = [];
    for (const node of beam) {
      if (nodesExpanded >= maxNodes || Date.now() - startTime >= timeBudgetMs) break;
      const { moveActions } = generateActions(node.state, ctx, false);

      for (const act of moveActions) {
        const nextState = clonePuzzleState(node.state);
        const res = applyEngineAction(nextState, act, ctx);
        if (!res.ok) continue;
        nodesExpanded++;

        const nextNode: SearchNode = {
          state: nextState,
          score: evaluateState(nextState),
          parent: node,
          action: act,
          zeroChain: 0
        };

        if (isLevelWon(nextState)) {
          const actions = reconstructPath(nextNode);
          return {
            solved: true,
            actions,
            movesUsed: nextState.movesUsed,
            nodesExpanded,
            elapsedMs: Date.now() - startTime,
            bestPartialActions: actions
          };
        }

        if (isLevelLost(nextState) !== null) continue;

        const key = hashPuzzleState(nextState);
        const prevMoves = visitedBestMoves.get(key);
        if (prevMoves !== undefined && prevMoves <= nextState.movesUsed) continue;
        visitedBestMoves.set(key, nextState.movesUsed);

        if (nextNode.score > bestOverall.score) bestOverall = nextNode;
        nextLayer.push(nextNode);
      }
    }

    nextLayer.sort((a, b) => b.score - a.score);
    currentLayer = nextLayer.slice(0, beamWidth);
  }

  return {
    solved: false,
    actions: [],
    movesUsed: bestOverall.state.movesUsed,
    nodesExpanded,
    elapsedMs: Date.now() - startTime,
    bestPartialActions: reconstructPath(bestOverall)
  };
}

/**
 * Hybrid Best-First + Beam Search solver.
 * Phase 1 uses priority-queue Best-First Search to dive rapidly to winning states.
 * Phase 2 falls back to breadth-first Beam Search if Best-First gets trapped in a local optimum.
 */
export function solvePuzzle(
  initialState: PuzzleState,
  ctx: AbilityContext,
  options: SolverOptions = {}
): SolverResult {
  const startTime = Date.now();
  const beamWidth = options.beamWidth ?? 45;
  const maxNodes = options.maxNodes ?? 45000;
  const timeBudgetMs = options.timeBudgetMs ?? 1500;
  const useAbilities = options.useAbilities ?? true;
  const maxMoves = options.maxMovesOverride ?? initialState.config.maxMoves;

  const bfsNodes = Math.floor(maxNodes * 0.55);
  const bfsTime = Math.floor(timeBudgetMs * 0.55);
  const bfsRes = runBestFirstSearch(initialState, ctx, maxMoves, bfsNodes, bfsTime, useAbilities);
  if (bfsRes.solved) {
    return bfsRes;
  }

  const remainingTime = Math.max(15, timeBudgetMs - (Date.now() - startTime));
  const remainingNodes = Math.max(1000, maxNodes - bfsRes.nodesExpanded);
  const beamRes = runBeamSearch(
    initialState,
    ctx,
    maxMoves,
    beamWidth,
    remainingNodes,
    remainingTime,
    useAbilities
  );

  if (beamRes.solved) {
    return {
      ...beamRes,
      nodesExpanded: bfsRes.nodesExpanded + beamRes.nodesExpanded,
      elapsedMs: Date.now() - startTime
    };
  }

  return {
    solved: false,
    actions: [],
    movesUsed: beamRes.movesUsed,
    nodesExpanded: bfsRes.nodesExpanded + beamRes.nodesExpanded,
    elapsedMs: Date.now() - startTime,
    bestPartialActions:
      bfsRes.bestPartialActions.length > 0 ? bfsRes.bestPartialActions : beamRes.bestPartialActions
  };
}

export function describeAction(state: PuzzleState, action: EngineAction): string {
  switch (action.type) {
    case 'place': {
      const bNum = action.targetBasketIdx + 1;
      if (action.source.type === 'supply') {
        const item = state.supplySlots[action.source.index];
        const name = item
          ? item.isCapsule
            ? 'Mystery Capsule'
            : getPlushieTitle(item.family, item.stage)
          : 'Plushie';
        return `Place ${name} → Basket ${bNum}`;
      }
      if (action.source.type === 'hug') {
        const item = state.hugSlots[action.source.index];
        const name = item ? getPlushieTitle(item.family, item.stage) : 'Hugged Plushie';
        return `Place ${name} (Hug) → Basket ${bNum}`;
      }
      if (action.source.type === 'float') {
        const entry = state.floatSlots[action.source.index];
        const name = entry ? getPlushieTitle(entry.item.family, entry.item.stage) : 'Floating Plushie';
        return `Drop ${name} → Basket ${bNum}`;
      }
      const fromNum = action.source.index + 1;
      return `Move Basket ${fromNum} → Basket ${bNum}`;
    }
    case 'openCapsule':
      return `Tap Mystery Capsule #${action.supplyIdx + 1}`;
    case 'revealBasketHidden':
      return `Tap Mystery Basket ${action.basketIdx + 1} to reveal!`;
    case 'abilityHug':
      return `Use ${ABILITIES.hug.icon} Hug on Basket ${action.basketIdx + 1}`;
    case 'abilityFloat':
      return `Use ${ABILITIES.float.icon} Float on Basket ${action.basketIdx + 1}`;
    case 'abilityHop':
      return `Use ${ABILITIES.hop.icon} Hop: Basket ${action.fromBasketIdx + 1} → Basket ${action.toBasketIdx + 1}`;
    case 'abilitySwap':
      return `Use ${ABILITIES.swap.icon} Swap: Basket ${action.basketA + 1} ↔ Basket ${action.basketB + 1}`;
    case 'abilitySuperSwap':
      return `Use ${ABILITIES.swap.icon} Super Swap: Basket ${action.basketIdx + 1} ↔ Supply`;
    case 'abilityReveal':
      return `Use ${ABILITIES.reveal.icon} Kitty Reveal!`;
  }
}

/**
 * Interactive hint helper for GameScene.
 * Runs within a snappy UI budget so it never stalls frame rendering.
 */
export function findHint(state: PuzzleState, ctx: AbilityContext): HintResult {
  const res = solvePuzzle(state, ctx, {
    beamWidth: 32,
    maxNodes: 7000,
    timeBudgetMs: 120,
    useAbilities: true
  });

  if (res.solved && res.actions.length > 0) {
    const nextAction = res.actions[0];
    return {
      action: nextAction,
      leadsToWin: true,
      estimatedMovesToWin: res.movesUsed - state.movesUsed,
      description: describeAction(state, nextAction)
    };
  }

  if (res.bestPartialActions.length > 0) {
    const nextAction = res.bestPartialActions[0];
    return {
      action: nextAction,
      leadsToWin: false,
      estimatedMovesToWin: null,
      description: describeAction(state, nextAction)
    };
  }

  return {
    action: null,
    leadsToWin: false,
    estimatedMovesToWin: null,
    description: 'No winning move found — try Undo or Shuffle!'
  };
}
