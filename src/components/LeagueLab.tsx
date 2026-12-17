import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { Avatar } from './Avatar';
import { KineticBackground } from './KineticBackground';
import { LeagueMedianTable } from './LeagueMedian';
import type { LeagueDataset, ManagerData as Team } from '../types';
import type { StorySlideConfig } from './StoryEngine';
import { formatRecord } from '../utils/leagueMedian';

const mint = '#2ce6c3';
const pink = '#ff7894';

const strength = (t: Team) => t.allPlayWins + t.allPlayTies / 2;
const allPlayRecord = (t: Team) => formatRecord(t.allPlayWins, t.allPlayLosses, t.allPlayTies);

function Side({ m, label, value, color }: { m: Team; label: string; value: string; color: string }) {
  return (
    <div className="sleeper-card flex items-center gap-3.5 rounded-[22px] p-4">
      <Avatar src={m.avatar} alt={m.teamName} size="md" ringColor={color} />
      <div className="min-w-0 flex-1">
        <div className="story-kicker" style={{ color }}>
          {label}
        </div>
        <div className="mt-1 font-display text-lg font-extrabold leading-tight">{m.teamName}</div>
        <div className="fine mt-1">@{m.displayName}</div>
      </div>
      <span style={{ color }} className="font-display text-2xl font-extrabold tracking-tight">
        {value}
      </span>
    </div>
  );
}

function AllPlayView({ dataset, best, last }: { dataset: LeagueDataset; best: Team; last: Team }) {
  const reduced = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;
  const { numTeams, numWeeks } = dataset.league;
  const opponents = numTeams - 1;
  const totalGames = opponents * numWeeks;
  const bestRec = allPlayRecord(best);
  const lastRec = allPlayRecord(last);

  return (
    <div className="relative flex h-full flex-col justify-between gap-4 px-5 pb-7 pt-22">
      <KineticBackground variant="waves" />
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, ease }}
        className="relative"
      >
        <div className="story-kicker text-[#2ce6c3]">
          All {numTeams} teams • All {numWeeks} weeks
        </div>
        <h2 className="headline">
          What if everyone
          <br />
          played <span style={{ color: mint }}>everyone?</span>
        </h2>
        <p className="mt-3 text-sm text-slate-200">
          One game against each of the other {opponents} lineups every week. That&apos;s {totalGames} chances to win.
        </p>
      </motion.div>
      <div className="relative grid gap-4">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.2, ease }}
        >
          <Side m={best} label="#1 • Most wins" value={bestRec} color={mint} />
        </motion.div>
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.34, ease }}
        >
          <Side m={last} label={`#${numTeams} • Fewest wins`} value={lastRec} color={pink} />
        </motion.div>
      </div>
      <motion.p
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.5, ease }}
        className="story-quote relative"
      >
        {best.teamName} stacked {best.allPlayWins} all-play wins across {numWeeks} weeks. {last.teamName} finished at{' '}
        {lastRec}, peaking at {last.bestWeek.pts.toFixed(1)} in Week {last.bestWeek.week}.
      </motion.p>
    </div>
  );
}

export function allPlayScene(dataset: LeagueDataset): StorySlideConfig {
  const sorted = [...dataset.managers].sort((a, b) => strength(b) - strength(a));
  const best = sorted[0];
  const last = sorted[sorted.length - 1];
  return {
    id: 'all-play',
    label: 'Best & worst',
    durationMs: 16000,
    ambientColor: mint,
    shareCard: {
      kind: 'stat',
      filename: 'sleeper-wrapped-all-play.png',
      accent: mint,
      kicker: 'ALL-PLAY STANDINGS',
      title: best.teamName,
      subtitle: `#1 All-Play across ${dataset.league.numWeeks} weeks`,
      heroValue: allPlayRecord(best),
      heroLabel: `OUT OF ${best.allPlayTotal} GAMES`,
      avatar: best.avatar,
      fallbackAvatar: best.fallbackAvatar,
      rows: [
        { label: `#1 ${best.teamName}`, sub: `@${best.displayName}`, value: allPlayRecord(best) },
        { label: `#${dataset.league.numTeams} ${last.teamName}`, sub: `@${last.displayName}`, value: allPlayRecord(last) },
      ],
      leagueName: dataset.league.name,
      seasonLabel: `FANTASY WRAPPED ${dataset.league.season} • ${dataset.league.weeksCovered}`,
    },
    render: () => <AllPlayView dataset={dataset} best={best} last={last} />,
  };
}

export function Power({
  dataset,
  onPick,
  initialMode = 'All-play',
  onModeChange,
}: {
  dataset: LeagueDataset;
  onPick: (t: Team) => void;
  initialMode?: 'All-play' | 'Median' | 'Points' | 'Best week' | 'Worst week';
  onModeChange?: (mode: 'All-play' | 'Median' | 'Points' | 'Best week' | 'Worst week') => void;
}) {
  const teams = dataset.managers;
  const topAp = [...teams].sort((a, b) => strength(b) - strength(a))[0];
  const topPf = [...teams].sort((a, b) => b.pfOfficial - a.pfOfficial)[0];
  const removingMedian = dataset.league.capabilities.hasLeagueMedian;

  const metrics = {
    'All-play': {
      score: strength,
      show: allPlayRecord,
      note: `Play every team each week. Ties count for half a win. ${topAp.teamName} led the league at ${allPlayRecord(topAp)}.`,
    },
    Points: {
      score: (m: Team) => m.pfOfficial,
      show: (m: Team) => m.pfOfficial.toFixed(2),
      note: `Total regular-season starter points. ${topPf.teamName} topped all ${teams.length} teams with ${topPf.pfOfficial.toFixed(2)}.`,
    },
    'Best week': {
      score: (m: Team) => m.bestWeek.pts,
      show: (m: Team) => `W${m.bestWeek.week} · ${m.bestWeek.pts.toFixed(2)}`,
      note: "Each manager's highest single-week lineup score.",
    },
    'Worst week': {
      score: (m: Team) => m.worstWeek.pts,
      show: (m: Team) => `W${m.worstWeek.week} · ${m.worstWeek.pts.toFixed(2)}`,
      note: 'Lowest single-week scores first. Every roster had a week it wants back.',
    },
  };

  type Mode = keyof typeof metrics | 'Median';
  const [mode, setMode] = useState<Mode>(initialMode);
  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const selectMode = (next: Mode) => {
    setMode(next);
    onModeChange?.(next);
  };

  const allTabs: Mode[] = ['All-play', 'Median', 'Points', 'Best week', 'Worst week'];
  const isMedian = mode === 'Median';
  const metric = isMedian ? metrics['All-play'] : metrics[mode];
  const sorted = isMedian
    ? []
    : [...teams].sort((a, b) => (mode === 'Worst week' ? 1 : -1) * (metric.score(a) - metric.score(b)));
  const max = isMedian ? 1 : Math.max(1, ...teams.map(metric.score));

  return (
    <div>
      <div className="story-kicker text-sky-300">{dataset.league.name}</div>
      <h2 className="headline">Best &amp; worst</h2>
      <div className="my-4 flex flex-wrap gap-1">
        {allTabs.map((key) => (
          <button
            key={key}
            aria-pressed={mode === key}
            onClick={() => selectMode(key)}
            className="min-w-[62px] flex-1 rounded-xl bg-[#20314e] px-2 py-2.5 text-[11px] font-bold aria-pressed:bg-sky-300 aria-pressed:text-[#101829]"
          >
            {key === 'Median' && removingMedian ? 'H2H Only' : key}
          </button>
        ))}
      </div>
      {isMedian ? (
        <>
          <p className="mb-4 text-sm leading-relaxed text-slate-300">
            {removingMedian
              ? 'Your league plays with League Median active. Here is what standings look like with pure head-to-head games only.'
              : `Extra weekly game against the league median (top ${Math.floor(teams.length / 2)} scores win, bottom ${Math.floor(teams.length / 2)} lose).`}
          </p>
          <LeagueMedianTable dataset={dataset} onSelectManager={onPick} />
        </>
      ) : (
        <>
          <p className="mb-4 text-sm leading-relaxed text-slate-300">{metric.note}</p>
          {sorted.map((m, i) => (
            <button
              key={m.slug}
              onClick={() => onPick(m)}
              className="flex w-full items-center gap-3 border-b border-white/10 py-3 text-left"
            >
              <span className="w-5 font-mono-stat text-xs text-slate-400">
                {sorted.findIndex((t) => metric.score(t) === metric.score(m)) + 1}
              </span>
              <Avatar src={m.avatar} size="sm" alt={m.teamName} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-display text-sm font-bold">{m.teamName}</span>
                  <strong className="shrink-0 font-mono-stat text-xs">{metric.show(m)}</strong>
                </div>
                <div className="mt-2 h-1 rounded-full bg-white/10">
                  <motion.div
                    className="h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(2, (metric.score(m) / max) * 100)}%` }}
                    transition={{ delay: i * 0.025 }}
                    style={{ background: mode === 'Worst week' ? '#ff7894' : '#2ce6c3' }}
                  />
                </div>
              </div>
              <ChevronRight size={15} className="text-slate-500" />
            </button>
          ))}
        </>
      )}
    </div>
  );
}

export function LeagueSpread({
  teams,
  team,
  onOpenRankings,
}: {
  teams: Team[];
  team: Team;
  onOpenRankings: () => void;
}) {
  const sorted = [...teams].sort((a, b) => strength(b) - strength(a));
  const rank = (t: Team) => 1 + sorted.findIndex((other) => strength(other) === strength(t));
  const tied = (t: Team) => teams.some((other) => t !== other && strength(other) === strength(t));
  const opponents = teams.length - 1;
  const groups = [
    { label: 'Top three', teams: sorted.slice(0, 3), tone: 'bg-teal-50 text-teal-800' },
    { label: 'Bottom three', teams: sorted.slice(-3), tone: 'bg-rose-50 text-rose-800' },
  ];
  if (!groups.some((group) => group.teams.includes(team))) {
    groups.splice(1, 0, { label: '', teams: [team], tone: '' });
  }
  const sample = team.weeks.reduce(
    (best, week, i) => {
      const beaten = teams.filter((m) => (m.weeks[i]?.pts ?? 0) < week.pts).length;
      return beaten > best.beaten ? { week: week.week, beaten } : best;
    },
    { week: 1, beaten: -1 }
  );

  // Pick the most dramatic gap between actual record and all-play rank as the bottom note
  const biggestDivergence = [...teams].sort((a, b) => Math.abs(b.luckDelta) - Math.abs(a.luckDelta))[0];

  return (
    <>
      <div className="relative">
        <p className="font-display text-lg font-semibold leading-tight">
          If you played all {opponents} teams every week...
        </p>
        <h2 className="font-display text-[36px] font-black leading-tight tracking-tight">
          You&apos;d {tied(team) ? 'tie for' : 'rank'} <span className="text-[#007565]">#{rank(team)}</span> of{' '}
          {teams.length}.
        </h2>
        <p className="mt-2 text-sm leading-snug">
          Your scores beat <strong>{team.allPlayWins} of {team.allPlayTotal}</strong> opposing scores. Beating{' '}
          {sample.beaten} teams in Week {sample.week} counts as{' '}
          <strong>
            {sample.beaten}–{opponents - sample.beaten}
          </strong>
          .
        </p>
      </div>

      <div className="relative overflow-hidden rounded-[20px] border border-slate-200 bg-white/95 shadow-sm">
        <div className="spread-row bg-[#13233d] text-[11px] font-bold text-white">
          <span>All-play rank</span>
          <span>Actual</span>
          <span>All-play</span>
        </div>
        {groups.map((group) => (
          <div key={group.label || 'personal'}>
            {group.label && (
              <div className={`px-3 py-1.5 font-mono-stat text-[10px] font-bold uppercase tracking-widest ${group.tone}`}>
                {group.label}
              </div>
            )}
            {group.teams.map((m, i) => (
              <motion.div
                key={m.slug}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.08 + i * 0.07 }}
                className={`spread-row border-t border-slate-100 ${m === team ? 'bg-[#c1f6ef]' : ''}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="w-4 text-xs font-bold text-slate-500">
                    {tied(m) ? 'T' : ''}
                    {rank(m)}
                  </span>
                  <Avatar src={m.avatar} alt={m.teamName} size="xs" />
                  <span className="truncate font-display text-[13px] font-bold leading-tight">
                    {m === team ? 'You' : m.teamName}
                  </span>
                </div>
                <span className="font-mono-stat text-slate-600">
                  {formatRecord(m.wins, m.losses, m.ties)}
                </span>
                <strong className="font-mono-stat">{allPlayRecord(m)}</strong>
              </motion.div>
            ))}
          </div>
        ))}
      </div>

      <div className="relative">
        <p className="text-sm font-medium leading-snug">
          {biggestDivergence.teamName} finished{' '}
          <strong>
            {formatRecord(biggestDivergence.wins, biggestDivergence.losses, biggestDivergence.ties)}
          </strong>{' '}
          while going <strong>{allPlayRecord(biggestDivergence)}</strong> against the full league (#
          {rank(biggestDivergence)} all-play).
        </p>
        <button
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#13233d] py-3 text-sm font-bold text-white"
          onClick={onOpenRankings}
        >
          See all {teams.length} teams <ChevronRight size={16} />
        </button>
      </div>
    </>
  );
}
