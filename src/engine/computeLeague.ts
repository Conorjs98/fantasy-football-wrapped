import type {
  DivisionSummary,
  DraftPickSummary,
  DraftTeamSummary,
  HighlightsData,
  InjuryEvent,
  InjuryTeamSummary,
  LeagueCapabilities,
  LeagueDataset,
  ManagerData,
  ManagerWaiverSummary,
  PlayerStat,
  PlayoffMatchup,
  PrevSeasonSummary,
  TradeRecord,
  TradeReplayWeek,
  TradeSide,
  WaiverClaimRecord,
  WaiverGame,
  WeekEntry,
  WrappedBundle,
} from '../types';
import type { RawLeaguePayload, SleeperMatchup, SleeperTransaction } from './sleeperApi';
import { playerAvatarUrl, sleeperAvatarUrl } from './sleeperApi';
import {
  getPlayerInfo,
  getStarterSlots,
  isLegalLineup,
  scorePlayerWeek,
  solveOptimalLineup,
} from './optimalLineup';
import { generateRoastNarrative } from './roastEngine';

const ACCENT_PALETTE = [
  '#00CEB8',
  '#38BDF8',
  '#34D399',
  '#FBBF24',
  '#2DD4BF',
  '#F472B6',
  '#FB7185',
  '#F97316',
  '#A78BFA',
  '#FF5A79',
  '#22D3EE',
  '#F43F5E',
  '#818CF8',
  '#FACC15',
  '#4ADE80',
  '#E879F9',
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function cents(n: number): number {
  return Math.round(n * 100);
}

function medianOf(nums: number[]): number {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function slugify(name: string, rid: number, used: Set<string>): string {
  const base = name.toLowerCase().replace(/[^a-z0-9_-]/g, '') || `team-${rid}`;
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  const alt = `${base}-${rid}`;
  used.add(alt);
  return alt;
}

function formatRecord(w: number, l: number, t = 0): string {
  return t > 0 ? `${w}–${l}–${t}` : `${w}–${l}`;
}

export function computeWrappedBundle(raw: RawLeaguePayload): WrappedBundle {
  const {
    league,
    users,
    rosters,
    bracket,
    matchupsByWeek,
    transactionsByWeek,
    draft,
    draftPicks,
    prevLeague,
    players,
    weeklyStats,
    weeklyInjuries,
    regWeeks,
  } = raw;

  const weekNums = raw.weekNums?.length
    ? raw.weekNums
    : Array.from({ length: regWeeks }, (_, i) => i + 1);
  const numWeeks = weekNums.length;
  const startWeek = weekNums[0] ?? 1;
  const endWeek = weekNums[numWeeks - 1] ?? regWeeks;
  const weekIndexMap = new Map(weekNums.map((w, idx) => [w, idx]));
  const matchupsForWeek = (w: number): SleeperMatchup[] => {
    const idx = weekIndexMap.get(w);
    return idx != null ? matchupsByWeek[idx] || [] : [];
  };

  const umap = new Map(users.map((u) => [u.user_id, u]));
  const starterSlots = getStarterSlots(league.roster_positions);
  const numTeams = rosters.length;
  const numDivisions = league.settings.divisions || 0;
  const waiverTypeNum = league.settings.waiver_type ?? 0;
  const waiverType: 'faab' | 'rolling' | 'reverse' =
    waiverTypeNum === 2 ? 'faab' : waiverTypeNum === 1 ? 'reverse' : 'rolling';
  const faabBudget = league.settings.waiver_budget ?? 100;
  const isBestBall = league.settings.best_ball === 1;
  const hasLeagueMedian = league.settings.league_average_match === 1;
  const hasNoPlayoffs = league.settings.playoff_week_start === 0;
  const playoffTeams = hasNoPlayoffs
    ? 0
    : Math.min(numTeams, league.settings.playoff_teams ?? (numTeams >= 10 ? 6 : 4));
  const playoffWeekStart = hasNoPlayoffs
    ? 0
    : league.settings.playoff_week_start || endWeek + 1;
  // Determine number of first-round byes from bracket or standard power-of-2 math
  const bracketPow = playoffTeams <= 2 ? 2 : playoffTeams <= 4 ? 4 : playoffTeams <= 8 ? 8 : 16;
  const playoffByes = playoffTeams > 2 && playoffTeams < bracketPow ? bracketPow - playoffTeams : 0;

  // Map prior season stats by owner_id
  const prevByOwner = new Map<string, PrevSeasonSummary>();
  let defendingChamp: string | null = null;
  if (prevLeague && prevLeague.rosters.length) {
    const prevSorted = [...prevLeague.rosters].sort((a, b) => {
      const aw = (a.settings.wins || 0) + (a.settings.ties || 0) * 0.5;
      const bw = (b.settings.wins || 0) + (b.settings.ties || 0) * 0.5;
      if (bw !== aw) return bw - aw;
      const apf = (a.settings.fpts || 0) + (a.settings.fpts_decimal || 0) / 100;
      const bpf = (b.settings.fpts || 0) + (b.settings.fpts_decimal || 0) / 100;
      return bpf - apf;
    });
    const champGame = prevLeague.bracket.find((g) => g.m === 1 || (g.r === Math.max(...prevLeague.bracket.map((x) => x.r), 0) && g.w));
    // Sleeper winners_bracket: championship game is the highest round with match id of lowest number in that round (usually m=1 or highest r with w)
    const maxR = prevLeague.bracket.reduce((m, g) => Math.max(m, g.r), 0);
    const finalMatch = prevLeague.bracket.find((g) => g.r === maxR && g.w) || champGame;
    const champRid = Number(league.metadata?.latest_league_winner_roster_id) || finalMatch?.w || null;
    const runnerUpRid = finalMatch?.l || null;

    prevSorted.forEach((pr, idx) => {
      if (!pr.owner_id) return;
      const pf = round2((pr.settings.fpts || 0) + (pr.settings.fpts_decimal || 0) / 100);
      const wasChampion = champRid !== null && pr.roster_id === champRid;
      const wasRunnerUp = runnerUpRid !== null && pr.roster_id === runnerUpRid;
      prevByOwner.set(pr.owner_id, {
        season: prevLeague.season,
        wins: pr.settings.wins || 0,
        losses: pr.settings.losses || 0,
        ties: pr.settings.ties || 0,
        pf,
        rank: idx + 1,
        wasChampion,
        wasRunnerUp,
      });
      if (wasChampion) {
        const curUser = umap.get(pr.owner_id);
        if (curUser) defendingChamp = curUser.display_name;
      }
    });
  }

  // Division name map
  const divNameMap = new Map<number, string>();
  if (numDivisions >= 2) {
    for (let d = 1; d <= numDivisions; d++) {
      const label = league.metadata?.[`division_${d}`]?.trim() || `Division ${d}`;
      divNameMap.set(d, label);
    }
  }

  // Build base team metadata
  const usedSlugs = new Set<string>();
  const baseById = new Map<
    number,
    {
      rosterId: number;
      slug: string;
      displayName: string;
      coOwners: string[];
      teamName: string;
      division: string | null;
      divisionId: number | null;
      wins: number;
      losses: number;
      ties: number;
      pfOfficial: number;
      paOfficial: number;
      maxPfOfficial: number;
      faabUsed: number;
      faabRemaining: number;
      recordString: string;
      streak: string;
      avatar: string | null;
      fallbackAvatar: string | null;
      prevSeason: PrevSeasonSummary | null;
    }
  >();

  for (const r of rosters) {
    const rid = r.roster_id;
    const u = r.owner_id ? umap.get(r.owner_id) : undefined;
    const s = r.settings || {};
    const m = r.metadata || {};
    const displayName = u?.display_name || `Team ${rid}`;
    const teamName = (u?.metadata?.team_name || displayName).trim();
    const coOwners = (r.co_owners || [])
      .map((cid) => umap.get(cid)?.display_name)
      .filter((x): x is string => Boolean(x));
    const customAv = u?.metadata?.avatar ? sleeperAvatarUrl(u.metadata.avatar) : null;
    const stdAv = sleeperAvatarUrl(u?.avatar);
    const divId = numDivisions >= 2 && s.division ? s.division : null;
    const divName = divId ? divNameMap.get(divId) || `Division ${divId}` : null;
    const faabUsed = s.waiver_budget_used || 0;

    baseById.set(rid, {
      rosterId: rid,
      slug: slugify(displayName, rid, usedSlugs),
      displayName,
      coOwners,
      teamName,
      division: divName,
      divisionId: divId,
      wins: s.wins || 0,
      losses: s.losses || 0,
      ties: s.ties || 0,
      pfOfficial: round2((s.fpts || 0) + (s.fpts_decimal || 0) / 100),
      paOfficial: round2((s.fpts_against || 0) + (s.fpts_against_decimal || 0) / 100),
      maxPfOfficial: round2((s.ppts || 0) + (s.ppts_decimal || 0) / 100),
      faabUsed,
      faabRemaining: Math.max(0, faabBudget - faabUsed),
      recordString: m.record || '',
      streak: m.streak || '',
      avatar: customAv || stdAv,
      fallbackAvatar: stdAv,
      prevSeason: r.owner_id ? prevByOwner.get(r.owner_id) || null : null,
    });
  }

  const rids = [...baseById.keys()];

  const makePlayerStat = (pid: string, extra?: Partial<PlayerStat>): PlayerStat => {
    const info = getPlayerInfo(players, pid);
    return {
      id: pid,
      name: info.name,
      pos: info.pos,
      team: info.team,
      photo: playerAvatarUrl(pid, info.pos),
      ...extra,
    };
  };

  // Matchup & weekly scoring pass
  const weeklyScores = new Map<number, Map<number, number>>();
  const weeklyOpp = new Map<number, Map<number, number>>();
  const weeklyOppScores = new Map<number, Map<number, number>>();
  const weeklyWon = new Map<number, Map<number, boolean>>();
  const weeklyTied = new Map<number, Map<number, boolean>>();
  const weeklyOpt = new Map<number, Map<number, number>>();
  const weeklyBenchLeft = new Map<number, Map<number, number>>();

  const allPlayW = new Map<number, number>();
  const allPlayL = new Map<number, number>();
  const allPlayT = new Map<number, number>();
  const h2hWins = new Map<number, number>();
  const h2hLosses = new Map<number, number>();
  const h2hTies = new Map<number, number>();

  const h2h = new Map<number, Map<number, { w: number; l: number; t: number; pf: number; pa: number }>>();
  const starterPts = new Map<number, Map<string, number>>();
  const starterGames = new Map<number, Map<string, number>>();
  const wk1Rosters = new Map<number, Set<string>>();

  const bestPlayerGame = new Map<number, { pts: number; week: number; pid: string }>();
  const worstStarterDud = new Map<number, { pts: number; week: number; pid: string }>();
  const bestBenchGame = new Map<number, { pts: number; week: number; pid: string; won: boolean }>();
  const worstSwap = new Map<
    number,
    {
      scoreKey: number;
      gain: number;
      week: number;
      startedPid: string;
      startedPts: number;
      benchedPid: string;
      benchedPts: number;
      costWin: boolean;
      lossMargin: number;
    }
  >();
  const lineupChanges: Record<number, { week: number; out: string; incoming: string; gain: number; score: number; flip: boolean }[]> = {};
  const allPlayerGames: { points: number; week: number; owner: number; id: string }[] = [];
  const matchupGames: {
    week: number;
    winnerId: number;
    loserId: number;
    winnerPts: number;
    loserPts: number;
    margin: number;
  }[] = [];

  for (const rid of rids) {
    weeklyScores.set(rid, new Map());
    weeklyOpp.set(rid, new Map());
    weeklyOppScores.set(rid, new Map());
    weeklyWon.set(rid, new Map());
    weeklyTied.set(rid, new Map());
    weeklyOpt.set(rid, new Map());
    weeklyBenchLeft.set(rid, new Map());
    allPlayW.set(rid, 0);
    allPlayL.set(rid, 0);
    allPlayT.set(rid, 0);
    h2hWins.set(rid, 0);
    h2hLosses.set(rid, 0);
    h2hTies.set(rid, 0);
    h2h.set(rid, new Map());
    starterPts.set(rid, new Map());
    starterGames.set(rid, new Map());
    lineupChanges[rid] = [];
  }

  for (let wIdx = 0; wIdx < weekNums.length; wIdx++) {
    const w = weekNums[wIdx];
    const ms = matchupsByWeek[wIdx] || [];
    const byMid = new Map<number, SleeperMatchup[]>();

    for (const m of ms) {
      const rid = m.roster_id;
      if (!baseById.has(rid)) continue;
      if (wIdx === 0) wk1Rosters.set(rid, new Set(m.players || []));

      const starters = m.starters || [];
      const spts = m.starters_points || [];
      const pp: Record<string, number> = { ...(m.players_points || {}) };

      // Reconcile any starter missing from players_points
      starters.forEach((pid, idx) => {
        if (pid && pid !== '0' && pp[pid] == null && spts[idx] != null) {
          pp[pid] = spts[idx];
        }
      });

      const pts = round2(m.points ?? spts.reduce((a, b) => a + (b || 0), 0));
      weeklyScores.get(rid)!.set(w, pts);

      if (m.matchup_id != null) {
        const grp = byMid.get(m.matchup_id) || [];
        grp.push({ ...m, points: pts, players_points: pp, starters, starters_points: spts });
        byMid.set(m.matchup_id, grp);
      }

      // Optimal lineup
      const cands = Object.entries(pp).map(([pid, val]) => {
        const info = getPlayerInfo(players, pid);
        return { id: pid, pos: info.pos, elig: info.elig, pts: Number(val || 0) };
      });
      const opt = solveOptimalLineup(starterSlots, cands);
      const optVal = Math.max(pts, opt.total);
      weeklyOpt.get(rid)!.set(w, optVal);
      weeklyBenchLeft.get(rid)!.set(w, round2(Math.max(0, optVal - pts)));

      // Starter stats
      const spMap = starterPts.get(rid)!;
      const sgMap = starterGames.get(rid)!;
      for (let i = 0; i < starters.length; i++) {
        const pid = starters[i];
        if (!pid || pid === '0') continue;
        const val = round2(spts[i] ?? pp[pid] ?? 0);
        spMap.set(pid, round2((spMap.get(pid) || 0) + val));
        sgMap.set(pid, (sgMap.get(pid) || 0) + 1);

        const curBest = bestPlayerGame.get(rid);
        if (!curBest || val > curBest.pts) bestPlayerGame.set(rid, { pts: val, week: w, pid });
        const curWorst = worstStarterDud.get(rid);
        if (!curWorst || val < curWorst.pts) worstStarterDud.set(rid, { pts: val, week: w, pid });
        allPlayerGames.push({ points: val, week: w, owner: rid, id: pid });
      }
    }

    // All-play for week w
    for (const r1 of rids) {
      const s1 = weeklyScores.get(r1)!.get(w) ?? 0;
      for (const r2 of rids) {
        if (r1 === r2) continue;
        const s2 = weeklyScores.get(r2)!.get(w) ?? 0;
        if (s1 > s2) allPlayW.set(r1, allPlayW.get(r1)! + 1);
        else if (s1 < s2) allPlayL.set(r1, allPlayL.get(r1)! + 1);
        else allPlayT.set(r1, allPlayT.get(r1)! + 1);
      }
    }

    // Matchup pairs & start/sit swaps
    for (const pair of byMid.values()) {
      if (pair.length !== 2) continue;
      const [a, b] = pair;
      const pa = round2(a.points || 0);
      const pb = round2(b.points || 0);
      const ra = a.roster_id;
      const rb = b.roster_id;
      const tied = Math.abs(pa - pb) < 0.005;
      const margin = round2(Math.abs(pa - pb));

      weeklyOpp.get(ra)!.set(w, rb);
      weeklyOpp.get(rb)!.set(w, ra);
      weeklyOppScores.get(ra)!.set(w, pb);
      weeklyOppScores.get(rb)!.set(w, pa);
      weeklyWon.get(ra)!.set(w, pa > pb);
      weeklyWon.get(rb)!.set(w, pb > pa);
      weeklyTied.get(ra)!.set(w, tied);
      weeklyTied.get(rb)!.set(w, tied);

      const recAB = h2h.get(ra)!.get(rb) || { w: 0, l: 0, t: 0, pf: 0, pa: 0 };
      const recBA = h2h.get(rb)!.get(ra) || { w: 0, l: 0, t: 0, pf: 0, pa: 0 };
      recAB.pf = round2(recAB.pf + pa);
      recAB.pa = round2(recAB.pa + pb);
      recBA.pf = round2(recBA.pf + pb);
      recBA.pa = round2(recBA.pa + pa);

      if (tied) {
        recAB.t += 1;
        recBA.t += 1;
        h2hTies.set(ra, h2hTies.get(ra)! + 1);
        h2hTies.set(rb, h2hTies.get(rb)! + 1);
      } else {
        const winner = pa > pb ? ra : rb;
        const loser = pa > pb ? rb : ra;
        const wPts = pa > pb ? pa : pb;
        const lPts = pa > pb ? pb : pa;
        if (winner === ra) {
          recAB.w += 1;
          recBA.l += 1;
        } else {
          recAB.l += 1;
          recBA.w += 1;
        }
        h2hWins.set(winner, h2hWins.get(winner)! + 1);
        h2hLosses.set(loser, h2hLosses.get(loser)! + 1);
        matchupGames.push({ week: w, winnerId: winner, loserId: loser, winnerPts: wPts, loserPts: lPts, margin });
      }
      h2h.get(ra)!.set(rb, recAB);
      h2h.get(rb)!.set(ra, recBA);

      // Start/sit swap analysis (skip for Best Ball where Sleeper sets optimal lineups)
      if (!isBestBall) {
        for (const [mObj, oppPts] of [
          [a, pb],
          [b, pa],
        ] as const) {
          const rid = mObj.roster_id;
          const myPts = round2(mObj.points || 0);
          const won = myPts > oppPts;
          const diffGame = round2(oppPts - myPts);
          const starters = mObj.starters || [];
          const spts = mObj.starters_points || [];
          const sset = new Set(starters);
          const pp = mObj.players_points || {};
          const actualCents = cents(myPts);
          const oppCents = cents(oppPts);

          let bestWkChange: { week: number; out: string; incoming: string; gain: number; score: number; flip: boolean } | null = null;

          for (const [bpid, rawBp] of Object.entries(pp)) {
            if (sset.has(bpid)) continue;
            const bp = round2(rawBp || 0);
            const curBench = bestBenchGame.get(rid);
            if (!curBench || bp > curBench.pts) {
              bestBenchGame.set(rid, { pts: bp, week: w, pid: bpid, won });
            }
            const bInfo = getPlayerInfo(players, bpid);
            if (!bInfo.elig.length) continue;

            for (let i = 0; i < starters.length; i++) {
              const spid = starters[i];
              const sp = round2(spts[i] ?? (spid && spid !== '0' ? pp[spid] : 0) ?? 0);
              const gain = round2(bp - sp);
              if (gain <= 0) continue;

              // Validate full lineup legality after swap
              const testEligs = starters
                .map((p, j) => (j === i ? bInfo.elig : p && p !== '0' ? getPlayerInfo(players, p).elig : []))
                .filter((e) => e.length > 0);
              if (!isLegalLineup(starterSlots, testEligs)) continue;

              const gainCents = cents(bp) - cents(sp);
              const flip = Math.sign(actualCents + gainCents - oppCents) > Math.sign(actualCents - oppCents);
              if (!bestWkChange || gainCents > bestWkChange.gain) {
                bestWkChange = {
                  week: w,
                  out: spid && spid !== '0' ? getPlayerInfo(players, spid).name : 'Empty slot',
                  incoming: bInfo.name,
                  gain: gainCents,
                  score: round2((actualCents + gainCents) / 100),
                  flip,
                };
              }

              if (spid && spid !== '0') {
                const costWin = !won && gain > diffGame;
                const scoreKey = gain + (costWin ? 25 : 0);
                const cur = worstSwap.get(rid);
                if (!cur || scoreKey > cur.scoreKey) {
                  worstSwap.set(rid, {
                    scoreKey,
                    gain,
                    week: w,
                    startedPid: spid,
                    startedPts: sp,
                    benchedPid: bpid,
                    benchedPts: bp,
                    costWin,
                    lossMargin: round2(Math.abs(diffGame)),
                  });
                }
              }
            }
          }

          if (bestWkChange) lineupChanges[rid].push(bestWkChange);
        }
      }
    }
  }

  for (const list of Object.values(lineupChanges)) {
    list.sort((a, b) => Number(b.flip) - Number(a.flip) || b.gain - a.gain);
  }

  // Reconcile official PF if a league has post-season games included in rosters.settings.fpts
  // Use regular-season weekly sum as canonical regular-season PF/PA so charts and totals always match!
  for (const rid of rids) {
    const b = baseById.get(rid)!;
    const sumPf = round2([...weeklyScores.get(rid)!.values()].reduce((s, v) => s + v, 0));
    const sumPa = round2([...weeklyOppScores.get(rid)!.values()].reduce((s, v) => s + v, 0));
    if (Math.abs(sumPf - b.pfOfficial) > 0.05) {
      b.pfOfficial = sumPf;
      b.paOfficial = sumPa;
    }
    const playedH2hWeeks = weeklyOpp.get(rid)!.size;
    if (
      !hasLeagueMedian &&
      playedH2hWeeks > 0 &&
      h2hWins.get(rid)! + h2hLosses.get(rid)! + h2hTies.get(rid)! === playedH2hWeeks
    ) {
      b.wins = h2hWins.get(rid)!;
      b.losses = h2hLosses.get(rid)!;
      b.ties = h2hTies.get(rid)!;
    }
  }

  // Transactions pass
  const mgrMoves = new Map<number, number>();
  const mgrTrades = new Map<number, number>();
  const mgrFailedWaivers = new Map<number, number>();
  const mgrFaabUsed = new Map<number, number>();
  const mgrFaabDelta = new Map<number, number>();
  const mgrPlayerAdds = new Map<number, Map<string, number>>();
  const waiverWinsByRid = new Map<number, { bid: number; week: number; pid: string }[]>();
  const acquiredVia = new Map<number, Map<string, { type: string; week: number; bid: number }>>();
  const bidsLeaderboard: HighlightsData['bids'] = [];
  let totalFaabSpent = 0;

  for (const rid of rids) {
    mgrMoves.set(rid, 0);
    mgrTrades.set(rid, 0);
    mgrFailedWaivers.set(rid, 0);
    mgrFaabUsed.set(rid, 0);
    mgrFaabDelta.set(rid, 0);
    mgrPlayerAdds.set(rid, new Map());
    waiverWinsByRid.set(rid, []);
    acquiredVia.set(rid, new Map());
  }

  const allCompleteTx: (SleeperTransaction & { weekIdx: number })[] = [];
  for (let wIdx = 0; wIdx < weekNums.length; wIdx++) {
    const w = weekNums[wIdx];
    const txns = transactionsByWeek[wIdx] || [];
    for (const t of txns) {
      if (t.status === 'complete') {
        allCompleteTx.push({ ...t, weekIdx: w });
        if (t.type === 'waiver' || t.type === 'free_agent') {
          const rid = t.roster_ids?.[0];
          if (rid == null || !baseById.has(rid)) continue;
          mgrMoves.set(rid, mgrMoves.get(rid)! + 1);
          const bid = t.settings?.waiver_bid || 0;
          if (t.type === 'waiver') {
            totalFaabSpent += bid;
            mgrFaabUsed.set(rid, mgrFaabUsed.get(rid)! + bid);
          }
          for (const pid of Object.keys(t.adds || {})) {
            const pAdds = mgrPlayerAdds.get(rid)!;
            pAdds.set(pid, (pAdds.get(pid) || 0) + 1);
            if (!acquiredVia.get(rid)!.has(pid)) {
              acquiredVia.get(rid)!.set(pid, { type: t.type, week: w, bid });
            }
            if (t.type === 'waiver') {
              waiverWinsByRid.get(rid)!.push({ bid, week: w, pid });
              if (bid > 0) {
                const competing = txns.filter(
                  (x) =>
                    x.type === 'waiver' &&
                    x.status === 'failed' &&
                    x.adds?.[pid] != null &&
                    Math.abs((x.status_updated || 0) - (t.status_updated || 0)) < 120000
                );
                const next = Math.max(0, ...competing.map((x) => x.settings?.waiver_bid || 0));
                const info = getPlayerInfo(players, pid);
                bidsLeaderboard.push({
                  id: pid,
                  name: info.name,
                  photo: playerAvatarUrl(pid, info.pos),
                  value: bid,
                  week: w,
                  owner: rid,
                  next,
                });
              }
            }
          }
        } else if (t.type === 'trade') {
          for (const rid of t.roster_ids || []) {
            if (baseById.has(rid)) mgrTrades.set(rid, mgrTrades.get(rid)! + 1);
          }
          for (const wb of t.waiver_budget || []) {
            const amt = wb.amount || 0;
            if (amt <= 0) continue;
            if (baseById.has(wb.sender)) mgrFaabDelta.set(wb.sender, mgrFaabDelta.get(wb.sender)! - amt);
            if (baseById.has(wb.receiver)) mgrFaabDelta.set(wb.receiver, mgrFaabDelta.get(wb.receiver)! + amt);
          }
          for (const [pid, rid] of Object.entries(t.adds || {})) {
            if (baseById.has(rid)) acquiredVia.get(rid)!.set(pid, { type: 'trade', week: w, bid: 0 });
          }
        }
      } else if (t.type === 'waiver' && t.status === 'failed') {
        const rid = t.roster_ids?.[0];
        if (rid != null && baseById.has(rid)) {
          mgrFailedWaivers.set(rid, mgrFailedWaivers.get(rid)! + 1);
        }
      }
    }
  }
  allCompleteTx.sort((a, b) => (a.status_updated || 0) - (b.status_updated || 0));

  // Rankings & playoff seeding
  const pfRanks = new Map<number, number>();
  [...rids]
    .sort((a, b) => baseById.get(b)!.pfOfficial - baseById.get(a)!.pfOfficial)
    .forEach((rid, i) => pfRanks.set(rid, i + 1));

  const paRanks = new Map<number, number>();
  [...rids]
    .sort((a, b) => baseById.get(b)!.paOfficial - baseById.get(a)!.paOfficial)
    .forEach((rid, i) => paRanks.set(rid, i + 1));

  const effMap = new Map<number, number>();
  for (const rid of rids) {
    const optSum = [...weeklyOpt.get(rid)!.values()].reduce((s, v) => s + v, 0);
    const pf = baseById.get(rid)!.pfOfficial;
    effMap.set(rid, optSum > 0 ? Math.min(100, Math.round((1000 * pf) / optSum) / 10) : 100);
  }
  const effRanks = new Map<number, number>();
  [...rids].sort((a, b) => effMap.get(b)! - effMap.get(a)!).forEach((rid, i) => effRanks.set(rid, i + 1));

  const cmpStanding = (a: number, b: number) => {
    const ta = baseById.get(a)!;
    const tb = baseById.get(b)!;
    const wa = ta.wins + ta.ties * 0.5;
    const wb = tb.wins + tb.ties * 0.5;
    if (wb !== wa) return wb - wa;
    return tb.pfOfficial - ta.pfOfficial;
  };

  // Division summaries & seeding
  const divisions: DivisionSummary[] = [];
  let overallOrder: number[];
  if (numDivisions >= 2) {
    const divWinners: number[] = [];
    for (let d = 1; d <= numDivisions; d++) {
      const members = rids.filter((r) => baseById.get(r)!.divisionId === d).sort(cmpStanding);
      if (!members.length) continue;
      divWinners.push(members[0]);
      const dw = members.reduce((s, r) => s + baseById.get(r)!.wins, 0);
      const dl = members.reduce((s, r) => s + baseById.get(r)!.losses, 0);
      const dt = members.reduce((s, r) => s + baseById.get(r)!.ties, 0);
      const above500 = members.filter((r) => baseById.get(r)!.wins > baseById.get(r)!.losses).length;
      divisions.push({
        id: d,
        name: divNameMap.get(d) || `Division ${d}`,
        wins: dw,
        losses: dl,
        ties: dt,
        record: formatRecord(dw, dl, dt),
        above500Count: above500,
        teamCount: members.length,
        winnerRosterId: members[0],
      });
    }
    divWinners.sort(cmpStanding);
    const rest = rids.filter((r) => !divWinners.includes(r)).sort(cmpStanding);
    overallOrder = [...divWinners, ...rest];
  } else {
    overallOrder = [...rids].sort(cmpStanding);
  }
  const seedMap = new Map<number, number>();
  overallOrder.forEach((rid, i) => seedMap.set(rid, i + 1));

  // Normalize bracket matchups
  const bracketOut: PlayoffMatchup[] = (bracket || []).map((g) => ({
    round: g.r,
    matchId: g.m,
    t1: g.t1,
    t2: g.t2,
    winner: g.w,
    loser: g.l,
  }));

  const maxBracketRound = bracketOut.reduce((m, g) => Math.max(m, g.round), 0);
  const championshipFinished =
    maxBracketRound > 0 && bracketOut.some((g) => g.round === maxBracketRound && g.winner != null);
  const lastScoredLeg = league.settings.last_scored_leg || league.settings.leg || 0;
  const playoffPhase: LeagueDataset['league']['playoffPhase'] =
    playoffTeams === 0
      ? 'none'
      : league.status === 'complete' || championshipFinished
        ? 'complete'
        : league.status === 'post_season' ||
            bracketOut.some((g) => g.winner != null) ||
            (playoffWeekStart > 0 && lastScoredLeg >= playoffWeekStart)
          ? 'in_progress'
          : 'upcoming';

  // Build waiver stint analysis (supports FAAB and non-FAAB waivers)
  const waiverClaims: WaiverClaimRecord[] = [];
  const usedSignatures = new Set<string>();
  const txChrono = allCompleteTx;
  for (let idx = 0; idx < txChrono.length; idx++) {
    const t = txChrono[idx];
    if (t.type !== 'waiver' && (waiverType === 'faab' || t.type !== 'free_agent')) continue;
    for (const [pid, owner] of Object.entries(t.adds || {})) {
      if (!baseById.has(owner)) continue;
      const until = txChrono.slice(idx + 1).find((x) => x.drops?.[pid] === owner);
      const from = Math.max(startWeek, Math.min(endWeek, t.weekIdx));
      const untilWk = until ? Math.min(endWeek, until.weekIdx) : null;
      const games: WaiverGame[] = [];
      for (const w of weekNums) {
        if (w < from) continue;
        if (untilWk != null && w > untilWk) break;
        const sig = `${owner}-${pid}-${w}`;
        if (usedSignatures.has(sig)) continue;
        const wkMs = matchupsForWeek(w);
        const m = wkMs.find((x) => x.roster_id === owner);
        if (!m || !(m.players || []).includes(pid)) continue;
        const opp =
          m.matchup_id != null
            ? wkMs.find((x) => x.matchup_id === m.matchup_id && x.roster_id !== owner)
            : undefined;
        const margin = opp ? round2((m.points || 0) - (opp.points || 0)) : 0;
        const started = (m.starters || []).includes(pid);
        const pts = round2(m.players_points?.[pid] || 0);
        usedSignatures.add(sig);
        games.push({ week: w, started, pts, margin });
      }
      if (!games.length) continue;
      const starts = games.filter((g) => g.started);
      const total = round2(starts.reduce((s, g) => s + g.pts, 0));
      const info = getPlayerInfo(players, pid);
      waiverClaims.push({
        owner,
        id: pid,
        name: info.name,
        pos: info.pos,
        photo: playerAvatarUrl(pid, info.pos),
        bid: t.settings?.waiver_bid || 0,
        from,
        until: untilWk,
        out: until?.type,
        total,
        starts,
        games,
      });
    }
  }

  const waiverStarters = waiverClaims.filter((c) => c.starts.length > 0);
  const bustBidFloor = Math.max(10, Math.round(faabBudget * 0.25));
  const isWaiverBust = (c: WaiverClaimRecord) =>
    waiverType === 'faab' &&
    c.bid >= bustBidFloor &&
    c.games.length >= 3 &&
    c.total < 15 &&
    c.total < c.bid * 0.5 &&
    c.out !== 'trade' &&
    !c.starts.some((g) => g.margin > 0 && g.pts >= g.margin);

  const waiversOut: ManagerWaiverSummary[] = overallOrder.map((rid) => {
    const eligible = waiverStarters
      .filter((c) => c.owner === rid)
      .sort((a, b) => b.total - a.total || a.bid - b.bid);
    const best = eligible[0] || null;
    const worst =
      waiverClaims
        .filter((c) => c.owner === rid && (!best || c.id !== best.id) && isWaiverBust(c))
        .sort((a, b) => b.bid - a.bid || a.total - b.total)[0] || null;
    const peak = best ? best.starts.reduce((a, b) => (a.pts > b.pts ? a : b)) : null;
    const rank = best ? 1 + waiverStarters.filter((c) => c.total > best.total).length : 0;
    return { owner: rid, best, peak, worst, rank, field: waiverStarters.length };
  });

  // Build trades + counterfactual trade replays (when weeklyStats is available)
  const rawTrades = allCompleteTx.filter((t) => t.type === 'trade');
  const swapKey = (obj: Record<string, number> | null) =>
    JSON.stringify(Object.entries(obj || {}).sort(([a], [b]) => a.localeCompare(b)));
  const reversedSet = new Set<string>();
  for (const t of rawTrades) {
    const inv = rawTrades.find(
      (x) =>
        x.transaction_id !== t.transaction_id &&
        Math.abs(x.weekIdx - t.weekIdx) <= 1 &&
        Object.keys(t.adds || {}).length > 0 &&
        swapKey(x.adds) === swapKey(t.drops) &&
        swapKey(x.drops) === swapKey(t.adds)
    );
    if (inv) reversedSet.add(t.transaction_id);
  }

  // Helper to score any player in week w (from matchups first, then static weeklyStats)
  const scoreWeekLookup = (w: number, pid: string): number => {
    const wkMs = matchupsForWeek(w);
    for (const m of wkMs) {
      if (m.players_points && m.players_points[pid] != null) return m.players_points[pid];
    }
    const st = weeklyStats?.[String(w)]?.[pid];
    if (st) return scorePlayerWeek(st, league.scoring_settings || {});
    return 0;
  };

  // Precompute median free-agent replacement per position per week if weeklyStats available
  const replacementByWeek = new Map<number, Map<string, number>>();
  if (weeklyStats) {
    for (const w of weekNums) {
      const wkStats = weeklyStats[String(w)] || {};
      const rostered = new Set(matchupsForWeek(w).flatMap((m) => m.players || []));
      const posScores = new Map<string, number[]>();
      for (const [pid, st] of Object.entries(wkStats)) {
        if (rostered.has(pid)) continue;
        const info = getPlayerInfo(players, pid);
        const qualified = info.pos === 'QB' ? (st.pass_att || 0) >= 10 : (st.off_snp || 0) > 0 || (st.gp || 0) > 0;
        if (!qualified) continue;
        const pts = scorePlayerWeek(st, league.scoring_settings || {});
        const arr = posScores.get(info.pos) || [];
        arr.push(pts);
        posScores.set(info.pos, arr);
      }
      const repMap = new Map<string, number>();
      for (const [pos, arr] of posScores.entries()) {
        repMap.set(pos, round2(medianOf(arr)));
      }
      replacementByWeek.set(w, repMap);
    }
  }

  const tradesOut: TradeRecord[] = rawTrades.map((t, idx) => {
    const isRev = reversedSet.has(t.transaction_id);
    const dateStr = new Date(t.status_updated || Date.now()).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const sides: TradeSide[] = (t.roster_ids || []).map((rid) => {
      const cash = (t.waiver_budget || [])
        .filter((b) => b.receiver === rid)
        .reduce((s, b) => s + (b.amount || 0), 0);
      const picks = (t.draft_picks || [])
        .filter((p) => p.owner_id === rid)
        .map((p) => `${p.season} Rd ${p.round}`);
      const received = Object.entries(t.adds || {})
        .filter(([, owner]) => owner === rid)
        .map(([pid]) => {
          const info = getPlayerInfo(players, pid);
          return { id: pid, name: info.name, photo: playerAvatarUrl(pid, info.pos) };
        });
      return {
        id: rid,
        cash,
        picks,
        received,
        rows: [],
        net: 0,
        wins: 0,
        reason: '',
        note: '',
      };
    });

    // Counterfactual replay for 2-team non-reversed trades with players on both sides
    const canReplay = !isRev && sides.length === 2 && Boolean(weeklyStats);
    const movedAll = sides.flatMap((s) => s.received.map((p) => p.id));

    for (const side of sides) {
      const incoming = side.received.map((p) => p.id);
      const sent = sides
        .filter((s) => s !== side)
        .flatMap((s) => s.received.map((p) => p.id));
      const hasPicks = side.picks.length > 0 || sides.some((s) => s !== side && s.picks.length > 0);

      if (isRev) {
        side.reason = 'Reversed';
        continue;
      }
      if (!incoming.length || !sent.length) {
        side.reason = hasPicks ? 'Pick deal' : 'One-way';
        continue;
      }
      if (!canReplay) {
        side.reason = sides.length > 2 ? `${sides.length}-team deal` : 'No stats';
        continue;
      }

      const startWk = Math.max(startWeek, t.weekIdx);
      const rows: TradeReplayWeek[] = [];

      for (const w of weekNums) {
        if (w < startWk) continue;
        const wkMs = matchupsForWeek(w);
        const teamM = wkMs.find((m) => m.roster_id === side.id);
        const oppM =
          teamM && teamM.matchup_id != null
            ? wkMs.find((m) => m.matchup_id === teamM.matchup_id && m.roster_id !== side.id)
            : null;
        if (!teamM || !oppM) continue;
        const rosterIds = teamM.players || [];
        // If any sent player is still on the roster (trade executed after this week's games), skip this week
        if (sent.some((pid) => rosterIds.includes(pid))) {
          if (w === startWk) continue;
          break;
        }
        const rest = rosterIds.filter((pid) => !movedAll.includes(pid));
        const keepIds = [...new Set([...rest, ...sent])];
        const repMap = replacementByWeek.get(w) || new Map();

        const buildCands = (ids: string[]) => {
          const list = [...new Set(ids)].map((pid) => {
            const info = getPlayerInfo(players, pid);
            return { id: pid, pos: info.pos, elig: info.elig, pts: scoreWeekLookup(w, pid) };
          });
          // Add replacement streamers in case a 2-for-1 or QB trade leaves an empty position
          for (const pos of ['QB', 'RB', 'WR', 'TE', 'K', 'DEF']) {
            if (!list.some((p) => p.elig.includes(pos))) {
              list.push({ id: `waiver-${pos}`, pos, elig: [pos], pts: repMap.get(pos) ?? 0 });
            }
          }
          return list;
        };

        const after = solveOptimalLineup(starterSlots, buildCands(rosterIds));
        const before = solveOptimalLineup(starterSlots, buildCands(keepIds));
        const oppPts = round2(oppM.points || 0);
        const delta = round2(after.total - before.total);
        const flip = (Math.sign(after.total - oppPts) - Math.sign(before.total - oppPts)) / 2;
        const diffLine = (a: typeof after.lineup, b: typeof before.lineup) =>
          a
            .filter((p) => !b.some((o) => o.id === p.id))
            .map((p) => ({
              player: p.id.startsWith('waiver-') ? `Waiver ${p.pos}` : getPlayerInfo(players, p.id).name,
              points: round2(p.pts),
            }));

        rows.push({
          week: w,
          after: after.total,
          before: before.total,
          delta,
          opp: oppPts,
          flip,
          added: diffLine(after.lineup, before.lineup),
          lost: diffLine(before.lineup, after.lineup),
        });
      }

      side.rows = rows;
      side.net = round2(rows.reduce((s, r) => s + r.delta, 0));
      side.wins = rows.reduce((s, r) => s + r.flip, 0);
      if (rows.length < 2) {
        side.reason = rows.length === 0 ? 'Flipped immediately' : 'One week';
      } else if (hasPicks) {
        // Still rankable on player production, note picks in UI
        side.reason = '';
      }
    }

    return { n: idx + 1, week: t.weekIdx, date: dateStr, reversed: isRev, sides };
  });

  // Draft Replay (online full drafts only: must have enough rounds to field a lineup & >= 70% picks populated)
  const draftOut: DraftTeamSummary[] = [];
  const draftRounds = draft?.settings?.rounds || 0;
  const expectedPicks = draftRounds * numTeams;
  const hasFullDraft =
    Boolean(weeklyStats) &&
    draft?.status === 'complete' &&
    draftRounds >= starterSlots.length &&
    draftPicks.length >= expectedPicks * 0.7;

  if (hasFullDraft) {
    const picksByRoster = new Map<number, { id: string; round: number; slot: number }[]>();
    for (const p of draftPicks) {
      if (!baseById.has(p.roster_id) || !p.player_id) continue;
      const arr = picksByRoster.get(p.roster_id) || [];
      arr.push({ id: p.player_id, round: p.round, slot: p.draft_slot });
      picksByRoster.set(p.roster_id, arr);
    }

    const tempDraft: (DraftTeamSummary & { games: number[] })[] = [];
    for (const rid of rids) {
      const rpicks = (picksByRoster.get(rid) || []).sort((a, b) => a.round - b.round);
      const slot = rpicks.find((p) => p.round === 1)?.slot || rpicks[0]?.slot || rid;
      const pickSummaries: DraftPickSummary[] = rpicks.map((p) => {
        const info = getPlayerInfo(players, p.id);
        let pts = 0;
        for (const w of weekNums) pts += scoreWeekLookup(w, p.id);
        return {
          id: p.id,
          name: info.name,
          pos: info.pos,
          photo: playerAvatarUrl(p.id, info.pos),
          round: p.round,
          points: round2(pts),
          counted: 0,
          starts: 0,
        };
      });

      const games: number[] = [];
      for (const w of weekNums) {
        const cands = pickSummaries.map((p) => {
          const info = getPlayerInfo(players, p.id);
          return { id: p.id, pos: info.pos, elig: info.elig, pts: scoreWeekLookup(w, p.id) };
        });
        const opt = solveOptimalLineup(starterSlots, cands);
        for (const chosen of opt.lineup) {
          const ps = pickSummaries.find((x) => x.id === chosen.id);
          if (ps) {
            ps.counted = round2(ps.counted + chosen.pts);
            if (chosen.pts !== 0) ps.starts += 1;
          }
        }
        games.push(opt.total);
      }

      tempDraft.push({
        owner: rid,
        slot,
        points: round2(games.reduce((s, v) => s + v, 0)),
        record: '0–0',
        rank: 0,
        rounds: draftRounds,
        picks: pickSummaries,
        games,
      });
    }

    tempDraft.sort((a, b) => b.points - a.points);
    const byOwnerDraft = new Map(tempDraft.map((d) => [d.owner, d]));
    tempDraft.forEach((d, idx) => {
      let dw = 0;
      let dl = 0;
      let dt = 0;
      for (let wIdx = 0; wIdx < weekNums.length; wIdx++) {
        const w = weekNums[wIdx];
        const oppId = weeklyOpp.get(d.owner)?.get(w);
        if (oppId == null) continue;
        const rival = byOwnerDraft.get(oppId);
        if (!rival) continue;
        const myV = d.games[wIdx];
        const oppV = rival.games[wIdx];
        if (myV > oppV) dw++;
        else if (myV < oppV) dl++;
        else dt++;
      }
      d.record = formatRecord(dw, dl, dt);
      d.rank = idx + 1;
      const { games: _unused, ...clean } = d;
      draftOut.push(clean);
    });
  }

  // Injury Impact (when weeklyInjuries + weeklyStats are available)
  const injuriesOut: InjuryTeamSummary[] = [];
  const hasInjuryData =
    Boolean(weeklyInjuries && weeklyStats) &&
    Object.values(weeklyInjuries || {}).some((wk) => Object.keys(wk).length > 0);

  if (hasInjuryData && weeklyInjuries && weeklyStats) {
    const isPlaying = (pid: string, w: number) => {
      const st = weeklyStats[String(w)]?.[pid];
      return Boolean(st && ((st.gp || 0) > 0 || (st.off_snp || 0) > 0 || (st.gs || 0) > 0));
    };
    const medianCache = new Map<string, number | null>();
    const playerMedian = (pid: string) => {
      if (medianCache.has(pid)) return medianCache.get(pid)!;
      const sample: number[] = [];
      for (const w of weekNums) {
        if (isPlaying(pid, w)) sample.push(scoreWeekLookup(w, pid));
      }
      const val = sample.length >= 3 ? round2(medianOf(sample)) : null;
      medianCache.set(pid, val);
      return val;
    };

    const details = new Map<number, InjuryEvent[]>();
    for (const rid of rids) details.set(rid, []);

    for (const w of weekNums) {
      const wkInj = weeklyInjuries[String(w)] || {};
      if (!Object.keys(wkInj).length) continue;
      for (const m of matchupsForWeek(w)) {
        const rid = m.roster_id;
        if (!baseById.has(rid)) continue;
        const hasOpp = weeklyOpp.get(rid)?.has(w) ?? false;
        const oppPts = weeklyOppScores.get(rid)?.get(w) ?? 0;
        const rosterSet = new Set([...(m.players || []), ...(m.starters || [])].filter((x) => x && x !== '0'));
        const missing = new Map<string, { est: number; reason: string }>();

        for (const pid of rosterSet) {
          const code = wkInj[pid];
          if (!code) continue;
          if (isPlaying(pid, w) || scoreWeekLookup(w, pid) !== 0) continue;
          const med = playerMedian(pid);
          if (med == null || med <= 0) continue;
          missing.set(pid, { est: med, reason: code === 'I' ? 'IR' : 'Out' });
        }
        if (!missing.size) continue;

        const baseCands = [...rosterSet].map((pid) => {
          const info = getPlayerInfo(players, pid);
          return { id: pid, pos: info.pos, elig: info.elig, pts: scoreWeekLookup(w, pid) };
        });
        const before = solveOptimalLineup(starterSlots, baseCands);
        const afterCands = baseCands.map((c) => {
          const miss = missing.get(c.id);
          return miss ? { ...c, pts: miss.est } : c;
        });
        const after = solveOptimalLineup(starterSlots, afterCands);
        const gain = round2(after.total - before.total);
        if (gain <= 0) continue;

        const contributors = after.lineup.filter((p) => missing.has(p.id));
        if (!contributors.length) continue;

        details.get(rid)!.push({
          week: w,
          before: before.total,
          after: after.total,
          against: oppPts,
          gain,
          flip: hasOpp && before.total <= oppPts && after.total > oppPts,
          players: contributors.map((p) => ({
            id: p.id,
            name: getPlayerInfo(players, p.id).name,
            value: missing.get(p.id)!.est,
            reason: missing.get(p.id)!.reason,
          })),
          replaced: before.lineup
            .filter((p) => !after.lineup.some((a) => a.id === p.id))
            .map((p) => getPlayerInfo(players, p.id).name),
        });
      }
    }

    for (const rid of overallOrder) {
      const evs = details.get(rid) || [];
      injuriesOut.push({
        owner: rid,
        team: baseById.get(rid)!.teamName,
        points: round2(evs.reduce((s, e) => s + e.gain, 0)),
        wins: evs.filter((e) => e.flip).length,
        events: evs,
      });
    }
    injuriesOut.sort((a, b) => b.points - a.points || b.wins - a.wins);
  }

  // Assemble ManagerData[]
  const allPlayTotal = Math.max(1, (numTeams - 1) * numWeeks);
  const managersOut: ManagerData[] = overallOrder.map((rid, idx) => {
    const t = baseById.get(rid)!;
    const apw = allPlayW.get(rid)!;
    const apl = allPlayL.get(rid)!;
    const apt = allPlayT.get(rid)!;
    const allPlayWinRate = numWeeks > 0 ? (apw + apt * 0.5) / allPlayTotal : 0;
    const playedH2hWeeks = weeklyOpp.get(rid)!.size;
    const h2hExpectedWins = round2(allPlayWinRate * playedH2hWeeks);
    const medianExpectedWins = hasLeagueMedian ? round2(allPlayWinRate * numWeeks) : 0;
    const expectedWins = round2(h2hExpectedWins + medianExpectedWins);
    const actualWinVal = t.wins + t.ties * 0.5;
    const luckDelta = round2(actualWinVal - expectedWins);
    const optPf = round2([...weeklyOpt.get(rid)!.values()].reduce((s, v) => s + v, 0));
    const benchLeft = round2(Math.max(0, optPf - t.pfOfficial));
    const eff = effMap.get(rid)!;

    const weeksArr: WeekEntry[] = [];
    let cumW = 0;
    let recSeq = '';
    for (const w of weekNums) {
      const pts = weeklyScores.get(rid)!.get(w) ?? 0;
      const hasOpp = weeklyOpp.get(rid)!.has(w);
      const oppId = hasOpp ? weeklyOpp.get(rid)!.get(w)! : null;
      const oppTeamObj = oppId != null ? baseById.get(oppId) : undefined;
      const oppPts = hasOpp ? (weeklyOppScores.get(rid)!.get(w) ?? 0) : 0;
      const won = hasOpp ? (weeklyWon.get(rid)!.get(w) ?? false) : false;
      const tied = hasOpp ? (weeklyTied.get(rid)!.get(w) ?? false) : false;
      if (won) cumW += 1;
      recSeq += !hasOpp ? 'B' : tied ? 'T' : won ? 'W' : 'L';
      weeksArr.push({
        week: w,
        pts,
        oppPts,
        oppRosterId: oppId,
        oppName: hasOpp ? oppTeamObj?.displayName || `Team ${oppId}` : 'BYE',
        oppTeam: hasOpp ? oppTeamObj?.teamName || `Team ${oppId}` : 'Bye week',
        won,
        tied,
        isBye: !hasOpp,
        cumWins: cumW,
        optPts: weeklyOpt.get(rid)!.get(w) ?? pts,
        benchLeft: weeklyBenchLeft.get(rid)!.get(w) ?? 0,
      });
    }

    const bestWeek = weeksArr.reduce((a, b) => (b.pts > a.pts ? b : a), weeksArr[0]);
    const worstWeek = weeksArr.reduce((a, b) => (b.pts < a.pts ? b : a), weeksArr[0]);

    let maxW = 0;
    let maxL = 0;
    let cw = 0;
    let cl = 0;
    for (const ch of recSeq) {
      if (ch === 'B') continue;
      if (ch === 'W') {
        cw++;
        cl = 0;
        maxW = Math.max(maxW, cw);
      } else if (ch === 'L') {
        cl++;
        cw = 0;
        maxL = Math.max(maxL, cl);
      } else {
        cw = 0;
        cl = 0;
      }
    }

    // MVPs
    const sortedStarters = [...starterPts.get(rid)!.entries()].sort((a, b) => b[1] - a[1]);
    const [mvpPid, mvpPts] = sortedStarters[0] || ['0', 0];
    const mvpStarts = starterGames.get(rid)!.get(mvpPid) || 1;
    const mvpShare = t.pfOfficial > 0 ? Math.round((1000 * mvpPts) / t.pfOfficial) / 10 : 0;
    const mvp = makePlayerStat(mvpPid, {
      points: round2(mvpPts),
      games: mvpStarts,
      ppg: round2(mvpPts / mvpStarts),
      sharePct: mvpShare,
    });
    const supportingCast = sortedStarters.slice(1, 3).map(([pid, pts]) =>
      makePlayerStat(pid, {
        points: round2(pts),
        games: starterGames.get(rid)!.get(pid) || 1,
      })
    );

    const bpg = bestPlayerGame.get(rid);
    const bestPlayerGameObj = bpg
      ? makePlayerStat(bpg.pid, { points: bpg.pts, week: bpg.week })
      : mvp;
    const wsd = worstStarterDud.get(rid);
    const worstStarterObj = wsd
      ? makePlayerStat(wsd.pid, { points: wsd.pts, week: wsd.week })
      : mvp;

    const sw = worstSwap.get(rid);
    const worstSwapObj = sw
      ? {
          gain: sw.gain,
          week: sw.week,
          started: makePlayerStat(sw.startedPid, { points: sw.startedPts }),
          benched: makePlayerStat(sw.benchedPid, { points: sw.benchedPts }),
          costWin: sw.costWin,
          lossMargin: sw.lossMargin,
        }
      : null;

    const bb = bestBenchGame.get(rid);
    const bestBenchObj = bb ? makePlayerStat(bb.pid, { points: bb.pts, week: bb.week, teamWon: bb.won }) : null;

    // Best waiver gem
    const wk1Set = wk1Rosters.get(rid) || new Set<string>();
    const wStars = [...starterPts.get(rid)!.entries()]
      .filter(([pid]) => {
        if (wk1Set.has(pid)) return false;
        const src = acquiredVia.get(rid)!.get(pid);
        return src && (src.type === 'waiver' || src.type === 'free_agent');
      })
      .sort((a, b) => b[1] - a[1]);
    const waiverGem = wStars.length
      ? (() => {
          const [pid, pts] = wStars[0];
          const src = acquiredVia.get(rid)!.get(pid)!;
          return makePlayerStat(pid, {
            points: round2(pts),
            games: starterGames.get(rid)!.get(pid) || 1,
            week: src.week,
            bid: src.bid,
            type: src.type,
          });
        })()
      : null;

    // Biggest FAAB bid
    const winsList = waiverWinsByRid.get(rid) || [];
    const topBid = winsList.length ? winsList.reduce((a, b) => (b.bid > a.bid ? b : a)) : null;
    const biggestBid =
      topBid && topBid.bid > 0
        ? makePlayerStat(topBid.pid, {
            bid: topBid.bid,
            week: topBid.week,
            starterPts: round2(starterPts.get(rid)!.get(topBid.pid) || 0),
            starts: starterGames.get(rid)!.get(topBid.pid) || 0,
          })
        : null;

    // Toxic Ex (added >= 2 times)
    const topAdd = [...mgrPlayerAdds.get(rid)!.entries()].sort((a, b) => b[1] - a[1])[0];
    const toxicEx = topAdd && topAdd[1] >= 2 ? makePlayerStat(topAdd[0], { adds: topAdd[1] }) : null;

    // Nemesis & Victim
    const h2hList = [...h2h.get(rid)!.entries()];
    const nemEntry = h2hList.length
      ? [...h2hList].sort((a, b) => b[1].l - a[1].l || a[1].pf - a[1].pa - (b[1].pf - b[1].pa))[0]
      : null;
    const vicEntry = h2hList.length
      ? [...h2hList].sort((a, b) => b[1].w - a[1].w || b[1].pf - b[1].pa - (a[1].pf - a[1].pa))[0]
      : null;

    const toRival = (entry: [number, { w: number; l: number; t: number; pf: number; pa: number }] | null) => {
      if (!entry) return null;
      const [otherId, rec] = entry;
      const o = baseById.get(otherId)!;
      return {
        rosterId: otherId,
        displayName: o.displayName,
        teamName: o.teamName,
        avatar: o.avatar,
        record: formatRecord(rec.w, rec.l, rec.t),
        margin: round2(rec.pf - rec.pa),
      };
    };

    const lastOppId = weeklyOpp.get(rid)!.get(endWeek);
    const lastOpp = lastOppId != null ? baseById.get(lastOppId) : null;
    const seed = seedMap.get(rid)!;
    const useRegFaab =
      waiverType === 'faab' &&
      (totalFaabSpent > 0 || playoffPhase === 'in_progress' || playoffPhase === 'complete');
    const faabUsed = useRegFaab ? mgrFaabUsed.get(rid)! : t.faabUsed;
    const faabRemaining = useRegFaab
      ? Math.max(0, faabBudget + (mgrFaabDelta.get(rid) || 0) - faabUsed)
      : t.faabRemaining;

    return {
      ...t,
      faabUsed,
      faabRemaining,
      h2hWins: h2hWins.get(rid)!,
      h2hLosses: h2hLosses.get(rid)!,
      h2hTies: h2hTies.get(rid)!,
      recordString: recSeq,
      seed,
      inPlayoffs: seed <= playoffTeams,
      hasBye: seed <= playoffByes,
      pfRank: pfRanks.get(rid)!,
      paRank: paRanks.get(rid)!,
      ptDiff: round2(t.pfOfficial - t.paOfficial),
      allPlayWins: apw,
      allPlayLosses: apl,
      allPlayTies: apt,
      allPlayTotal,
      expectedWins,
      luckDelta,
      optPf,
      benchLeft,
      coachingEff: eff,
      coachingRank: effRanks.get(rid)!,
      moves: mgrMoves.get(rid)!,
      trades: mgrTrades.get(rid)!,
      failedWaivers: mgrFailedWaivers.get(rid)!,
      longestWinStreak: maxW,
      longestLossStreak: maxL,
      weeks: weeksArr,
      bestWeek,
      worstWeek,
      mvp,
      supportingCast,
      bestPlayerGame: bestPlayerGameObj,
      worstStarter: worstStarterObj,
      worstSwap: worstSwapObj,
      bestBenchGame: bestBenchObj,
      waiverGem,
      biggestBid,
      toxicEx,
      nemesis: toRival(nemEntry),
      victim: toRival(vicEntry),
      lastWeekOpponent: lastOpp
        ? {
            rosterId: lastOpp.rosterId,
            displayName: lastOpp.displayName,
            teamName: lastOpp.teamName,
            record: formatRecord(lastOpp.wins, lastOpp.losses, lastOpp.ties),
            avatar: lastOpp.avatar,
          }
        : null,
      copy: {
        accent: ACCENT_PALETTE[idx % ACCENT_PALETTE.length],
        archetype: '',
        archetypeBadge: '',
        archetypeDesc: '',
        traits: [],
        openerHook: '',
        journeyTagline: '',
        luckVerdict: '',
        coachingNote: '',
        frontOfficeHeadline: '',
        frontOfficeRoast: '',
        rivalNote: '',
        finaleStakes: '',
        posterQuote: '',
        waiverLine: '',
      },
    };
  });

  // Records
  const closest = matchupGames.length ? matchupGames.reduce((a, b) => (b.margin < a.margin ? b : a)) : null;
  const blowout = matchupGames.length ? matchupGames.reduce((a, b) => (b.margin > a.margin ? b : a)) : null;
  const unluckiest = matchupGames.length ? matchupGames.reduce((a, b) => (b.loserPts > a.loserPts ? b : a)) : null;
  const ugliest = matchupGames.length ? matchupGames.reduce((a, b) => (b.winnerPts < a.winnerPts ? b : a)) : null;
  const topGame = allPlayerGames.length ? allPlayerGames.reduce((a, b) => (b.points > a.points ? b : a)) : null;

  const capabilities: LeagueCapabilities = {
    hasDivisions: divisions.length >= 2,
    hasFaab: waiverType === 'faab',
    isBestBall,
    hasLeagueMedian,
    hasTrades: tradesOut.length > 0,
    hasTradeReplays: tradesOut.some((t) => t.sides.some((s) => !s.reason && s.rows.length >= 2)),
    hasWaivers: waiversOut.some((w) => w.best !== null),
    hasDraftReplay: draftOut.length >= numTeams,
    hasInjuries: injuriesOut.some((i) => i.points > 0),
    hasPriorSeason: managersOut.some((m) => m.prevSeason !== null),
  };

  const dataset: LeagueDataset = {
    league: {
      id: league.league_id,
      name: league.name,
      season: league.season,
      numWeeks,
      weeksCovered: `Weeks ${startWeek}–${endWeek}`,
      asOfLabel: `${league.season} • Regular season (Weeks ${startWeek}–${endWeek})`,
      avatar: sleeperAvatarUrl(league.avatar),
      numTeams,
      playoffTeams,
      playoffByes,
      playoffWeekStart,
      playoffPhase,
      waiverType,
      faabBudget,
      starterSlots,
      divisions,
      bracket: bracketOut,
      defendingChamp,
      capabilities,
      totals: {
        totalPoints: round2(managersOut.reduce((s, m) => s + m.pfOfficial, 0)),
        totalTrades: tradesOut.length,
        totalMoves: managersOut.reduce((s, m) => s + m.moves, 0),
        totalFailedWaivers: managersOut.reduce((s, m) => s + m.failedWaivers, 0),
        totalFaabSpent,
        totalBenchLeft: round2(managersOut.reduce((s, m) => s + m.benchLeft, 0)),
      },
      records: {
        closestGame: closest
          ? {
              week: closest.week,
              winner: baseById.get(closest.winnerId)!.displayName,
              loser: baseById.get(closest.loserId)!.displayName,
              winnerPts: closest.winnerPts,
              loserPts: closest.loserPts,
              margin: closest.margin,
            }
          : null,
        biggestBlowout: blowout
          ? {
              week: blowout.week,
              winner: baseById.get(blowout.winnerId)!.displayName,
              loser: baseById.get(blowout.loserId)!.displayName,
              winnerPts: blowout.winnerPts,
              loserPts: blowout.loserPts,
              margin: blowout.margin,
            }
          : null,
        unluckiestLoss: unluckiest
          ? {
              week: unluckiest.week,
              winner: baseById.get(unluckiest.winnerId)!.displayName,
              loser: baseById.get(unluckiest.loserId)!.displayName,
              winnerPts: unluckiest.winnerPts,
              loserPts: unluckiest.loserPts,
            }
          : null,
        ugliestWin: ugliest
          ? {
              week: ugliest.week,
              winner: baseById.get(ugliest.winnerId)!.displayName,
              loser: baseById.get(ugliest.loserId)!.displayName,
              winnerPts: ugliest.winnerPts,
              loserPts: ugliest.loserPts,
            }
          : null,
        topPlayerGame: topGame
          ? {
              points: topGame.points,
              week: topGame.week,
              manager: baseById.get(topGame.owner)!.displayName,
              player: getPlayerInfo(players, topGame.id).name,
            }
          : null,
      },
      superlatives: [],
    },
    managers: managersOut,
  };

  const highlights: HighlightsData = {
    players: [...allPlayerGames]
      .sort((a, b) => b.points - a.points)
      .slice(0, 4)
      .map((g) => {
        const info = getPlayerInfo(players, g.id);
        return {
          id: g.id,
          name: info.name,
          photo: playerAvatarUrl(g.id, info.pos),
          week: g.week,
          owner: g.owner,
          value: g.points,
        };
      }),
    bids: [...bidsLeaderboard].sort((a, b) => b.value - a.value).slice(0, 4),
    changes: lineupChanges,
  };

  // Populate all deterministic roast copy, superlatives, trade notes, and record stories
  const recordStories = generateRoastNarrative({
    dataset,
    waivers: waiversOut,
    trades: tradesOut,
    draft: draftOut,
    injuries: injuriesOut,
    highlights,
  });

  return {
    dataset,
    waivers: waiversOut,
    trades: tradesOut,
    draft: draftOut,
    injuries: injuriesOut,
    highlights,
    recordStories,
    customCopyApplied: false,
  };
}
