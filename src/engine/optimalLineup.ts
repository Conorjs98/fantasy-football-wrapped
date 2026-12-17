import type { PlayersMap } from './sleeperApi';

export const SLOT_ELIGIBILITY: Record<string, string[]> = {
  QB: ['QB'],
  RB: ['RB'],
  WR: ['WR'],
  TE: ['TE'],
  K: ['K'],
  DEF: ['DEF'],
  FLEX: ['RB', 'WR', 'TE'],
  WRRB_FLEX: ['RB', 'WR'],
  REC_FLEX: ['WR', 'TE'],
  SUPER_FLEX: ['QB', 'RB', 'WR', 'TE'],
  DL: ['DL', 'DE', 'DT'],
  LB: ['LB', 'OLB', 'ILB', 'MLB'],
  DB: ['DB', 'CB', 'S', 'SS', 'FS'],
  IDP_FLEX: ['DL', 'LB', 'DB', 'DE', 'DT', 'CB', 'S', 'SS', 'FS', 'OLB', 'ILB', 'MLB'],
};

const BENCH_SLOTS = new Set(['BN', 'IR', 'TAXI']);

export function getStarterSlots(rosterPositions: string[]): string[] {
  return (rosterPositions || []).filter((s) => !BENCH_SLOTS.has(s) && s in SLOT_ELIGIBILITY);
}

export function getPlayerInfo(players: PlayersMap, pid: string): { name: string; pos: string; elig: string[]; team: string } {
  const row = players[pid];
  if (!row) {
    if (/^[A-Z]{2,3}$/.test(pid)) {
      return { name: `${pid} D/ST`, pos: 'DEF', elig: ['DEF'], team: pid };
    }
    return { name: `Player ${pid}`, pos: '?', elig: [], team: 'FA' };
  }
  const [name, posStr, team] = row;
  const elig = posStr ? posStr.split('/').filter(Boolean) : [];
  // Prefer offensive fantasy position first when displaying multi-pos players like Travis Hunter (DB/WR -> WR if offense league)
  const primary = elig.find((p) => ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].includes(p)) || elig[0] || '?';
  return { name: name || pid, pos: primary, elig, team: team || 'FA' };
}

export function fitsSlot(elig: string[], slot: string): boolean {
  const allowed = SLOT_ELIGIBILITY[slot];
  if (!allowed) return false;
  return elig.some((p) => allowed.includes(p));
}

export interface ScoredCandidate {
  id: string;
  pos: string;
  elig: string[];
  pts: number;
}

/**
 * Exact optimal lineup solver for arbitrary Sleeper roster_positions.
 * Sorts slots from most restrictive to least restrictive so standard hierarchies
 * (QB/RB/WR/TE -> WRRB_FLEX/REC_FLEX -> FLEX -> SUPER_FLEX) are solved exactly.
 * Also handles multi-position players via augmenting-path check when needed.
 */
export function solveOptimalLineup(
  starterSlots: string[],
  candidates: ScoredCandidate[]
): { total: number; lineup: ScoredCandidate[] } {
  const orderedSlots = [...starterSlots].sort(
    (a, b) => (SLOT_ELIGIBILITY[a]?.length ?? 99) - (SLOT_ELIGIBILITY[b]?.length ?? 99)
  );
  const pool = [...candidates].sort((a, b) => b.pts - a.pts);

  // Check if any player has >1 eligible position OR overlapping flexes (e.g. WRRB_FLEX + REC_FLEX).
  // For standard nested slots (99% of leagues), greedy most-restrictive-first is mathematically exact.
  const hasMultiPos = pool.some((p) => p.elig.length > 1);
  const hasOverlappingFlex = orderedSlots.includes('WRRB_FLEX') && orderedSlots.includes('REC_FLEX');

  if (!hasMultiPos && !hasOverlappingFlex) {
    const used = new Set<string>();
    const lineup: ScoredCandidate[] = [];
    for (const slot of orderedSlots) {
      const pick = pool.find((p) => !used.has(p.id) && fitsSlot(p.elig, slot));
      if (pick) {
        used.add(pick.id);
        lineup.push(pick);
      }
    }
    const total = Math.round(lineup.reduce((s, p) => s + p.pts, 0) * 100) / 100;
    return { total, lineup };
  }

  // Exact greedy-by-value with augmenting-path bipartite matching (matroid-optimal maximum weight matching!)
  // Adding highest-scoring candidates one by one and testing if they can be matched into orderedSlots
  // ALWAYS yields the globally maximum-weight legal lineup for any arbitrary slot/multi-pos graph!
  const slotMatch: (ScoredCandidate | null)[] = new Array(orderedSlots.length).fill(null);

  function tryAugment(cand: ScoredCandidate, visited: boolean[]): boolean {
    for (let s = 0; s < orderedSlots.length; s++) {
      if (visited[s] || !fitsSlot(cand.elig, orderedSlots[s])) continue;
      visited[s] = true;
      const prev = slotMatch[s];
      if (!prev || tryAugment(prev, visited)) {
        slotMatch[s] = cand;
        return true;
      }
    }
    return false;
  }

  for (const cand of pool) {
    if (cand.pts <= 0 && slotMatch.every((x) => x !== null)) break;
    const visited = new Array(orderedSlots.length).fill(false);
    tryAugment(cand, visited);
  }

  const lineup = slotMatch.filter((x): x is ScoredCandidate => x !== null);
  const total = Math.round(lineup.reduce((s, p) => s + p.pts, 0) * 100) / 100;
  return { total, lineup };
}

/**
 * Checks whether a given list of players can legally fill all starter slots.
 * Used to validate single-player start/sit swaps (including flex shuffling).
 */
export function isLegalLineup(starterSlots: string[], playersElig: string[][]): boolean {
  if (playersElig.length > starterSlots.length) return false;
  const slotMatch: number[] = new Array(starterSlots.length).fill(-1);

  function augment(pIdx: number, visited: boolean[]): boolean {
    for (let s = 0; s < starterSlots.length; s++) {
      if (visited[s] || !fitsSlot(playersElig[pIdx], starterSlots[s])) continue;
      visited[s] = true;
      if (slotMatch[s] === -1 || augment(slotMatch[s], visited)) {
        slotMatch[s] = pIdx;
        return true;
      }
    }
    return false;
  }

  for (let i = 0; i < playersElig.length; i++) {
    if (!playersElig[i].length) continue;
    const visited = new Array(starterSlots.length).fill(false);
    if (!augment(i, visited)) return false;
  }
  return true;
}

export function scorePlayerWeek(
  statsObj: Record<string, number> | undefined,
  scoringSettings: Record<string, number>
): number {
  if (!statsObj) return 0;
  let total = 0;
  for (const [k, rate] of Object.entries(scoringSettings)) {
    const val = statsObj[k];
    if (val) total += val * rate;
  }
  return Math.round(total * 100) / 100;
}
