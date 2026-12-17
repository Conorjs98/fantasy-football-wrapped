import type { LeagueDataset, ManagerData } from '../types';

export interface MedianStanding {
  manager: ManagerData;
  medianWins: number;
  medianLosses: number;
  medianTies: number;
  combinedWins: number;
  combinedLosses: number;
  combinedTies: number;
  medianSeed: number;
  inPlayoffs: boolean;
  hasBye: boolean;
  seedDelta: number;
  playoffChange: 'in' | 'out' | 'same-in' | 'same-out';
}

export interface LeagueMedianReport {
  standings: MedianStanding[];
  playoffTeams: MedianStanding[];
  outsideTeams: MedianStanding[];
  bottomTeams: MedianStanding[];
  knockedIn: MedianStanding[];
  knockedOut: MedianStanding[];
  samePlayoffField: boolean;
  biggestRiser: MedianStanding;
  biggestFaller: MedianStanding;
  totalGames: number;
  mode: 'add-median' | 'remove-median';
}

export function formatRecord(wins: number, losses: number, ties = 0): string {
  return ties > 0 ? `${wins}–${losses}–${ties}` : `${wins}–${losses}`;
}

export function computeLeagueMedian(dataset: LeagueDataset): LeagueMedianReport {
  const { league, managers } = dataset;
  const numWeeks = league.numWeeks;
  const half = Math.floor(managers.length / 2);
  const alreadyMedian = league.capabilities.hasLeagueMedian;
  const mode: 'add-median' | 'remove-median' = alreadyMedian ? 'remove-median' : 'add-median';
  const hasPlayoffs = league.playoffTeams > 0;

  const counts = new Map<number, { w: number; l: number; t: number }>();
  for (const m of managers) counts.set(m.rosterId, { w: 0, l: 0, t: 0 });

  for (let w = 0; w < numWeeks; w++) {
    const scores = managers
      .map((m) => ({ id: m.rosterId, pts: m.weeks[w]?.pts ?? 0 }))
      .sort((a, b) => b.pts - a.pts);
    if (!scores.length) continue;
    const median =
      scores.length % 2 === 0
        ? (scores[half - 1].pts + scores[half].pts) / 2
        : scores[half].pts;
    for (const s of scores) {
      const rec = counts.get(s.id)!;
      if (s.pts > median) rec.w += 1;
      else if (s.pts < median) rec.l += 1;
      else rec.t += 1;
    }
  }

  const raw = managers.map((manager) => {
    const med = counts.get(manager.rosterId)!;
    // If league already plays with League Median, show what happens WITHOUT median (H2H only)!
    // Otherwise show H2H + Median combined!
    const combinedWins = alreadyMedian ? manager.h2hWins : manager.h2hWins + med.w;
    const combinedLosses = alreadyMedian ? manager.h2hLosses : manager.h2hLosses + med.l;
    const combinedTies = alreadyMedian ? manager.h2hTies : manager.h2hTies + med.t;

    return {
      manager,
      medianWins: med.w,
      medianLosses: med.l,
      medianTies: med.t,
      combinedWins,
      combinedLosses,
      combinedTies,
    };
  });

  const winValue = (r: (typeof raw)[number]) => r.combinedWins + r.combinedTies * 0.5;
  const compare = (a: (typeof raw)[number], b: (typeof raw)[number]) =>
    winValue(b) - winValue(a) || b.manager.pfOfficial - a.manager.pfOfficial;

  let ordered: typeof raw;
  if (league.capabilities.hasDivisions && league.divisions.length >= 2) {
    const divWinners: typeof raw = [];
    for (const div of league.divisions) {
      const group = raw.filter((r) => r.manager.divisionId === div.id).sort(compare);
      if (group[0]) divWinners.push(group[0]);
    }
    divWinners.sort(compare);
    const rest = raw.filter((r) => !divWinners.includes(r)).sort(compare);
    ordered = [...divWinners, ...rest];
  } else {
    ordered = [...raw].sort(compare);
  }

  const standings: MedianStanding[] = ordered.map((row, idx) => {
    const medianSeed = idx + 1;
    const inPlayoffs = hasPlayoffs && medianSeed <= league.playoffTeams;
    const hasBye = hasPlayoffs && medianSeed <= league.playoffByes;
    const seedDelta = row.manager.seed - medianSeed;
    let playoffChange: MedianStanding['playoffChange'];
    if (!hasPlayoffs) playoffChange = 'same-out';
    else if (inPlayoffs && !row.manager.inPlayoffs) playoffChange = 'in';
    else if (!inPlayoffs && row.manager.inPlayoffs) playoffChange = 'out';
    else if (inPlayoffs) playoffChange = 'same-in';
    else playoffChange = 'same-out';

    return {
      ...row,
      medianSeed,
      inPlayoffs,
      hasBye,
      seedDelta,
      playoffChange,
    };
  });

  const playoffTeams = hasPlayoffs ? standings.slice(0, league.playoffTeams) : [];
  const outsideTeams = hasPlayoffs ? standings.slice(league.playoffTeams) : [];
  const bottomTeams = standings.slice(-3);
  const knockedIn = hasPlayoffs ? standings.filter((s) => s.playoffChange === 'in') : [];
  const knockedOut = hasPlayoffs ? standings.filter((s) => s.playoffChange === 'out') : [];
  const samePlayoffField = !hasPlayoffs || (knockedIn.length === 0 && knockedOut.length === 0);

  const biggestRiser =
    [...standings].sort(
      (a, b) => b.seedDelta - a.seedDelta || b.manager.pfOfficial - a.manager.pfOfficial
    )[0] ?? standings[0];
  const biggestFaller =
    [...standings].sort(
      (a, b) => a.seedDelta - b.seedDelta || a.manager.pfOfficial - b.manager.pfOfficial
    )[0] ?? standings[0];

  return {
    standings,
    playoffTeams,
    outsideTeams,
    bottomTeams,
    knockedIn,
    knockedOut,
    samePlayoffField,
    biggestRiser,
    biggestFaller,
    totalGames: alreadyMedian ? numWeeks : numWeeks * 2,
    mode,
  };
}
