import type {
  DraftTeamSummary,
  HighlightsData,
  InjuryTeamSummary,
  LeagueDataset,
  ManagerData,
  ManagerWaiverSummary,
  RecordStories,
  SuperlativeItem,
  TradeRecord,
} from '../types';

interface NarrativeInputs {
  dataset: LeagueDataset;
  waivers: ManagerWaiverSummary[];
  trades: TradeRecord[];
  draft: DraftTeamSummary[];
  injuries: InjuryTeamSummary[];
  highlights: HighlightsData;
}

function fmt2(n: number): string {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmt1(n: number): string {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function recStr(m: { wins: number; losses: number; ties?: number }): string {
  return m.ties ? `${m.wins}–${m.losses}–${m.ties}` : `${m.wins}–${m.losses}`;
}

function lastName(full: string): string {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : full;
}

interface StreakInfo {
  openW: number;
  openL: number;
  closeW: number;
  closeL: number;
  bestW: { len: number; start: number; end: number };
  bestL: { len: number; start: number; end: number };
}

function detectStreaks(m: ManagerData): StreakInfo {
  let openW = 0;
  let openL = 0;
  let closeW = 0;
  let closeL = 0;
  for (const w of m.weeks) {
    if (w.isBye) continue;
    if (w.won) openW++;
    else break;
  }
  for (const w of m.weeks) {
    if (w.isBye) continue;
    if (!w.won && !w.tied) openL++;
    else break;
  }
  for (let i = m.weeks.length - 1; i >= 0; i--) {
    const w = m.weeks[i];
    if (w.isBye) continue;
    if (w.won) closeW++;
    else break;
  }
  for (let i = m.weeks.length - 1; i >= 0; i--) {
    const w = m.weeks[i];
    if (w.isBye) continue;
    if (!w.won && !w.tied) closeL++;
    else break;
  }
  let bestW = { len: 0, start: 0, end: 0 };
  let bestL = { len: 0, start: 0, end: 0 };
  let cw = 0;
  let cl = 0;
  let cwStart = 0;
  let clStart = 0;
  for (const w of m.weeks) {
    if (w.isBye) continue;
    if (w.won) {
      if (cw === 0) cwStart = w.week;
      cw++;
      cl = 0;
      if (cw > bestW.len) bestW = { len: cw, start: cwStart, end: w.week };
    } else if (!w.tied) {
      if (cl === 0) clStart = w.week;
      cl++;
      cw = 0;
      if (cl > bestL.len) bestL = { len: cl, start: clStart, end: w.week };
    } else {
      cw = 0;
      cl = 0;
    }
  }
  return { openW, openL, closeW, closeL, bestW, bestL };
}

export function generateRoastNarrative(inputs: NarrativeInputs): RecordStories {
  const { dataset, waivers, trades, draft, injuries, highlights } = inputs;
  const { league, managers } = dataset;
  const { capabilities, numTeams, numWeeks, totals, faabBudget } = league;
  const teamById = (rid: number) => managers.find((m) => m.rosterId === rid)!;

  const sortedMoves = [...managers].sort((a, b) => b.moves - a.moves);
  const sortedFails = [...managers].sort((a, b) => b.failedWaivers - a.failedWaivers);
  const sortedTrades = [...managers].sort((a, b) => b.trades - a.trades);
  const sortedPA = [...managers].sort((a, b) => b.paOfficial - a.paOfficial);
  const sortedBench = [...managers].sort((a, b) => b.benchLeft - a.benchLeft);
  const sortedAllPlay = [...managers].sort((a, b) => b.allPlayWins - a.allPlayWins);
  const sortedLuck = [...managers].sort((a, b) => b.luckDelta - a.luckDelta);
  const sortedPf = [...managers].sort((a, b) => b.pfOfficial - a.pfOfficial);

  const hasPlayoffs = league.playoffTeams > 0;
  const safeNumWeeks = Math.max(1, numWeeks);
  const playoffBubble = hasPlayoffs
    ? managers.filter((x) => x.inPlayoffs).sort((a, b) => a.seed - b.seed).at(-1) || null
    : null;
  const firstOut = hasPlayoffs
    ? managers.filter((x) => !x.inPlayoffs).sort((a, b) => a.seed - b.seed)[0] || null
    : null;
  const bubbleGap =
    playoffBubble && firstOut && playoffBubble.wins === firstOut.wins
      ? Number((playoffBubble.pfOfficial - firstOut.pfOfficial).toFixed(2))
      : null;

  const factsById = new Map(
    managers.map((m) => {
      const streaks = detectStreaks(m);
      const wData = waivers.find((w) => w.owner === m.rosterId) || null;
      const dData = draft.find((d) => d.owner === m.rosterId) || null;
      const injData = injuries.find((x) => x.owner === m.rosterId) || null;
      const lastWk = m.weeks[m.weeks.length - 1];
      const prevWk = m.weeks[Math.max(0, m.weeks.length - 2)];
      const turnaround = lastWk && prevWk ? Number((lastWk.pts - prevWk.pts).toFixed(2)) : 0;
      const closeLosses = m.weeks.filter((w) => !w.isBye && !w.won && !w.tied && w.oppPts - w.pts <= 4.0);
      const closeLossesSum = closeLosses.reduce((s, w) => s + (w.oppPts - w.pts), 0);
      const movesRank = sortedMoves.findIndex((x) => x.rosterId === m.rosterId) + 1;
      const failsRank = sortedFails.findIndex((x) => x.rosterId === m.rosterId) + 1;
      const tradesRank = sortedTrades.findIndex((x) => x.rosterId === m.rosterId) + 1;
      const benchRank = sortedBench.findIndex((x) => x.rosterId === m.rosterId) + 1;
      const allPlayRank = sortedAllPlay.findIndex((x) => x.rosterId === m.rosterId) + 1;
      const paGapTo2nd =
        m.paRank === 1 && sortedPA.length > 1 ? Number((sortedPA[0].paOfficial - sortedPA[1].paOfficial).toFixed(2)) : 0;
      const failsGapTo2nd =
        failsRank === 1 && sortedFails.length > 1 ? sortedFails[0].failedWaivers - sortedFails[1].failedWaivers : 0;
      const lastMargin = lastWk && !lastWk.isBye ? Number(Math.abs(lastWk.pts - lastWk.oppPts).toFixed(2)) : 0;

      return [
        m.rosterId,
        {
          streaks,
          wData,
          dData,
          injData,
          lastWk,
          prevWk,
          turnaround,
          closeLosses,
          closeLossesSum,
          movesRank,
          failsRank,
          tradesRank,
          benchRank,
          allPlayRank,
          paGapTo2nd,
          failsGapTo2nd,
          lastMargin,
        },
      ] as const;
    })
  );

  // Assign unique roast-forward archetypes across every team in the league
  interface ArchCand {
    id: string;
    score: number;
    title: string;
    badge: string;
  }
  const candsByRoster = new Map<number, ArchCand[]>();

  for (const m of managers) {
    const f = factsById.get(m.rosterId)!;
    const cands: ArchCand[] = [];

    if (hasPlayoffs && m.pfRank === 1 && !m.inPlayoffs) {
      cands.push({
        id: 'cursed-juggernaut',
        score: 100,
        title: 'The Cursed Juggernaut',
        badge: `#1 IN POINTS • ${recStr(m)} AND OUT`,
      });
    }
    if (f.streaks.openW >= 5 && f.streaks.bestL.len >= 3) {
      cands.push({
        id: 'icarus',
        score: 97,
        title: `The ${f.streaks.openW}–0 Icarus`,
        badge: `${f.streaks.openW}–0 START • ${f.streaks.bestL.len}-GAME SKID`,
      });
    }
    if (f.streaks.openL >= 3 && m.inPlayoffs) {
      cands.push({
        id: 'comeback',
        score: 96,
        title: f.failsRank === 1 && m.failedWaivers >= 20 ? 'The 3 AM Waiver Warrior' : 'The Zombie Contender',
        badge: `0–${f.streaks.openL} TO ${recStr(m)} • SEED #${m.seed}`,
      });
    }
    if (f.tradesRank === 1 && m.trades >= 4) {
      cands.push({
        id: 'trade-syndicate',
        score: 95,
        title: 'The Trade Syndicate',
        badge: `${m.trades} TRADES • #${m.seed} SEED`,
      });
    }
    if (m.paRank === 1 && f.paGapTo2nd >= 40) {
      cands.push({
        id: 'boss-magnet',
        score: 94,
        title: 'The Punching Bag',
        badge: `${fmt2(m.paOfficial)} POINTS AGAINST • ${recStr(m)}`,
      });
    }
    if (m.hasBye && m.wins <= Math.floor(numWeeks / 2) && !capabilities.hasLeagueMedian) {
      cands.push({
        id: 'trash-mountain',
        score: 93,
        title: 'King of Trash Mountain',
        badge: `${recStr(m)} • FIRST-ROUND BYE`,
      });
    }
    if (f.streaks.openL >= 6 && (!hasPlayoffs || !m.inPlayoffs)) {
      cands.push({
        id: 'tank-commander',
        score: 92,
        title: 'The Tank Commander',
        badge: `0–${f.streaks.openL} START • ${recStr(m)}`,
      });
    }
    if (m.seed === numTeams && m.wins <= Math.max(2, Math.floor(numWeeks * 0.25))) {
      cands.push({
        id: 'cellar-landlord',
        score: 91,
        title: 'The Cellar Landlord',
        badge: `${recStr(m)} • #${m.pfRank} IN SCORING`,
      });
    }
    if (m.inPlayoffs && playoffBubble && m.rosterId === playoffBubble.rosterId && f.lastWk && (f.turnaround >= 55 || m.luckDelta >= 0.8)) {
      cands.push({
        id: 'escape-artist',
        score: 90,
        title: 'The Escape Artist',
        badge: `LAST SPOT IN • ${fmt2(f.lastWk.pts)} IN WK ${f.lastWk.week}`,
      });
    }
    if (!capabilities.isBestBall && m.coachingRank === 1) {
      cands.push({
        id: 'silent-sniper',
        score: 89,
        title: 'The Lineup Surgeon',
        badge: `${m.coachingEff.toFixed(1)}% EFFICIENCY • #1 IQ`,
      });
    }
    if (!capabilities.isBestBall && f.benchRank === 1 && m.benchLeft >= 150) {
      cands.push({
        id: 'bench-criminal',
        score: 88,
        title: 'The Bench Saboteur',
        badge: `${fmt1(m.benchLeft)} BENCH PTS LEFT • #${m.coachingRank} IQ`,
      });
    }
    if (hasPlayoffs && m.prevSeason?.wasChampion && !m.inPlayoffs) {
      cands.push({
        id: 'hangover-champ',
        score: 87,
        title: 'The Hangover Champ',
        badge: `DEFENDING CHAMP • ${recStr(m)}`,
      });
    }
    if (m.prevSeason && m.wins - m.prevSeason.wins >= 4) {
      cands.push({
        id: 'glow-up',
        score: 86,
        title: 'The Plot Twist',
        badge: `${recStr(m.prevSeason)} TO ${recStr(m)}`,
      });
    }
    if (m.seed === 1 && m.pfRank <= 2) {
      cands.push({
        id: 'juggernaut',
        score: 85,
        title: 'The League Bully',
        badge: `#1 SEED • ${fmt2(m.pfOfficial)} PF`,
      });
    }
    if (m.luckDelta >= 1.0) {
      cands.push({
        id: 'schedule-bandit',
        score: 84,
        title: 'The Schedule Bandit',
        badge: `+${m.luckDelta.toFixed(2)} SCHEDULE LUCK • ${recStr(m)}`,
      });
    }
    if (m.luckDelta <= -1.0) {
      cands.push({
        id: 'schedule-victim',
        score: 83,
        title: 'The Schedule Victim',
        badge: `${m.luckDelta.toFixed(2)} SCHEDULE LUCK • ${recStr(m)}`,
      });
    }
    if (!capabilities.isBestBall && m.trades === 0 && m.moves <= 12) {
      cands.push({
        id: 'autopilot',
        score: 81,
        title: 'The Autopilot GM',
        badge: `${m.moves} MOVES • ZERO TRADES`,
      });
    }
    if (f.movesRank === 1 && m.moves >= 30) {
      cands.push({
        id: 'wire-addict',
        score: 80,
        title: 'The Waiver Wire Addict',
        badge: `${m.moves} MOVES • ${m.failedWaivers} REJECTED`,
      });
    }
    if (m.paRank === numTeams) {
      cands.push({
        id: 'cakewalk',
        score: 79,
        title: 'The Cakewalk Tourist',
        badge: `EASIEST SCHEDULE • ${fmt1(m.paOfficial)} PA`,
      });
    }
    if (firstOut && m.rosterId === firstOut.rosterId) {
      cands.push({
        id: 'heartbreaker',
        score: 78,
        title: 'The Bubble Casualty',
        badge: `FIRST TEAM OUT • ${recStr(m)}`,
      });
    }
    if (m.bestWeek.pts - m.worstWeek.pts >= 90) {
      cands.push({
        id: 'rollercoaster',
        score: 74,
        title: 'The Boom-or-Bust Gamble',
        badge: `${fmt1(m.worstWeek.pts)} LOW • ${fmt1(m.bestWeek.pts)} HIGH`,
      });
    }
    if (hasPlayoffs && !m.inPlayoffs) {
      cands.push({
        id: 'chaos-spoiler',
        score: 70,
        title: 'The Chaos Spoiler',
        badge: `${recStr(m)} • HIGH WK ${fmt1(m.bestWeek.pts)}`,
      });
    }
    const fallbacks = [
      'The Quiet Contender',
      'The Mid-Table Grinder',
      'The Sunday Gambler',
      'The Dark Horse',
      'The Waiver Scavenger',
      'The Wildcard Entry',
      'The Box-Score Watcher',
      'The Paper Tiger',
    ];
    fallbacks.forEach((fb, i) => {
      cands.push({
        id: `fb-${i}`,
        score: 50 - i,
        title: fb,
        badge: `${recStr(m)} • #${m.pfRank} IN POINTS`,
      });
    });

    cands.sort((a, b) => b.score - a.score);
    candsByRoster.set(m.rosterId, cands);
  }

  const assignedArch = new Map<number, ArchCand>();
  const usedArchIds = new Set<string>();
  const assignOrder = [...managers].sort(
    (a, b) => candsByRoster.get(b.rosterId)![0].score - candsByRoster.get(a.rosterId)![0].score
  );
  for (const m of assignOrder) {
    const list = candsByRoster.get(m.rosterId)!;
    const pick = list.find((c) => !usedArchIds.has(c.id)) || list[list.length - 1];
    usedArchIds.add(pick.id);
    assignedArch.set(m.rosterId, pick);
  }

  // Generate per-manager roast copy
  for (const m of managers) {
    const f = factsById.get(m.rosterId)!;
    const arch = assignedArch.get(m.rosterId)!;
    const traits: string[] = [];

    if (m.pfRank === 1) traits.push(`${fmt2(m.pfOfficial)} points`);
    else if (m.paRank === 1) traits.push('Most points faced');
    else if (f.streaks.openW >= 5) traits.push(`${f.streaks.openW}–0 start`);
    else if (f.streaks.openL >= 3 && m.inPlayoffs) traits.push(`0–${f.streaks.openL} comeback`);
    else if (bubbleGap !== null && playoffBubble?.rosterId === m.rosterId) traits.push(`${fmt2(bubbleGap)} to spare`);
    else if (bubbleGap !== null && firstOut?.rosterId === m.rosterId) traits.push(`Missed by ${fmt2(bubbleGap)}`);
    else if (f.streaks.openL >= 5) traits.push(`0–${f.streaks.openL} start`);
    else traits.push(`#${m.pfRank} of ${numTeams} in scoring`);

    if (f.failsRank === 1 && m.failedWaivers >= 20) traits.push(`${m.failedWaivers} rejected claims`);
    else if (m.luckDelta <= -1.0) traits.push(`${m.luckDelta.toFixed(2)} schedule luck`);
    else if (m.luckDelta >= 1.0) traits.push(`+${m.luckDelta.toFixed(2)} schedule luck`);
    else if (f.tradesRank === 1 && m.trades >= 4) traits.push(`${m.trades} trades`);
    else if (capabilities.hasTrades && m.trades === 0) traits.push('Zero trades');
    else if (!capabilities.isBestBall && m.coachingRank === 1) traits.push(`${m.coachingEff.toFixed(1)}% lineup IQ`);
    else if (f.allPlayRank === 1) traits.push(`${m.allPlayWins}–${m.allPlayLosses} all-play`);
    else if (!capabilities.isBestBall) traits.push(`${m.coachingEff.toFixed(1)}% lineup IQ`);
    else traits.push(`${m.allPlayWins}–${m.allPlayLosses} all-play`);

    if (m.hasBye) traits.push('First-round bye');
    else if (m.bestWeek.pts >= 185) traits.push(`${fmt2(m.bestWeek.pts)} in Week ${m.bestWeek.week}`);
    else if (capabilities.hasFaab && m.biggestBid && m.biggestBid.bid && m.biggestBid.bid >= Math.round(faabBudget * 0.3)) {
      traits.push(`$${m.biggestBid.bid} ${lastName(m.biggestBid.name)} bid`);
    } else if (f.wData?.best && f.wData.rank === 1) {
      traits.push(capabilities.hasFaab ? `$${f.wData.best.bid} ${lastName(f.wData.best.name)} steal` : `${lastName(f.wData.best.name)} waiver gem`);
    } else if (!capabilities.isBestBall && f.benchRank === 1) {
      traits.push(`${fmt1(m.benchLeft)} bench pts`);
    } else {
      traits.push(`${lastName(m.mvp.name)} MVP`);
    }

    // Opener hook (roast-forward, grounded in top anomaly)
    let openerHook: string;
    if (hasPlayoffs && m.pfRank === 1 && !m.inPlayoffs) {
      openerHook = `You outscored every team in the league (${fmt2(m.pfOfficial)}) and still watched the playoffs from the couch.`;
    } else if (f.streaks.openW >= 5 && f.streaks.bestL.len >= 3) {
      openerHook = `You opened ${f.streaks.openW}–0, fell off a ${f.streaks.bestL.len}-game cliff, and somehow kept the #${m.seed} seed.`;
    } else if (f.streaks.openL >= 3 && m.inPlayoffs) {
      openerHook = `Everyone wrote you off at 0–${f.streaks.openL}. You went ${m.h2hWins}–${Math.max(0, m.h2hLosses - f.streaks.openL)} after that and stole a playoff spot.`;
    } else if (f.streaks.openL >= 6 && (!hasPlayoffs || !m.inPlayoffs)) {
      openerHook = `An 0–${f.streaks.openL} start turned your season into a long wait for next year's draft.`;
    } else if (m.hasBye && m.wins <= Math.floor(numWeeks / 2) && !capabilities.hasLeagueMedian) {
      openerHook = `A ${recStr(m)} record somehow earned you a first-round bye. Your leaguemates have every right to complain.`;
    } else if (f.turnaround >= 75 && m.inPlayoffs && f.lastWk && f.prevWk) {
      openerHook = `You put up ${fmt2(f.prevWk.pts)} in Week ${f.prevWk.week}, exploded for ${fmt2(f.lastWk.pts)} in Week ${f.lastWk.week}, and crashed the bracket.`;
    } else if (m.paRank === 1 && f.paGapTo2nd >= 45) {
      openerHook = `Opponents dropped ${fmt2(m.paOfficial)} on your head, ${fmt2(f.paGapTo2nd)} more than anyone else had to survive.`;
    } else if (f.tradesRank === 1 && m.trades >= 5) {
      openerHook = `You were involved in ${m.trades} of the league's ${totals.totalTrades} trades and still ended up ${recStr(m)}.`;
    } else if (!capabilities.isBestBall && f.benchRank === 1 && m.benchLeft >= 160) {
      openerHook = `Your bench scored ${fmt1(m.benchLeft)} points you left sitting in plastic chairs.`;
    } else if (m.luckDelta >= 1.2 && m.pfRank > Math.ceil(numTeams / 2)) {
      openerHook = `#${m.pfRank} in scoring and ${recStr(m)} in the standings. Pure schedule theft.`;
    } else if (m.seed === numTeams) {
      openerHook = `Last place at ${recStr(m)} with ${fmt2(m.pfOfficial)} points. At least it is over.`;
    } else if (m.seed === 1) {
      openerHook = `${recStr(m)}, #${m.pfRank} in scoring, and the top seed. Everyone else played for second.`;
    } else if (firstOut && m.rosterId === firstOut.rosterId && bubbleGap !== null) {
      openerHook = `You matched the final playoff record at ${recStr(m)} and missed the cut by ${fmt2(bubbleGap)} season points.`;
    } else {
      openerHook = `${recStr(m)} with ${fmt2(m.pfOfficial)} points (#${m.pfRank} of ${numTeams}). Enough highs to keep hope alive, enough duds to hurt.`;
    }

    // Journey tagline
    let journeyTagline: string;
    if (f.streaks.openW >= 5 && f.streaks.bestL.len >= 3) {
      journeyTagline = `Opened ${f.streaks.openW}–0, dropped ${f.streaks.bestL.len} straight in Weeks ${f.streaks.bestL.start}–${f.streaks.bestL.end}, and closed ${f.streaks.closeW >= 2 ? `with ${f.streaks.closeW} straight wins` : `at ${recStr(m)}`}.`;
    } else if (f.streaks.openL >= 3 && f.streaks.bestW.len >= 4) {
      journeyTagline = `Answered 0–${f.streaks.openL} with ${f.streaks.bestW.len} straight wins in Weeks ${f.streaks.bestW.start}–${f.streaks.bestW.end} to finish ${recStr(m)}.`;
    } else if (f.turnaround >= 75 && f.lastWk && f.prevWk) {
      journeyTagline = `A ${fmt2(f.turnaround)}-point swing from Week ${f.prevWk.week} (${fmt2(f.prevWk.pts)}) to Week ${f.lastWk.week} (${fmt2(f.lastWk.pts)}) rewrote your year.`;
    } else if (f.streaks.bestL.len >= 4) {
      journeyTagline = `A ${f.streaks.bestL.len}-game skid in Weeks ${f.streaks.bestL.start}–${f.streaks.bestL.end} did the damage, even with ${fmt2(m.bestWeek.pts)} in Week ${m.bestWeek.week}.`;
    } else if (f.streaks.bestW.len >= 5) {
      journeyTagline = `A ${f.streaks.bestW.len}-game winning streak in Weeks ${f.streaks.bestW.start}–${f.streaks.bestW.end} carried you to ${recStr(m)}.`;
    } else {
      journeyTagline = `You swung from a ${fmt2(m.worstWeek.pts)} Week ${m.worstWeek.week} floor to a ${fmt2(m.bestWeek.pts)} Week ${m.bestWeek.week} ceiling.`;
    }

    // Luck verdict
    const luckVerdict = capabilities.hasLeagueMedian
      ? `You beat ${m.allPlayWins} of ${m.allPlayTotal} weekly scores. With League Median active, that pace was worth ${m.expectedWins.toFixed(2)} wins, and you finished ${m.luckDelta >= 0 ? `${m.luckDelta.toFixed(2)} ahead` : `${Math.abs(m.luckDelta).toFixed(2)} behind`}.`
      : `You beat ${m.allPlayWins} of ${m.allPlayTotal} opposing scores. That pace was worth ${m.expectedWins.toFixed(2)} wins. Your schedule ${m.luckDelta >= 0 ? 'handed you' : 'robbed you of'} ${Math.abs(m.luckDelta).toFixed(2)}.`;

    // Coaching note
    let coachingNote = 'Best Ball set your optimal lineup automatically every week.';
    if (!capabilities.isBestBall && m.worstSwap) {
      const sw = m.worstSwap;
      coachingNote = sw.costWin
        ? `You lost Week ${sw.week} by ${sw.lossMargin.toFixed(2)}. Starting ${sw.benched.name} over ${sw.started.name} adds ${sw.gain.toFixed(2)} and flips it to a ${(sw.gain - sw.lossMargin).toFixed(2)}-point win.`
        : `Even starting ${sw.benched.name} over ${sw.started.name} (+${sw.gain.toFixed(2)}) in Week ${sw.week} leaves the result unchanged, though it still hurts to look at.`;
    }

    // Front office headline + roast
    let frontOfficeHeadline: string;
    let frontOfficeRoast: string;
    if (capabilities.isBestBall) {
      frontOfficeHeadline = `${m.moves} roster moves on autopilot.`;
      frontOfficeRoast = `Best Ball kept your hands off the weekly lineup screen. You logged ${m.moves} total moves across ${numWeeks} weeks.`;
    } else if (m.trades === 0 && m.moves <= 12) {
      frontOfficeHeadline = `${m.moves} moves and zero trades.`;
      frontOfficeRoast = capabilities.hasFaab
        ? `You ignored the trade block, made ${m.moves} pickups, and left $${m.faabRemaining} of $${faabBudget} FAAB untouched like it earns interest.`
        : `You ignored the trade block and made only ${m.moves} pickups all season.`;
    } else if (f.failsRank === 1 && m.failedWaivers >= 20) {
      frontOfficeHeadline = `${m.failedWaivers} rejected claims and ${m.moves} pickups.`;
      frontOfficeRoast = `You had ${f.failsGapTo2nd} more failed waiver claims than second place.${capabilities.hasFaab && m.biggestBid ? ` Your top bid was $${m.biggestBid.bid} for ${m.biggestBid.name} (${m.biggestBid.starterPts} starter pts).` : ''}${m.toxicEx ? ` You added and dropped ${m.toxicEx.name} ${m.toxicEx.adds} separate times.` : ''}`;
    } else if (f.tradesRank === 1 && m.trades >= 4) {
      const pct = Math.round((m.trades / Math.max(1, totals.totalTrades)) * 100);
      frontOfficeHeadline = `${m.trades} trades, ${pct}% of the league's deals.`;
      frontOfficeRoast = `You treated the trade block like a day-trading terminal with ${m.trades} deals and ${m.moves} pickups.${capabilities.hasFaab ? ` You spent $${m.faabUsed} of your $${faabBudget} FAAB.` : ''}${m.toxicEx ? ` You also circled back to ${m.toxicEx.name} ${m.toxicEx.adds} times.` : ''}`;
    } else if (f.movesRank === 1 && m.moves >= 25) {
      frontOfficeHeadline = `League-high ${m.moves} moves${m.trades ? ` and ${m.trades} trades` : ''}.`;
      frontOfficeRoast = `Nobody churned the wire harder than your ${m.moves} pickups.${m.toxicEx ? ` You added and dropped ${m.toxicEx.name} ${m.toxicEx.adds} times.` : ''}${f.wData?.best ? ` Your best claim was ${f.wData.best.name}${capabilities.hasFaab ? ` ($${f.wData.best.bid})` : ''} for ${f.wData.best.total} starter pts.` : ''}`;
    } else {
      frontOfficeHeadline = `${m.moves} moves${capabilities.hasTrades ? `, ${m.trades} ${m.trades === 1 ? 'trade' : 'trades'}` : ''}${m.failedWaivers ? `, ${m.failedWaivers} rejected` : ''}.`;
      frontOfficeRoast = `${capabilities.hasFaab ? `You spent $${m.faabUsed} of $${faabBudget} FAAB across ${m.moves} pickups.` : `You logged ${m.moves} waiver and free-agent pickups.`}${f.wData?.best ? ` Top pickup: ${f.wData.best.name} (${f.wData.best.total} starter pts).` : ''}${m.toxicEx ? ` You picked up ${m.toxicEx.name} ${m.toxicEx.adds} times.` : ''}`;
    }

    // Rival note
    let rivalNote = 'Head-to-head margins were spread evenly across your schedule.';
    if (m.victim && m.nemesis) {
      rivalNote = `You took ${m.victim.displayName} by ${Math.abs(m.victim.margin).toFixed(2)} points (${m.victim.record}). ${m.nemesis.displayName} owned you by ${Math.abs(m.nemesis.margin).toFixed(2)} (${m.nemesis.record}).`;
    }

    // Archetype desc
    let archetypeDesc: string;
    if (hasPlayoffs && m.pfRank === 1 && !m.inPlayoffs) {
      archetypeDesc = `${f.closeLosses.length >= 2 ? `${f.closeLosses.length} losses came by ${fmt2(f.closeLossesSum)} combined points. ` : ''}You led the league with ${fmt2(m.pfOfficial)} points and missed the playoffs at ${recStr(m)}.`;
    } else if (f.streaks.openW >= 5 && f.streaks.bestL.len >= 3) {
      archetypeDesc = `You started ${f.streaks.openW}–0, lost ${f.streaks.bestL.len} straight, made ${m.trades} trades, and still held the #${m.seed} seed at ${m.allPlayWins}–${m.allPlayLosses} all-play.`;
    } else if (f.streaks.openL >= 3 && m.inPlayoffs) {
      archetypeDesc = `Started 0–${f.streaks.openL}, refused to fold, and turned ${m.moves} moves into a #${m.seed} playoff seed.`;
    } else if (m.hasBye && m.wins <= Math.floor(numWeeks / 2) && !capabilities.hasLeagueMedian) {
      archetypeDesc = `You finished ${recStr(m)}${!capabilities.isBestBall ? ` while leaving ${fmt1(m.benchLeft)} points on your bench` : ''}, yet still walked off with a first-round bye.`;
    } else if (m.paRank === 1 && f.paGapTo2nd >= 40) {
      archetypeDesc = `Opponents averaged ${(m.paOfficial / safeNumWeeks).toFixed(1)} points per game against you, ${fmt1(f.paGapTo2nd)} more total than anyone else faced.`;
    } else if (f.turnaround >= 75 && bubbleGap !== null && playoffBubble?.rosterId === m.rosterId && f.lastWk) {
      archetypeDesc = `You dropped ${fmt2(f.lastWk.pts)} in Week ${f.lastWk.week} to grab the final playoff spot by ${fmt2(bubbleGap)} season points over ${firstOut!.teamName}.`;
    } else {
      archetypeDesc = `Finished ${recStr(m)} (#${m.seed} ${hasPlayoffs ? 'seed' : 'overall'}) with ${fmt2(m.pfOfficial)} points${!capabilities.isBestBall ? `, ${m.coachingEff.toFixed(1)}% lineup efficiency,` : ''} and ${m.luckDelta >= 0 ? '+' : ''}${m.luckDelta.toFixed(2)} wins of schedule luck.`;
    }

    const closingSuffix = !hasPlayoffs
      ? m.seed === 1
        ? ' You took the regular-season crown.'
        : ''
      : league.playoffPhase === 'upcoming'
        ? m.hasBye
          ? ' Enjoy the first-round bye.'
          : m.inPlayoffs
            ? ' You are in the playoff bracket.'
            : ' Better luck next draft.'
        : m.hasBye
          ? ' That earned a first-round bye.'
          : m.inPlayoffs
            ? ' That clinched a playoff spot.'
            : ' Missed the playoff cut.';
    const seedLabel = hasPlayoffs ? `the #${m.seed} seed` : `#${m.seed} overall`;
    let finaleStakes: string;
    if (!f.lastWk || f.lastWk.isBye) {
      finaleStakes = `You had a Week ${f.lastWk?.week ?? numWeeks} bye (${fmt2(f.lastWk?.pts ?? 0)} pts) and finished ${seedLabel} at ${recStr(m)}.${closingSuffix}`;
    } else {
      const verb = f.lastWk.tied ? 'tied' : f.lastWk.won ? 'beat' : 'lost to';
      finaleStakes = `You ${verb} ${f.lastWk.oppTeam} ${f.lastWk.tied ? '' : `by ${fmt2(f.lastMargin)} `}in Week ${f.lastWk.week} to lock in ${seedLabel} at ${recStr(m)}.${closingSuffix}`;
    }

    // Poster quote (short punchy roast)
    let posterQuote: string;
    if (hasPlayoffs && m.pfRank === 1 && !m.inPlayoffs) {
      posterQuote = `${fmt2(m.pfOfficial)} points. First in scoring. No playoff game.`;
    } else if (f.streaks.openW >= 5 && f.streaks.bestL.len >= 3) {
      posterQuote = `${f.streaks.openW} straight wins, ${f.streaks.bestL.len} straight losses, still the #${m.seed} seed.`;
    } else if (f.streaks.openL >= 3 && m.inPlayoffs) {
      posterQuote =
        m.failedWaivers >= 25
          ? `0–${f.streaks.openL} to the playoffs with ${m.failedWaivers} rejected claims.`
          : `Started 0–${f.streaks.openL} and crashed the playoffs anyway.`;
    } else if (m.hasBye && m.wins <= Math.floor(numWeeks / 2) && !capabilities.hasLeagueMedian) {
      posterQuote = `Went ${recStr(m)} and still got a week off.`;
    } else if (f.turnaround >= 75 && f.prevWk && f.lastWk) {
      posterQuote = `From ${fmt2(f.prevWk.pts)} to ${fmt2(f.lastWk.pts)} in seven days.`;
    } else if (m.paRank === 1 && f.paGapTo2nd >= 40) {
      posterQuote = `Every opponent saved their best week for me.`;
    } else if (f.tradesRank === 1 && m.trades >= 5) {
      posterQuote = `${m.trades} trades and zero impulse control.`;
    } else if (!capabilities.isBestBall && f.benchRank === 1 && m.benchLeft >= 150) {
      posterQuote = `Left ${fmt1(m.benchLeft)} points on the bench like it was a strategy.`;
    } else if (!capabilities.isBestBall && m.coachingRank === 1) {
      posterQuote = `#1 in lineup efficiency at ${m.coachingEff.toFixed(1)}%. No bench regrets.`;
    } else if (m.seed === numTeams) {
      posterQuote = `${recStr(m)}. Somebody had to hold up the standings.`;
    } else {
      posterQuote = `${recStr(m)}, #${m.pfRank} in scoring, ${m.luckDelta >= 0 ? '+' : ''}${m.luckDelta.toFixed(2)} schedule luck.`;
    }

    // Waiver line
    let waiverLine = '';
    if (f.wData?.best) {
      const b = f.wData.best;
      const w = f.wData.worst;
      if (w) {
        waiverLine = `You burned $${w.bid} on ${w.name} for ${w.total} starter points. At least $${b.bid} claim ${b.name} bailed you out with ${b.total} points across ${b.starts.length} ${b.starts.length === 1 ? 'start' : 'starts'}.`;
      } else if (capabilities.hasFaab) {
        waiverLine = `${b.name} cost $${b.bid} FAAB and paid back ${b.total} starter points across ${b.starts.length} ${b.starts.length === 1 ? 'start' : 'starts'}, peaking at ${f.wData.peak?.pts ?? b.total} in Week ${f.wData.peak?.week ?? b.from}.`;
      } else {
        waiverLine = `${b.name} was your best wire add with ${b.total} starter points across ${b.starts.length} ${b.starts.length === 1 ? 'start' : 'starts'}, peaking at ${f.wData.peak?.pts ?? b.total} in Week ${f.wData.peak?.week ?? b.from}.`;
      }
    }

    m.copy = {
      accent: m.copy.accent,
      archetype: arch.title,
      archetypeBadge: arch.badge,
      archetypeDesc,
      traits: traits.slice(0, 3),
      openerHook,
      journeyTagline,
      luckVerdict,
      coachingNote,
      frontOfficeHeadline,
      frontOfficeRoast,
      rivalNote,
      finaleStakes,
      posterQuote,
      waiverLine,
    };
  }

  // Generate trade side notes dynamically
  for (const t of trades) {
    for (const side of t.sides) {
      if (side.reason || !side.rows.length) continue;
      const flips = side.rows.filter((r) => r.flip !== 0);
      const bestRow = [...side.rows].sort((a, b) => Math.abs(b.flip) - Math.abs(a.flip) || Math.abs(b.delta) - Math.abs(a.delta))[0];
      const namesIn = side.received.map((p) => lastName(p.name)).join(' and ') || 'the return';
      if (side.wins > 0) {
        side.note = `Adding ${namesIn} flipped ${side.wins} ${side.wins === 1 ? 'game' : 'games'} and added ${side.net >= 0 ? '+' : ''}${side.net.toFixed(2)} optimal lineup points across ${side.rows.length} weeks.`;
      } else if (side.wins < 0) {
        side.note = `Keeping your original roster would have won ${Math.abs(side.wins)} more ${Math.abs(side.wins) === 1 ? 'game' : 'games'} (${side.net.toFixed(2)} lineup pts over ${side.rows.length} weeks).`;
      } else if (flips.length > 0) {
        side.note = `This deal traded wins even: Week ${bestRow.week} swung ${bestRow.delta >= 0 ? '+' : ''}${bestRow.delta.toFixed(2)} pts, netting ${side.net >= 0 ? '+' : ''}${side.net.toFixed(2)} overall.`;
      } else {
        side.note = `Over ${side.rows.length} weeks, ${namesIn} shifted optimal scoring by ${side.net >= 0 ? '+' : ''}${side.net.toFixed(2)} points without flipping a matchup result.`;
      }
    }
  }

  // Build League Superlatives dynamically
  const sups: SuperlativeItem[] = [];
  const unluckiestMgr = sortedLuck[sortedLuck.length - 1];
  const luckiestMgr = sortedLuck[0];
  const topPf = sortedPf[0];
  const topPa = sortedPA[0];
  const topFails = sortedFails[0];
  const topTrader = sortedTrades[0];
  const topBench = sortedBench[0];

  if (unluckiestMgr) {
    const isTopScorerOut = hasPlayoffs && Boolean(topPf) && topPf.rosterId === unluckiestMgr.rosterId && !topPf.inPlayoffs;
    sups.push({
      id: 'cursed',
      eyebrow: 'THE CURSE AWARD',
      title: isTopScorerOut ? `#1 in points, ${recStr(topPf)} in life` : `Robbed by the schedule`,
      winner: unluckiestMgr.displayName,
      teamName: unluckiestMgr.teamName,
      rosterId: unluckiestMgr.rosterId,
      avatar: unluckiestMgr.avatar,
      stat: `${unluckiestMgr.luckDelta.toFixed(2)} WINS`,
      substat: `${recStr(unluckiestMgr)} • #${unluckiestMgr.pfRank} PF`,
      blurb: `${unluckiestMgr.teamName} scored ${fmt2(unluckiestMgr.pfOfficial)} points (#${unluckiestMgr.pfRank}) and went ${unluckiestMgr.allPlayWins}–${unluckiestMgr.allPlayLosses} all-play, yet finished ${recStr(unluckiestMgr)}.`,
      color: '#FF5A79',
    });
  }

  if (luckiestMgr && luckiestMgr.luckDelta > 0) {
    sups.push({
      id: 'luckiest',
      eyebrow: 'HORSESHOE AWARD',
      title: `#${luckiestMgr.pfRank} in scoring, ${recStr(luckiestMgr)} in record`,
      winner: luckiestMgr.displayName,
      teamName: luckiestMgr.teamName,
      rosterId: luckiestMgr.rosterId,
      avatar: luckiestMgr.avatar,
      stat: `+${luckiestMgr.luckDelta.toFixed(2)} WINS`,
      substat: `#${luckiestMgr.pfRank} PF • Seed #${luckiestMgr.seed}`,
      blurb: `Expected ${luckiestMgr.expectedWins.toFixed(2)} wins from a ${luckiestMgr.allPlayWins}–${luckiestMgr.allPlayLosses} all-play pace. The schedule politely handed over ${luckiestMgr.wins}.`,
      color: '#FB7185',
    });
  }

  if (league.records.closestGame) {
    const cg = league.records.closestGame;
    const winMgr = managers.find((m) => m.displayName === cg.winner) || managers[0];
    sups.push({
      id: 'photo-finish',
      eyebrow: 'CLOSEST GAME',
      title: `Decided by ${cg.margin.toFixed(2)} points`,
      winner: cg.winner,
      teamName: winMgr.teamName,
      rosterId: winMgr.rosterId,
      avatar: winMgr.avatar,
      stat: `${cg.margin.toFixed(2)} PTS`,
      substat: `Wk ${cg.week} • ${cg.winnerPts.toFixed(2)}–${cg.loserPts.toFixed(2)}`,
      blurb: `${cg.winner} edged ${cg.loser} in Week ${cg.week} by ${cg.margin.toFixed(2)} points, the tightest finish of ${league.season}.`,
      color: '#FACC15',
    });
  }

  if (league.records.biggestBlowout) {
    const bo = league.records.biggestBlowout;
    const winMgr = managers.find((m) => m.displayName === bo.winner) || managers[0];
    sups.push({
      id: 'massacre',
      eyebrow: 'CRIME SCENE',
      title: `The ${bo.margin.toFixed(1)}-point blowout`,
      winner: bo.winner,
      teamName: `vs. ${bo.loser}`,
      rosterId: winMgr.rosterId,
      avatar: winMgr.avatar,
      stat: `+${bo.margin.toFixed(2)}`,
      substat: `Wk ${bo.week} • ${bo.winnerPts.toFixed(2)}–${bo.loserPts.toFixed(2)}`,
      blurb: `${bo.winner} hung ${bo.winnerPts.toFixed(2)} on ${bo.loser} (${bo.loserPts.toFixed(2)}) in Week ${bo.week}. Nobody called mercy.`,
      color: '#F472B6',
    });
  }

  if (capabilities.hasDivisions && league.divisions.length >= 2) {
    const sortedDivs = [...league.divisions].sort((a, b) => b.wins - a.wins);
    const bestDiv = sortedDivs[0];
    const worstDiv = sortedDivs[sortedDivs.length - 1];
    sups.push({
      id: 'divisions',
      eyebrow: 'DIVISION GAP',
      title: `${bestDiv.name} (${bestDiv.record}) vs. ${worstDiv.name} (${worstDiv.record})`,
      winner: `${bestDiv.name} Division`,
      teamName: `${bestDiv.above500Count} of ${bestDiv.teamCount} above .500`,
      rosterId: bestDiv.winnerRosterId,
      avatar: league.avatar,
      stat: bestDiv.record,
      substat: `${worstDiv.name}: ${worstDiv.record}`,
      blurb: `${bestDiv.name} posted a ${bestDiv.record} combined record compared to ${worstDiv.name} at ${worstDiv.record}.`,
      color: '#00CEB8',
    });
  }

  if (topPa) {
    const gap = sortedPA.length > 1 ? topPa.paOfficial - sortedPA[1].paOfficial : 0;
    sups.push({
      id: 'punching-bag',
      eyebrow: 'IRON CHIN AWARD',
      title: `${fmt2(topPa.paOfficial)} points against`,
      winner: topPa.displayName,
      teamName: topPa.teamName,
      rosterId: topPa.rosterId,
      avatar: topPa.avatar,
      stat: `${(topPa.paOfficial / safeNumWeeks).toFixed(1)} PPG`,
      substat: `${gap.toFixed(1)} more than #2`,
      blurb: `Opponents averaged ${(topPa.paOfficial / safeNumWeeks).toFixed(2)} points per week against ${topPa.teamName}, ${gap.toFixed(2)} more than the next toughest schedule.`,
      color: '#F43F5E',
    });
  }

  if (!capabilities.isBestBall && topFails && topFails.failedWaivers >= 10) {
    sups.push({
      id: 'waiver-addict',
      eyebrow: '3 AM INSOMNIA AWARD',
      title: `${topFails.failedWaivers} rejected waiver claims`,
      winner: topFails.displayName,
      teamName: topFails.teamName,
      rosterId: topFails.rosterId,
      avatar: topFails.avatar,
      stat: `${topFails.failedWaivers} FAILS`,
      substat: `${topFails.moves} moves • ${recStr(topFails)}`,
      blurb: `${topFails.displayName} led the league in rejected claims (${topFails.failedWaivers}) and completed ${topFails.moves} roster moves.`,
      color: '#2DD4BF',
    });
  }

  if (capabilities.hasTrades && topTrader && topTrader.trades >= 2) {
    const pct = Math.round((topTrader.trades / Math.max(1, totals.totalTrades)) * 100);
    sups.push({
      id: 'trade-king',
      eyebrow: 'TRADE ADDICT',
      title: `${topTrader.trades} trades completed`,
      winner: topTrader.displayName,
      teamName: topTrader.teamName,
      rosterId: topTrader.rosterId,
      avatar: topTrader.avatar,
      stat: `${topTrader.trades} TRADES`,
      substat: `${pct}% of league deals`,
      blurb: `${topTrader.displayName} took part in ${topTrader.trades} of the league's ${totals.totalTrades} completed trades.`,
      color: '#A78BFA',
    });
  }

  if (league.records.topPlayerGame) {
    const tg = league.records.topPlayerGame;
    const mgr = managers.find((m) => m.displayName === tg.manager) || managers[0];
    sups.push({
      id: 'nuclear-game',
      eyebrow: 'SINGLE-GAME SUPERNOVA',
      title: `${tg.player} dropped ${tg.points.toFixed(2)}`,
      winner: tg.manager,
      teamName: mgr.teamName,
      rosterId: mgr.rosterId,
      avatar: mgr.avatar,
      stat: `${tg.points.toFixed(2)} PTS`,
      substat: `Week ${tg.week} • League high`,
      blurb: `${tg.player} put up ${tg.points.toFixed(2)} points for ${mgr.teamName} in Week ${tg.week}, the highest individual starter game of ${league.season}.`,
      color: '#34D399',
    });
  }

  if (!capabilities.isBestBall && topBench && topBench.benchLeft > 0) {
    sups.push({
      id: 'bench-bandit',
      eyebrow: 'BENCH COACH OF THE YEAR',
      title: `${fmt2(topBench.benchLeft)} left on the bench`,
      winner: topBench.displayName,
      teamName: topBench.teamName,
      rosterId: topBench.rosterId,
      avatar: topBench.avatar,
      stat: `${fmt1(topBench.benchLeft)} PTS`,
      substat: `${topBench.coachingEff.toFixed(1)}% efficiency`,
      blurb: `${topBench.teamName} left ${(topBench.benchLeft / safeNumWeeks).toFixed(1)} points per week on the sideline, ranking #${topBench.coachingRank} of ${numTeams} in lineup IQ.`,
      color: '#F97316',
    });
  }

  const bestWaiverRow = waivers
    .filter((w) => w.best !== null)
    .sort((a, b) => b.best!.total - a.best!.total)[0];
  if (bestWaiverRow?.best) {
    const mgr = teamById(bestWaiverRow.owner);
    const b = bestWaiverRow.best;
    sups.push({
      id: 'steal',
      eyebrow: 'WAIVER STEAL OF THE YEAR',
      title: capabilities.hasFaab ? `$${b.bid} for ${b.name} (${b.total} pts)` : `${b.name} (${b.total} starter pts)`,
      winner: mgr.displayName,
      teamName: mgr.teamName,
      rosterId: mgr.rosterId,
      avatar: mgr.avatar,
      stat: `${b.total.toFixed(1)} PTS`,
      substat: capabilities.hasFaab ? `$${b.bid} FAAB • ${b.starts.length} starts` : `${b.starts.length} starts`,
      blurb: `${mgr.teamName} got ${b.total.toFixed(1)} starter points from ${b.name} across ${b.starts.length} starts${capabilities.hasFaab ? ` for $${b.bid} FAAB` : ''}.`,
      color: '#22D3EE',
    });
  }

  league.superlatives = sups;

  // Generate dynamic RecordStories for League Reel Awards
  const allScores = managers.flatMap((team) => team.weeks.map((w) => ({ ...w, team })));
  const highestWk = [...allScores].sort((a, b) => b.pts - a.pts)[0];
  const lowestWk = [...allScores].sort((a, b) => a.pts - b.pts)[0];
  const wonGames = allScores
    .filter((w) => !w.isBye && w.won)
    .map((w) => ({ ...w, margin: Number((w.pts - w.oppPts).toFixed(2)) }))
    .sort((a, b) => a.margin - b.margin);
  const narrowWin = wonGames[0];
  const bigBlowout = wonGames[wonGames.length - 1];
  const topPlayer = highlights.players[0];
  const topBid = highlights.bids[0];
  const worstWaiverRow = waivers
    .filter((w) => w.worst !== null)
    .sort((a, b) => a.worst!.total - b.worst!.total || b.worst!.bid - a.worst!.bid)[0];
  const topInjury = injuries[0];
  const bestDraft = draft[0];
  const worstDraft = draft[draft.length - 1];
  const lateRoundMvp = draft
    .flatMap((d) => d.picks.filter((p) => p.round >= Math.max(6, d.rounds - 4)).map((p) => ({ ...p, owner: d.owner })))
    .sort((a, b) => b.counted - a.counted)[0];
  const byRecord = [...managers].sort((a, b) => b.wins - a.wins || b.pfOfficial - a.pfOfficial);
  const bestTeam = byRecord[0];
  const worstTeam = byRecord[byRecord.length - 1];

  const rankedSides = trades.flatMap((t) => t.sides.filter((s) => !s.reason).map((s) => ({ t, s })));
  const bestDeal = [...rankedSides].filter((x) => x.s.wins > 0).sort((a, b) => b.s.wins - a.s.wins || b.s.net - a.s.net)[0];
  const worstDeal = [...rankedSides].filter((x) => x.s.wins < 0).sort((a, b) => a.s.wins - b.s.wins || a.s.net - b.s.net)[0];

  return {
    highestWeek: highestWk
      ? highestWk.isBye
        ? `${highestWk.team.teamName} posted ${highestWk.pts.toFixed(2)} during a Week ${highestWk.week} bye, the top lineup score of ${league.season}.`
        : `${highestWk.team.teamName} lit up ${highestWk.oppName} for ${highestWk.pts.toFixed(2)} in Week ${highestWk.week}, the top lineup score of ${league.season}.`
      : '',
    lowestWeek: lowestWk
      ? lowestWk.isBye
        ? `${lowestWk.team.teamName} posted ${lowestWk.pts.toFixed(2)} during a Week ${lowestWk.week} bye. Even a perfect lineup only reached ${lowestWk.optPts.toFixed(2)}.`
        : `${lowestWk.team.teamName} posted ${lowestWk.pts.toFixed(2)} against ${lowestWk.oppName} in Week ${lowestWk.week}. Even a perfect lineup only reached ${lowestWk.optPts.toFixed(2)}.`
      : '',
    closestGame: narrowWin
      ? `${narrowWin.team.teamName} survived ${narrowWin.oppName} by ${narrowWin.margin.toFixed(2)} points in Week ${narrowWin.week} (${narrowWin.pts.toFixed(2)}–${narrowWin.oppPts.toFixed(2)}). One stat correction away from disaster.`
      : '',
    blowout: bigBlowout
      ? `${bigBlowout.team.teamName} buried ${bigBlowout.oppName} by ${bigBlowout.margin.toFixed(2)} points in Week ${bigBlowout.week} (${bigBlowout.pts.toFixed(2)}–${bigBlowout.oppPts.toFixed(2)}).`
      : '',
    playerGame: topPlayer
      ? `${topPlayer.name} went nuclear for ${topPlayer.value.toFixed(2)} points in Week ${topPlayer.week} for ${teamById(topPlayer.owner).teamName}.`
      : '',
    highestBid: topBid
      ? topBid.next > 0
        ? `The next bid for ${topBid.name} was $${topBid.next}. ${teamById(topBid.owner).teamName} overpaid by $${Math.max(0, topBid.value - topBid.next - 1)} to lock him in.`
        : `${teamById(topBid.owner).teamName} dropped $${topBid.value} FAAB on ${topBid.name} in Week ${topBid.week} with zero competing bids.`
      : '',
    bestWaiver: bestWaiverRow?.best
      ? `${teamById(bestWaiverRow.owner).teamName} grabbed ${bestWaiverRow.best.name}${capabilities.hasFaab ? ` for $${bestWaiverRow.best.bid}` : ''} and banked ${bestWaiverRow.best.total.toFixed(1)} starter points across ${bestWaiverRow.best.starts.length} starts.`
      : '',
    worstWaiver: worstWaiverRow?.worst
      ? `${teamById(worstWaiverRow.owner).teamName} spent $${worstWaiverRow.worst.bid} on ${worstWaiverRow.worst.name} and got ${worstWaiverRow.worst.total.toFixed(1)} starter points in return.`
      : '',
    injuries: topInjury && topInjury.points > 0
      ? `${topInjury.team} lost an estimated ${topInjury.points.toFixed(2)} optimal lineup points across ${topInjury.events.length} weeks to Out and IR absences${topInjury.wins > 0 ? `, costing ${topInjury.wins} potential ${topInjury.wins === 1 ? 'win' : 'wins'}` : ''}.`
      : '',
    lateRound: lateRoundMvp
      ? `${teamById(lateRoundMvp.owner).teamName} stole ${lateRoundMvp.name} in Round ${lateRoundMvp.round}. He contributed ${lateRoundMvp.counted.toFixed(2)} optimal draft points.`
      : '',
    worstDraft: worstDraft
      ? `${teamById(worstDraft.owner).teamName} drafted the weakest board at ${worstDraft.points.toFixed(2)} replay points (${worstDraft.record}) and had to fix it in-season.`
      : '',
    bestDraft: bestDraft && draft[1]
      ? `Freezing every draft board with optimal starts gives ${teamById(bestDraft.owner).teamName} the crown by ${(bestDraft.points - draft[1].points).toFixed(2)} points over ${teamById(draft[1].owner).teamName}.`
      : '',
    worstTeam: worstTeam
      ? `${worstTeam.teamName} finished last at ${recStr(worstTeam)} with ${fmt2(worstTeam.pfOfficial)} points (#${worstTeam.pfRank} of ${numTeams}).`
      : '',
    bestTeam: bestTeam && byRecord[1]
      ? `${bestTeam.teamName} took first at ${recStr(bestTeam)} with ${fmt2(bestTeam.pfOfficial)} points${bestTeam.wins === byRecord[1].wins ? `, edging ${byRecord[1].teamName} on points by ${(bestTeam.pfOfficial - byRecord[1].pfOfficial).toFixed(2)}` : ''}.`
      : '',
    bestTrade: bestDeal
      ? `${teamById(bestDeal.s.id).teamName} gained +${bestDeal.s.wins} ${bestDeal.s.wins === 1 ? 'win' : 'wins'} and ${bestDeal.s.net >= 0 ? '+' : ''}${bestDeal.s.net.toFixed(2)} optimal lineup points across ${bestDeal.s.rows.length} replayed weeks.`
      : '',
    worstTrade: worstDeal
      ? `${teamById(worstDeal.s.id).teamName} gave away ${Math.abs(worstDeal.s.wins)} ${Math.abs(worstDeal.s.wins) === 1 ? 'win' : 'wins'} (${worstDeal.s.net.toFixed(2)} lineup pts) across ${worstDeal.s.rows.length} weeks.`
      : '',
  };
}
