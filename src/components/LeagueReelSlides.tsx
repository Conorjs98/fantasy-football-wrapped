import { motion, useReducedMotion } from 'framer-motion';
import { TrendingDown, TrendingUp, Trophy, Zap } from 'lucide-react';
import type { ManagerData, WrappedBundle } from '../types';
import type { StorySlideConfig } from './StoryEngine';
import { KineticBackground } from './KineticBackground';
import { Avatar } from './Avatar';
import { AnimatedNumber } from './AnimatedNumber';
import { WrappedBrandMark } from './PositionBadge';
import { allPlayScene } from './LeagueLab';
import { leagueMedianSlides } from './LeagueMedian';
import { recordSlides, seasonSlides } from './Records';
import { leagueDeals } from './TradeDesk';
import { formatRecord } from '../utils/leagueMedian';

interface BuildLeagueReelOpts {
  bundle: WrappedBundle;
  onSelectManager: (manager: ManagerData) => void;
  onOpenAwards: () => void;
  onOpenMedianRankings: () => void;
}

function HonorsIntro({
  managers,
  awardCount,
  numWeeks,
}: {
  managers: ManagerData[];
  awardCount: number;
  numWeeks: number;
}) {
  const reduced = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;
  const half = Math.ceil(managers.length / 2);
  const totalMatchups = Math.floor((managers.length * numWeeks) / 2);

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between px-6 text-center">
      <KineticBackground variant="honors" />

      <div className="relative z-10 flex w-full justify-center gap-1.5 opacity-60">
        {managers.slice(0, Math.min(6, half)).map((m, i) => (
          <motion.div
            key={m.rosterId}
            initial={reduced ? false : { opacity: 0, y: -10, scale: 0.85 }}
            animate={{ opacity: 0.72, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 + i * 0.06, ease }}
          >
            <Avatar src={m.avatar} alt="" size="xs" />
          </motion.div>
        ))}
      </div>

      <div className="relative z-10 flex flex-col items-center">
        <motion.div
          initial={reduced ? false : { opacity: 0, scale: 0.82, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.12, ease }}
          className="relative mb-4 flex h-24 w-24 items-center justify-center"
        >
          <motion.div
            className="absolute inset-0 rounded-full bg-[#FFCF69]/25 blur-2xl"
            animate={reduced ? undefined : { scale: [0.92, 1.12, 0.92], opacity: [0.55, 0.9, 0.55] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <img
            src="/img/cup.webp"
            alt="League Honors trophy"
            className="relative h-22 w-22 object-contain drop-shadow-[0_10px_28px_rgba(255,207,105,0.45)]"
          />
        </motion.div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.28, ease }}
          className="story-kicker text-[#ffda88]"
        >
          League Honors • {awardCount} awards
        </motion.div>

        <motion.h2
          initial={reduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.46, ease }}
          className="mt-3 text-balance font-display text-[clamp(34px,10.5cqw,46px)] font-black leading-[0.98] tracking-tight text-white"
        >
          Now for{' '}
          <span className="bg-gradient-to-r from-[#ffdf8e] via-[#ffcf69] to-[#49e9cf] bg-clip-text text-transparent">
            League Honors.
          </span>
        </motion.h2>

        <motion.p
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.05, ease }}
          className="mt-4 max-w-[280px] text-pretty text-[15px] font-medium leading-snug text-slate-200/90"
        >
          {numWeeks} weeks and {totalMatchups} matchups. Every league record and season award, next.
        </motion.p>
      </div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 1.55, ease }}
        className="relative z-10 flex w-full flex-col items-center gap-3"
      >
        <div className="flex justify-center gap-1.5 opacity-60">
          {managers.slice(half, half + 6).map((m, i) => (
            <motion.div
              key={m.rosterId}
              initial={reduced ? false : { opacity: 0, y: 10, scale: 0.85 }}
              animate={{ opacity: 0.72, y: 0, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.16 + i * 0.06, ease }}
            >
              <Avatar src={m.avatar} alt="" size="xs" />
            </motion.div>
          ))}
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#ffcf69]/30 bg-[#142038]/80 px-4 py-1.5 font-mono-stat text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffda88]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#ffcf69]" />
          Award 1 of {awardCount} next
        </div>
      </motion.div>
    </div>
  );
}

export function buildLeagueReelSlides({
  bundle,
  onSelectManager,
  onOpenAwards,
  onOpenMedianRankings,
}: BuildLeagueReelOpts): StorySlideConfig[] {
  const { dataset } = bundle;
  const { league, managers } = dataset;
  const byId = (rid: number) => managers.find((m) => m.rosterId === rid);

  const sortedLuck = [...managers].sort((a, b) => b.luckDelta - a.luckDelta);
  const sortedPA = [...managers].sort((a, b) => b.paOfficial - a.paOfficial);
  const cursedMgr = sortedLuck[sortedLuck.length - 1];
  const punchingBagMgr = sortedPA[0];
  const luckiestMgr = sortedLuck[0];

  // Dynamic plot twists: longest losing skid by a top half team, best comeback/win streak, biggest YoY jump or blowout
  const skidMgr = [...managers].sort((a, b) => b.longestLossStreak - a.longestLossStreak || b.wins - a.wins)[0];
  const hotStreakMgr = [...managers].sort((a, b) => b.longestWinStreak - a.longestWinStreak || b.pfOfficial - a.pfOfficial)[0];
  const glowUpMgr = [...managers]
    .filter((m) => m.prevSeason !== null)
    .sort((a, b) => b.wins - b.prevSeason!.wins - (a.wins - a.prevSeason!.wins))[0];
  const highWkMgr = [...managers].sort((a, b) => b.bestWeek.pts - a.bestWeek.pts)[0];

  const awardSlides = [...recordSlides(bundle), ...leagueDeals(bundle), ...seasonSlides(bundle)];

  // Build Round 1 playoff matchups from Sleeper winners_bracket or top seeds
  const round1 = league.bracket.filter((g) => g.round === 1 && g.t1 != null && g.t2 != null);
  const byeSeeds = managers.filter((m) => m.hasBye);

  const slides: StorySlideConfig[] = [
    // REEL 1: LEAGUE OPENER
    {
      id: 'reel-opener',
      label: `${league.name.toUpperCase()}`,
      durationMs: 12500,
      ambientColor: '#00CEB8',
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-6 pb-10 pt-24">
          <KineticBackground variant="waves" accent="#00CEB8" />
          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="sleeper-card inline-flex items-center gap-2 rounded-full px-3 py-1"
            >
              <WrappedBrandMark className="h-3.5 w-3.5" />
              <span className="font-mono-stat text-[10px] font-bold uppercase tracking-[0.2em] text-[#00CEB8]">
                LEAGUE REEL • {league.weeksCovered.toUpperCase()}
              </span>
            </motion.div>

            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.16, type: 'spring' }}
              className="mt-6 flex items-center gap-3.5"
            >
              <Avatar src={league.avatar} alt={league.name} size="lg" ringColor="#00CEB8" />
              <div className="min-w-0">
                <div className="font-mono-stat text-[11px] uppercase tracking-wider text-slate-400">
                  {league.numTeams} MANAGERS • {league.numWeeks} WEEKS
                </div>
                <div className="truncate font-display text-2xl font-extrabold text-white">{league.name}</div>
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28 }}
              className="mt-6 font-display text-[42px] font-black leading-[0.96] tracking-tight text-white"
            >
              {league.numWeeks} weeks.
              <br />
              <span className="font-accent-italic text-[#00CEB8]">{league.numTeams} teams, zero quiet Sundays.</span>
            </motion.h1>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="relative z-10 grid grid-cols-2 gap-2.5"
          >
            {[
              { label: 'TOTAL POINTS', val: league.totals.totalPoints, dec: 1 },
              { label: 'ROSTER MOVES', val: league.totals.totalMoves, dec: 0 },
              { label: 'COMPLETED TRADES', val: league.totals.totalTrades, dec: 0 },
              { label: 'REJECTED WAIVERS', val: league.totals.totalFailedWaivers, dec: 0 },
            ].map((s) => (
              <div key={s.label} className="sleeper-card rounded-2xl p-3.5">
                <div className="font-mono-stat text-[9px] uppercase tracking-wider text-slate-400">{s.label}</div>
                <div className="mt-1 font-display text-3xl font-extrabold text-[#00CEB8]">
                  <AnimatedNumber value={s.val} decimals={s.dec} />
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      ),
    },
  ];

  // REEL 2: DIVISIONS (only when league has >= 2 divisions)
  if (league.capabilities.hasDivisions && league.divisions.length >= 2) {
    const sortedDivs = [...league.divisions].sort((a, b) => b.wins - a.wins);
    const bestDiv = sortedDivs[0];
    const worstDiv = sortedDivs[sortedDivs.length - 1];
    const worstWinner = byId(worstDiv.winnerRosterId);
    slides.push({
      id: 'reel-divisions',
      label: 'DIVISIONS',
      durationMs: 17000,
      ambientColor: '#38BDF8',
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-6 pb-8 pt-22">
          <KineticBackground variant="cobalt" />

          <div className="relative z-10">
            <div className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8]">
              DIVISION STANDINGS
            </div>
            <h2 className="mt-2 font-display text-[34px] font-black leading-[1.0] text-white">
              {bestDiv.wins - worstDiv.wins >= 8 ? (
                <>
                  One division was stacked.
                  <br />
                  <span className="font-accent-italic text-[#00CEB8]">The other was a charity bracket.</span>
                </>
              ) : (
                <>
                  Division vs. division.
                  <br />
                  <span className="font-accent-italic text-[#00CEB8]">Here is how the split finished.</span>
                </>
              )}
            </h2>
          </div>

          <div className="relative z-10 flex flex-col gap-3">
            {sortedDivs.slice(0, 3).map((div, idx) => {
              const winTeam = byId(div.winnerRosterId);
              const isTop = idx === 0;
              return (
                <motion.div
                  key={div.id}
                  initial={{ x: isTop ? -20 : 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2 + idx * 0.14 }}
                  className={`sleeper-card rounded-[22px] p-4 ${isTop ? 'border-[#00CEB8]/35' : 'border-[#FF5A79]/35'}`}
                >
                  <div className="flex items-baseline justify-between">
                    <span
                      className={`font-mono-stat text-xs font-bold uppercase tracking-wider ${
                        isTop ? 'text-[#00CEB8]' : 'text-[#FF7597]'
                      }`}
                    >
                      {div.name}
                    </span>
                    <span className="font-display text-4xl font-black text-white">{div.record}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {div.above500Count} of {div.teamCount} teams finished above .500. Division winner:{' '}
                    <span className="font-bold text-white">{winTeam?.teamName}</span> (
                    {winTeam ? formatRecord(winTeam.wins, winTeam.losses, winTeam.ties) : ''}).
                  </p>
                </motion.div>
              );
            })}
          </div>

          {worstWinner && (
            <div className="sleeper-card relative z-10 flex items-center gap-3 rounded-2xl p-3.5">
              <Avatar src={worstWinner.avatar} alt={worstWinner.teamName} size="sm" ringColor="#00CEB8" />
              <div className="text-xs text-slate-200">
                <span className="font-bold text-white">{worstWinner.teamName}</span> won {worstDiv.name} at{' '}
                {formatRecord(worstWinner.wins, worstWinner.losses, worstWinner.ties)} and locked up the #
                {worstWinner.seed} seed.
              </div>
            </div>
          )}
        </div>
      ),
    });
  }

  slides.push(allPlayScene(dataset));

  // REEL 3: CURSED VS BLESSED
  slides.push({
    id: 'reel-luck',
    label: 'CURSED VS. BLESSED',
    durationMs: 19000,
    ambientColor: '#EF476F',
    render: () => (
      <div className="relative flex h-full w-full flex-col justify-between px-5 pb-8 pt-22">
        <KineticBackground variant="verdict-cursed" />

        <div className="relative z-10">
          <div className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF7597]">
            FANTASY KARMA REPORT
          </div>
          <h2 className="mt-1.5 font-display text-[32px] font-black leading-[1.02] text-white">
            Proof that the schedule hates you personally.
          </h2>
        </div>

        <div className="relative z-10 flex flex-col gap-3">
          {[
            {
              tag: 'WORST SCHEDULE LUCK',
              mgr: cursedMgr,
              big: `${cursedMgr.luckDelta.toFixed(2)}W`,
              note: `Scored ${cursedMgr.pfOfficial.toFixed(2)} points (#${cursedMgr.pfRank} PF) and went ${formatRecord(cursedMgr.allPlayWins, cursedMgr.allPlayLosses, cursedMgr.allPlayTies)} all-play, yet finished ${formatRecord(cursedMgr.wins, cursedMgr.losses, cursedMgr.ties)}.`,
            },
            {
              tag: 'MOST POINTS AGAINST',
              mgr: punchingBagMgr,
              big: `${punchingBagMgr.paOfficial.toFixed(1)} PA`,
              note: `Opponents averaged ${(punchingBagMgr.paOfficial / league.numWeeks).toFixed(2)} points per week against ${punchingBagMgr.teamName}.`,
            },
            {
              tag: 'LUCKIEST SCHEDULE',
              mgr: luckiestMgr,
              big: `+${luckiestMgr.luckDelta.toFixed(2)}W`,
              note: `Ranked #${luckiestMgr.pfRank} in scoring (${luckiestMgr.pfOfficial.toFixed(2)} PF) and walked away ${formatRecord(luckiestMgr.wins, luckiestMgr.losses, luckiestMgr.ties)} (#${luckiestMgr.seed} seed).`,
            },
          ].map((row, idx) => (
            <motion.div
              key={row.tag}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 + idx * 0.14 }}
              className="sleeper-card rounded-2xl p-3.5"
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono-stat text-[9px] font-bold uppercase tracking-wider text-[#FF7597]">
                  {row.tag}
                </span>
                <span className="rounded-full bg-[#00CEB8] px-2 py-0.5 font-mono-stat text-[10px] font-extrabold text-[#0B1120]">
                  {row.big}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Avatar src={row.mgr.avatar} alt={row.mgr.teamName} size="sm" />
                <div className="min-w-0">
                  <div className="truncate font-display text-base font-extrabold text-white">
                    {row.mgr.teamName}{' '}
                    <span className="font-sans text-xs font-normal text-slate-400">(@{row.mgr.displayName})</span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-200">{row.note}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    ),
  });

  // REEL 4: PLOT TWISTS
  slides.push({
    id: 'reel-arcs',
    label: 'PLOT TWISTS',
    durationMs: 19000,
    ambientColor: '#6366F1',
    render: () => (
      <div className="relative flex h-full w-full flex-col justify-between px-5 pb-8 pt-22">
        <KineticBackground variant="frontoffice" />

        <div className="relative z-10">
          <div className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.2em] text-[#00CEB8]">
            PLOT TWISTS OF {league.season}
          </div>
          <h2 className="mt-1.5 font-display text-[34px] font-black leading-[1.0] text-white">
            Nobody stayed where they started.
          </h2>
        </div>

        <div className="relative z-10 flex flex-col gap-3">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="sleeper-card rounded-2xl border-[#38BDF8]/35 p-3.5"
          >
            <div className="flex items-center gap-2 font-mono-stat text-[10px] font-bold uppercase text-[#38BDF8]">
              <TrendingDown className="h-3.5 w-3.5" />
              LONGEST FREEFALL
            </div>
            <div className="mt-2 flex items-center gap-3">
              <Avatar src={skidMgr.avatar} alt={skidMgr.teamName} size="sm" ringColor="#38BDF8" />
              <div className="text-xs text-slate-200">
                <span className="font-bold text-white">{skidMgr.teamName}</span> dropped{' '}
                <span className="font-mono-stat font-bold text-[#FF7597]">{skidMgr.longestLossStreak} straight</span>{' '}
                games on the way to {formatRecord(skidMgr.wins, skidMgr.losses, skidMgr.ties)}.
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.34 }}
            className="sleeper-card rounded-2xl border-[#00CEB8]/35 p-3.5"
          >
            <div className="flex items-center gap-2 font-mono-stat text-[10px] font-bold uppercase text-[#00CEB8]">
              <TrendingUp className="h-3.5 w-3.5" />
              HOTTEST HEATER
            </div>
            <div className="mt-2 flex items-center gap-3">
              <Avatar src={hotStreakMgr.avatar} alt={hotStreakMgr.teamName} size="sm" ringColor="#00CEB8" />
              <div className="text-xs text-slate-200">
                <span className="font-bold text-white">{hotStreakMgr.teamName}</span> rattled off{' '}
                <span className="font-mono-stat font-bold text-[#00CEB8]">
                  {hotStreakMgr.longestWinStreak} straight wins
                </span>{' '}
                and finished #{hotStreakMgr.seed} at{' '}
                {formatRecord(hotStreakMgr.wins, hotStreakMgr.losses, hotStreakMgr.ties)}.
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.48 }}
            className="sleeper-card rounded-2xl border-pink-400/35 p-3.5"
          >
            <div className="flex items-center gap-2 font-mono-stat text-[10px] font-bold uppercase text-pink-300">
              <Zap className="h-3.5 w-3.5" />
              {glowUpMgr && glowUpMgr.wins > glowUpMgr.prevSeason!.wins ? 'BIGGEST YEAR-OVER-YEAR JUMP' : 'HIGHEST SINGLE WEEK'}
            </div>
            <div className="mt-2 flex items-center gap-3">
              {glowUpMgr && glowUpMgr.wins > glowUpMgr.prevSeason!.wins ? (
                <>
                  <Avatar src={glowUpMgr.avatar} alt={glowUpMgr.teamName} size="sm" ringColor="#F472B6" />
                  <div className="text-xs text-slate-200">
                    <span className="font-bold text-white">{glowUpMgr.teamName}</span> jumped from{' '}
                    <span className="font-mono-stat font-bold text-white">
                      {formatRecord(glowUpMgr.prevSeason!.wins, glowUpMgr.prevSeason!.losses, glowUpMgr.prevSeason!.ties)}
                    </span>{' '}
                    in {glowUpMgr.prevSeason!.season} to{' '}
                    <span className="font-mono-stat font-bold text-pink-300">
                      {formatRecord(glowUpMgr.wins, glowUpMgr.losses, glowUpMgr.ties)}
                    </span>
                    .
                  </div>
                </>
              ) : (
                <>
                  <Avatar src={highWkMgr.avatar} alt={highWkMgr.teamName} size="sm" ringColor="#F472B6" />
                  <div className="text-xs text-slate-200">
                    <span className="font-bold text-white">{highWkMgr.teamName}</span> erupted for{' '}
                    <span className="font-mono-stat font-bold text-pink-300">{highWkMgr.bestWeek.pts.toFixed(2)}</span>{' '}
                    {highWkMgr.bestWeek.isBye ? 'on a bye' : `against ${highWkMgr.bestWeek.oppName}`} in Week{' '}
                    {highWkMgr.bestWeek.week}.
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    ),
  });

  // REEL 5: PLAYOFF BRACKET (when bracket round 1 or playoff field exists)
  if (league.playoffTeams >= 2 && (round1.length > 0 || managers.filter((m) => m.inPlayoffs).length >= 2)) {
    slides.push({
      id: 'playoffs',
      label: 'PLAYOFFS',
      durationMs: 17000,
      ambientColor: '#3be3c9',
      render: () => (
        <div className="relative flex h-full flex-col justify-between px-5">
          <KineticBackground variant="waves" />
          <motion.div
            className="relative"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="story-kicker text-teal-300">
              {league.playoffPhase === 'complete' ? 'Round 1 bracket' : 'The playoff bracket'} • Week {league.playoffWeekStart}
            </div>
            <h2 className="headline">
              {league.playoffPhase === 'upcoming'
                ? `${league.playoffTeams} teams left.`
                : `${league.playoffTeams} teams made the cut.`}
              {byeSeeds.length > 0 && (
                <>
                  <br />
                  {league.playoffPhase === 'upcoming'
                    ? `${byeSeeds.length} get a week off.`
                    : `${byeSeeds.length} earned a first-round bye.`}
                </>
              )}
            </h2>
          </motion.div>
          <div className="relative grid gap-3">
            {round1.length > 0
              ? round1.slice(0, 4).map((g, idx) => {
                  const a = g.t1 != null ? byId(g.t1) : undefined;
                  const b = g.t2 != null ? byId(g.t2) : undefined;
                  if (!a || !b) return null;
                  return (
                    <motion.div
                      key={g.matchId}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.2 + idx * 0.12, ease: [0.22, 1, 0.36, 1] }}
                      className="sleeper-card rounded-3xl p-3.5"
                    >
                      {[a, b].map((m) => (
                        <div key={m.slug} className="flex items-center gap-3 py-1.5">
                          <span className="font-mono-stat text-xs text-slate-400">#{m.seed}</span>
                          <Avatar src={m.avatar} alt={m.teamName} size="sm" />
                          <span className="flex-1 truncate font-display font-bold leading-tight">{m.teamName}</span>
                          <b className="font-mono-stat text-sm">
                            {formatRecord(m.wins, m.losses, m.ties)}
                          </b>
                        </div>
                      ))}
                    </motion.div>
                  );
                })
              : managers.slice(0, Math.min(6, league.playoffTeams)).map((m) => (
                  <div key={m.slug} className="sleeper-card flex items-center gap-3 rounded-2xl px-4 py-2.5">
                    <span className="font-mono-stat text-xs text-slate-400">#{m.seed}</span>
                    <Avatar src={m.avatar} alt={m.teamName} size="xs" />
                    <span className="flex-1 truncate font-display text-sm font-bold">{m.teamName}</span>
                    <b className="font-mono-stat text-xs">
                      {formatRecord(m.wins, m.losses, m.ties)}
                    </b>
                  </div>
                ))}
          </div>
          <motion.p
            className="story-quote relative"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.54, ease: [0.22, 1, 0.36, 1] }}
          >
            {byeSeeds.length > 0
              ? `${byeSeeds.map((b) => `#${b.seed} ${b.teamName}`).join(' and ')} earned first-round byes.`
              : `Top seed ${managers[0].teamName} ${league.playoffPhase === 'upcoming' ? 'enters' : 'entered'} at ${formatRecord(managers[0].wins, managers[0].losses, managers[0].ties)} with ${managers[0].pfOfficial.toFixed(2)} points.`}
          </motion.p>
        </div>
      ),
    });
  }

  slides.push(...leagueMedianSlides(dataset, onOpenMedianRankings));

  slides.push({
    id: 'honors-intro',
    label: 'LEAGUE HONORS',
    durationMs: 8500,
    ambientColor: '#FFCF69',
    render: () => <HonorsIntro managers={managers} awardCount={awardSlides.length} numWeeks={league.numWeeks} />,
  });

  slides.push(...awardSlides);

  // FINAL LAUNCHER SLIDE
  slides.push({
    id: 'reel-pick-personal',
    label: 'YOUR TURN',
    durationMs: null,
    ambientColor: '#00CEB8',
    render: () => (
      <div className="pb-safe relative flex h-full w-full flex-col px-5 pt-22">
        <KineticBackground variant="poster" accent="#00CEB8" />

        <div className="relative z-10 mb-3">
          <div className="font-mono-stat text-[10px] font-bold uppercase tracking-[0.2em] text-[#00CEB8]">
            NOW IT GETS PERSONAL
          </div>
          <h2 className="mt-1 font-display text-3xl font-extrabold leading-tight text-white">
            Tap your team for the full story.
          </h2>
        </div>

        <div
          data-no-story-tap="true"
          className="no-scrollbar relative z-10 grid flex-1 grid-cols-2 gap-2 overflow-y-auto pb-4"
        >
          {managers.map((m) => (
            <button
              key={m.rosterId}
              type="button"
              onClick={() => onSelectManager(m)}
              className="team-entry sleeper-card flex items-center gap-2.5 rounded-2xl p-2.5 text-left transition hover:border-[#00CEB8]/50 active:scale-[0.97]"
            >
              <Avatar src={m.avatar} alt={m.teamName} size="sm" ringColor={m.copy.accent} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-xs font-extrabold text-white">{m.teamName}</div>
                <div className="truncate font-mono-stat text-[10px] text-slate-400">
                  {formatRecord(m.wins, m.losses, m.ties)} • @{m.displayName}
                </div>
              </div>
            </button>
          ))}
        </div>

        <div data-no-story-tap="true" className="relative z-10 pt-2">
          <button
            type="button"
            onClick={onOpenAwards}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#00CEB8] py-3 font-display text-sm font-extrabold text-[#0B1120]"
          >
            <Trophy className="h-4 w-4" />
            Browse league awards and standings
          </button>
        </div>
      </div>
    ),
  });

  return slides;
}
