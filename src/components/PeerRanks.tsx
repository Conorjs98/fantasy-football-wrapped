import { useRef, useState } from 'react';
import { ChartNoAxesColumn, Share, X } from 'lucide-react';
import { StoryShare } from './StoryShare';
import { Avatar } from './Avatar';
import type { LeagueDataset, ManagerData as Team } from '../types';

const ALL_MEASURES = {
  luckDelta: 'Schedule luck',
  failedWaivers: 'Failed claims',
  moves: 'Moves',
  trades: 'Trades',
  faabUsed: 'FAAB spent',
  coachingEff: 'Lineup efficiency',
  benchLeft: 'Bench points',
  pfOfficial: 'Points scored',
  paOfficial: 'Points faced',
} as const;

type Metric = keyof typeof ALL_MEASURES;

const rank = (teams: Team[], team: Team, metric: Metric) => {
  const tied = teams.some((m) => m !== team && m[metric] === team[metric]);
  return (tied ? 'T' : '#') + (1 + teams.filter((m) => m[metric] > team[metric]).length);
};

const format = (key: Metric, n: number) => {
  if (key === 'luckDelta') return `${n > 0 ? '+' : ''}${n.toFixed(2)} W`;
  if (key === 'faabUsed') return `$${n}`;
  if (key === 'coachingEff') return `${n.toFixed(1)}%`;
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
};

function medianVal(sortedNums: number[]): number {
  if (!sortedNums.length) return 0;
  const mid = Math.floor(sortedNums.length / 2);
  const raw = sortedNums.length % 2 === 1 ? sortedNums[mid] : (sortedNums[mid - 1] + sortedNums[mid]) / 2;
  return Math.round(raw * 100) / 100;
}

export function Compare({
  team,
  dataset,
  initial,
}: {
  team: Team;
  dataset: LeagueDataset;
  initial: Metric;
}) {
  const teams = dataset.managers;
  const { capabilities, name: leagueName, season, weeksCovered } = dataset.league;
  const dialog = useRef<HTMLDialogElement>(null);
  const [sharing, setSharing] = useState(false);

  const availableKeys = (Object.keys(ALL_MEASURES) as Metric[]).filter((k) => {
    if (k === 'faabUsed' && !capabilities.hasFaab) return false;
    if ((k === 'coachingEff' || k === 'benchLeft') && capabilities.isBestBall) return false;
    return true;
  });

  const [metric, setMetric] = useState<Metric>(availableKeys.includes(initial) ? initial : 'luckDelta');
  const sorted = [...teams].sort((a, b) => b[metric] - a[metric]);
  const top = sorted[0]?.[metric] ?? 1;
  const low = sorted[sorted.length - 1]?.[metric] ?? 0;
  const median = medianVal(sorted.map((m) => m[metric]));

  const shareSpec = {
    kind: 'stat' as const,
    filename: `sleeper-wrapped-${team.slug}-compare-${metric}.png`,
    accent: team.copy.accent,
    kicker: ALL_MEASURES[metric],
    title: team.teamName,
    subtitle: `${rank(teams, team, metric)} of ${teams.length} • League median ${format(metric, median)}`,
    heroValue: format(metric, team[metric]),
    heroLabel: ALL_MEASURES[metric],
    avatar: team.avatar,
    fallbackAvatar: team.fallbackAvatar,
    rows: sorted.slice(0, 4).map((m, i) => ({
      label: `#${i + 1} ${m.teamName}`,
      sub: `@${m.displayName}`,
      value: format(metric, m[metric]),
    })),
    leagueName,
    seasonLabel: `FANTASY WRAPPED ${season} • ${weeksCovered}`,
  };

  return (
    <>
      {sharing && <StoryShare spec={shareSpec} onClose={() => setSharing(false)} />}
      <button
        type="button"
        data-pause=""
        onClick={() => dialog.current?.showModal()}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 font-display text-sm font-bold hover:bg-white/15"
      >
        <ChartNoAxesColumn size={17} className="text-[#55f4dd]" />
        Compare all {teams.length} teams
      </button>
      <dialog
        ref={dialog}
        data-no-story-tap="true"
        data-pause=""
        aria-label="League comparisons"
        className="league-comparison m-auto rounded-3xl border border-white/15 bg-[#111d34] text-white backdrop:bg-[#060f1fd9]"
      >
        <div className="sticky top-0 z-10 bg-[#111d34] px-4 pb-3 pt-4">
          <div className="flex items-center justify-between">
            <span className="font-display text-xl font-bold">You vs. the league</span>
            <button
              aria-label="Share comparison as image"
              onClick={() => setSharing(true)}
              className="ml-auto mr-2 rounded-full bg-white/10 p-2"
            >
              <Share size={18} />
            </button>
            <button
              aria-label="Close comparisons"
              onClick={() => dialog.current?.close()}
              className="rounded-full bg-white/10 p-2"
            >
              <X size={18} />
            </button>
          </div>
          <select
            aria-label="Rank teams by"
            value={metric}
            onChange={(e) => {
              setMetric(e.target.value as Metric);
              dialog.current?.scrollTo(0, 0);
            }}
            className="my-3 block w-full rounded-xl bg-[#203552] px-3 py-2 text-base font-bold"
          >
            {availableKeys.map((key) => (
              <option value={key} key={key}>
                {ALL_MEASURES[key]}
              </option>
            ))}
          </select>
          <div className="text-xs leading-snug text-slate-300">
            {metric === 'luckDelta'
              ? 'Actual wins minus expected wins. Higher means a kinder schedule.'
              : metric === 'benchLeft'
                ? 'Points a perfect lineup would have added. Lower is better.'
                : metric === 'coachingEff'
                  ? "Share of each roster's best possible score that actually started."
                  : metric === 'paOfficial'
                    ? 'Total opponent points. More means tougher matchups.'
                    : 'Most first. T marks a tie.'}
          </div>
          <div className="mt-2 flex justify-between font-display text-sm font-semibold">
            <span className="text-[#48ead1]">You {format(metric, team[metric])}</span>
            <span>Median {format(metric, median)}</span>
          </div>
        </div>
        <div className="px-3 pb-3">
          {sorted.map((m) => {
            const denom = Math.max(0.01, top, -low);
            const width =
              metric === 'luckDelta'
                ? (Math.abs(m[metric]) / denom) * 50
                : (m[metric] / Math.max(1, top)) * 100;
            const left = metric === 'luckDelta' ? 50 - (m[metric] < 0 ? width : 0) : 0;
            return (
              <div
                key={m.slug}
                className={`peer flex items-center gap-2 rounded-xl px-2 ${m === team ? 'bg-[#11534f]' : ''}`}
              >
                <span className="w-6 font-mono-stat text-xs text-slate-300">{rank(teams, m, metric)}</span>
                <Avatar src={m.avatar} alt={m.teamName} size="xs" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-display text-sm font-bold">
                      {m === team ? 'You · ' : ''}
                      {m.teamName}
                    </span>
                    <strong className="shrink-0 font-mono-stat text-xs">{format(metric, m[metric])}</strong>
                  </div>
                  <div className="relative mt-1 h-1 rounded-full bg-white/10">
                    {metric === 'luckDelta' && <i className="absolute -top-0.5 left-1/2 h-2 w-px bg-white" />}
                    <div
                      className="absolute h-full rounded-full transition-all"
                      style={{
                        left: `${left}%`,
                        width: `${Math.min(100, Math.max(0, width))}%`,
                        background: m[metric] < 0 ? '#ff839a' : '#42e7d1',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </dialog>
    </>
  );
}

export function LuckContext({ team, dataset }: { team: Team; dataset: LeagueDataset }) {
  const teams = dataset.managers;
  const sorted = [...teams].sort((a, b) => b.luckDelta - a.luckDelta);
  const peer = teams.find((m) => m !== team && m.luckDelta === team.luckDelta);
  const kind = sorted[0];
  const cruel = sorted[sorted.length - 1];
  return (
    <div className="text-left">
      <div className="mt-3 text-sm leading-snug">
        <strong className="text-sky-200">
          {peer ? 'Tied at ' : ''}#{1 + teams.filter((m) => m.luckDelta > team.luckDelta).length} of {teams.length} for
          luck.
        </strong>{' '}
        {peer ? `You and ${peer.teamName} drew the same luck. ` : ''}
        {kind.teamName} led at {format('luckDelta', kind.luckDelta)}. {cruel.teamName} had the toughest schedule at{' '}
        {format('luckDelta', cruel.luckDelta)}.
      </div>
      <Compare team={team} dataset={dataset} initial="luckDelta" />
    </div>
  );
}
