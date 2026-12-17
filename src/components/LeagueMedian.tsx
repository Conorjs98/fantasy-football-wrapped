import { motion, useReducedMotion } from 'framer-motion';
import { ChevronRight, Scale } from 'lucide-react';
import type { LeagueDataset, ManagerData } from '../types';
import type { StorySlideConfig } from './StoryEngine';
import { Avatar } from './Avatar';
import { KineticBackground } from './KineticBackground';
import { computeLeagueMedian, formatRecord, type MedianStanding } from '../utils/leagueMedian';

const mint = '#2ce6c3';
const pink = '#ff7894';

function DeltaBadge({ row }: { row: MedianStanding }) {
  if (row.playoffChange === 'in') {
    return (
      <span className="shrink-0 rounded bg-[#00CEB8] px-1.5 py-0.5 font-mono-stat text-[9px] font-extrabold text-[#0B1120]">
        NEW IN
      </span>
    );
  }
  if (row.playoffChange === 'out') {
    return (
      <span className="shrink-0 rounded bg-[#FF5A79] px-1.5 py-0.5 font-mono-stat text-[9px] font-extrabold text-[#0B1120]">
        OUT
      </span>
    );
  }
  if (row.hasBye) {
    return (
      <span className="shrink-0 rounded bg-[#00CEB8]/20 px-1.5 py-0.5 font-mono-stat text-[9px] font-extrabold text-[#2ce6c3]">
        BYE
      </span>
    );
  }
  if (row.seedDelta !== 0) {
    return (
      <span
        className={`shrink-0 font-mono-stat text-[10px] font-bold ${
          row.seedDelta > 0 ? 'text-[#2ce6c3]' : 'text-[#ff7894]'
        }`}
      >
        {row.seedDelta > 0 ? `↑${row.seedDelta}` : `↓${Math.abs(row.seedDelta)}`}
      </span>
    );
  }
  return null;
}

function MedianSlideShell({
  variant,
  accent,
  kicker,
  headline,
  subline,
  listTitle,
  listTitleColor,
  colHeader = 'Record · Med',
  rows,
  quote,
  ctaLabel,
  ctaClassName,
  onOpenMedianRankings,
}: {
  variant: 'emerald' | 'verdict-cursed';
  accent: string;
  kicker: string;
  headline: string;
  subline?: string;
  listTitle: string;
  listTitleColor: string;
  colHeader?: string;
  rows: MedianStanding[];
  quote: string;
  ctaLabel: string;
  ctaClassName: string;
  onOpenMedianRankings: () => void;
}) {
  const reduced = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div className="relative flex h-full flex-col justify-between gap-2.5 px-5">
      <KineticBackground variant={variant} accent={accent} />
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, ease }}
        className="relative"
      >
        <div className="story-kicker flex items-center gap-1.5" style={{ color: listTitleColor }}>
          <Scale size={14} />
          {kicker}
        </div>
        <h2 className="headline">{headline}</h2>
        {subline && <p className="mt-1.5 text-xs leading-snug text-slate-300">{subline}</p>}
      </motion.div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.16, ease }}
        className="sleeper-card relative overflow-hidden rounded-[22px] px-3.5 py-2"
      >
        <div
          className="flex items-center justify-between pb-1.5 font-mono-stat text-[10px] font-bold uppercase tracking-wider"
          style={{ color: listTitleColor }}
        >
          <span>{listTitle}</span>
          <span>{colHeader}</span>
        </div>
        {rows.slice(0, 8).map((row, idx) => {
          const highlightClass =
            row.playoffChange === 'in'
              ? '-mx-3.5 bg-[#00CEB8]/14 px-3.5'
              : row.playoffChange === 'out'
                ? '-mx-3.5 bg-[#FF5A79]/14 px-3.5'
                : '';
          const ringColor = row.playoffChange === 'in' ? mint : row.playoffChange === 'out' ? pink : undefined;

          return (
            <motion.div
              key={row.manager.slug}
              initial={reduced ? false : { opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.38, delay: 0.22 + idx * 0.05, ease }}
              className={`median-row flex items-center gap-2 border-t border-white/10 py-1.5 ${highlightClass}`}
            >
              <span className="w-6 font-mono-stat text-xs font-bold text-slate-400">#{row.medianSeed}</span>
              <Avatar src={row.manager.avatar} alt={row.manager.teamName} size="xs" ringColor={ringColor} />
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <span className="truncate font-display text-[13px] font-bold leading-tight text-white">
                  {row.manager.teamName}
                </span>
                <DeltaBadge row={row} />
              </div>
              <div className="shrink-0 text-right font-mono-stat leading-tight">
                <div className="text-[13px] font-extrabold text-white">
                  {formatRecord(row.combinedWins, row.combinedLosses, row.combinedTies)}
                </div>
                <div className="text-[9.5px] text-slate-400">
                  {formatRecord(row.medianWins, row.medianLosses, row.medianTies)} med
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.52, ease }}
        className="relative"
      >
        <p className="text-[13.5px] font-semibold leading-snug text-slate-100">{quote}</p>
        <button
          type="button"
          data-no-story-tap="true"
          onClick={onOpenMedianRankings}
          className={ctaClassName}
        >
          {ctaLabel}
          <ChevronRight size={15} />
        </button>
      </motion.div>
    </div>
  );
}

export function leagueMedianSlides(dataset: LeagueDataset, onOpenMedianRankings: () => void): StorySlideConfig[] {
  const report = computeLeagueMedian(dataset);
  const { league } = dataset;
  const {
    standings,
    playoffTeams,
    outsideTeams,
    bottomTeams,
    knockedIn,
    knockedOut,
    samePlayoffField,
    biggestRiser,
    biggestFaller,
    totalGames,
    mode,
  } = report;

  const removing = mode === 'remove-median';
  const noPlayoffs = league.playoffTeams === 0;
  const colHeader = removing ? 'H2H · Med' : 'Record · Med';
  const firstIn = knockedIn[0];
  const firstOut = knockedOut[0];
  const hasSwap = Boolean(firstIn && firstOut);
  const topTeam = standings[0];
  const cellarLast = bottomTeams[bottomTeams.length - 1];
  const half = Math.floor(league.numTeams / 2);

  const playoffHeadline = noPlayoffs
    ? topTeam && topTeam.manager.seed !== 1
      ? `${topTeam.manager.teamName} takes #1.`
      : 'Same #1. Shifted table.'
    : samePlayoffField || !hasSwap
      ? `Same ${league.playoffTeams} teams. Different seeds.`
      : `${firstIn.manager.teamName} gets in. ${firstOut.manager.teamName} gets bounced.`;

  const noPlayoffsQuote =
    biggestRiser.seedDelta > 0 && biggestFaller.seedDelta < 0
      ? `${biggestRiser.manager.teamName} climbs ${biggestRiser.seedDelta} ${biggestRiser.seedDelta === 1 ? 'spot' : 'spots'} to #${biggestRiser.medianSeed} (${formatRecord(biggestRiser.combinedWins, biggestRiser.combinedLosses, biggestRiser.combinedTies)}), while ${biggestFaller.manager.teamName} drops ${Math.abs(biggestFaller.seedDelta)} to #${biggestFaller.medianSeed}.`
      : `Every team holds the same rank under ${removing ? 'head-to-head only' : 'league median'} scoring.`;

  const playoffQuote = noPlayoffs
    ? noPlayoffsQuote
    : samePlayoffField || !hasSwap
      ? removing
        ? `Even if you dropped the weekly league median game, the exact same ${league.playoffTeams} teams still make the bracket.`
        : `Even with an extra weekly game against the median, the same ${league.playoffTeams} managers make the playoffs. Only the seeds shift.`
      : `${firstIn.manager.teamName} jumps from #${firstIn.manager.seed} to #${firstIn.medianSeed} (${formatRecord(firstIn.combinedWins, firstIn.combinedLosses, firstIn.combinedTies)}), while ${firstOut.manager.teamName} falls from #${firstOut.manager.seed} to #${firstOut.medianSeed}.`;

  const bottomQuote = cellarLast
    ? `${biggestFaller.manager.teamName} went ${formatRecord(biggestFaller.manager.h2hWins, biggestFaller.manager.h2hLosses, biggestFaller.manager.h2hTies)} head-to-head and ${formatRecord(biggestFaller.medianWins, biggestFaller.medianLosses, biggestFaller.medianTies)} against the median${biggestFaller.seedDelta < 0 ? `, dropping ${Math.abs(biggestFaller.seedDelta)} spots` : ''}. ${cellarLast.manager.teamName} finishes ${formatRecord(cellarLast.combinedWins, cellarLast.combinedLosses, cellarLast.combinedTies)}.`
    : '';

  return [
    {
      id: 'median-playoffs',
      label: removing ? 'H2H ONLY' : 'LEAGUE MEDIAN',
      durationMs: 19000,
      ambientColor: mint,
      render: () => (
        <MedianSlideShell
          variant="emerald"
          accent={mint}
          kicker={removing ? `Without league median • ${totalGames} games` : `If you added league median • ${totalGames} games`}
          headline={playoffHeadline}
          subline={
            removing
              ? 'Removing your weekly median game leaves pure head-to-head matchups.'
              : `Top ${half} scores each week earn an extra win.${league.capabilities.hasDivisions ? ' Division winners keep their byes.' : ''}`
          }
          listTitle={noPlayoffs ? 'Updated standings' : `Playoff bracket (Top ${league.playoffTeams})`}
          listTitleColor="#2ce6c3"
          colHeader={colHeader}
          rows={noPlayoffs ? standings.slice(0, 8) : playoffTeams}
          quote={playoffQuote}
          ctaLabel={`See all ${league.numTeams} ${removing ? 'H2H-only' : 'League Median'} rankings`}
          ctaClassName="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#00CEB8] py-2.5 font-display text-xs font-extrabold text-[#0B1120] transition active:scale-[0.98]"
          onOpenMedianRankings={onOpenMedianRankings}
        />
      ),
    },
    ...(outsideTeams.length > 0
      ? [
          {
            id: 'median-bottom',
            label: removing ? 'H2H FALLOUT' : 'MEDIAN FALLOUT',
            durationMs: 19000,
            ambientColor: pink,
            render: () => (
              <MedianSlideShell
                variant="verdict-cursed"
                accent={pink}
                kicker={removing ? 'Head-to-head only • Outside looking in' : 'League median • Outside looking in'}
                headline={samePlayoffField ? 'The bottom of the board.' : 'Knocked out. And the cellar.'}
                listTitle={`Outside looking in (#${league.playoffTeams + 1}–#${league.numTeams})`}
                listTitleColor="#ff839a"
                colHeader={colHeader}
                rows={outsideTeams}
                quote={bottomQuote}
                ctaLabel={`See all ${league.numTeams} rankings`}
                ctaClassName="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/12 py-2.5 font-display text-xs font-extrabold text-white transition hover:bg-white/18 active:scale-[0.98]"
                onOpenMedianRankings={onOpenMedianRankings}
              />
            ),
          },
        ]
      : []),
  ];
}

export function LeagueMedianTable({
  dataset,
  onSelectManager,
  compact = false,
}: {
  dataset: LeagueDataset;
  onSelectManager: (manager: ManagerData) => void;
  compact?: boolean;
}) {
  const report = computeLeagueMedian(dataset);
  const { league } = dataset;
  const removing = report.mode === 'remove-median';

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-xl border border-[#00CEB8]/25 bg-[#00CEB8]/10 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200">
        {league.playoffTeams === 0 ? (
          report.biggestRiser.seedDelta > 0 && report.biggestFaller.seedDelta < 0 ? (
            <>
              <strong className="text-[#2ce6c3]">
                {report.standings[0] && report.standings[0].manager.seed !== 1
                  ? `${report.standings[0].manager.teamName} takes #1.`
                  : 'Same #1. Shifted table.'}
              </strong>{' '}
              <strong className="text-white">{report.biggestRiser.manager.teamName}</strong> moves from #
              {report.biggestRiser.manager.seed} to #{report.biggestRiser.medianSeed}.{' '}
              <strong className="text-white">{report.biggestFaller.manager.teamName}</strong> drops from #
              {report.biggestFaller.manager.seed} to #{report.biggestFaller.medianSeed}.
            </>
          ) : (
            <>
              <strong className="text-[#2ce6c3]">Same standings order.</strong>{' '}
              {removing
                ? 'Dropping the weekly median game keeps every team in the same spot.'
                : 'Adding a weekly game against the league median keeps every team in the same spot.'}
            </>
          )
        ) : report.samePlayoffField || !report.knockedIn[0] || !report.knockedOut[0] ? (
          <>
            <strong className="text-[#2ce6c3]">Same {league.playoffTeams} playoff teams.</strong>{' '}
            {removing
              ? 'Dropping the weekly median game shifts seeds, not the playoff field.'
              : 'Adding a weekly game against the league median shifts seeding, not the field.'}
          </>
        ) : (
          <>
            <strong className="text-[#2ce6c3]">
              {report.knockedIn.length} playoff {report.knockedIn.length === 1 ? 'swap' : 'swaps'}.
            </strong>{' '}
            <strong className="text-white">{report.knockedIn[0].manager.teamName}</strong> jumps from #
            {report.knockedIn[0].manager.seed} to #{report.knockedIn[0].medianSeed}.{' '}
            <strong className="text-white">{report.knockedOut[0].manager.teamName}</strong> drops from #
            {report.knockedOut[0].manager.seed} to #{report.knockedOut[0].medianSeed}.
          </>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        {report.standings.map((row, idx) => (
          <div key={row.manager.rosterId}>
            {idx === league.playoffTeams && league.playoffTeams > 0 && (
              <div className="my-2 flex items-center gap-2 px-1">
                <div className="h-px flex-1 bg-[#FF5A79]/40" />
                <span className="font-mono-stat text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#FF7597]">
                  PLAYOFF CUTOFF
                </span>
                <div className="h-px flex-1 bg-[#FF5A79]/40" />
              </div>
            )}
            <button
              type="button"
              onClick={() => onSelectManager(row.manager)}
              className={`sleeper-card-solid flex w-full items-center gap-2.5 rounded-2xl text-left transition hover:border-[#00CEB8]/40 active:scale-[0.99] ${
                compact ? 'px-3 py-2.5' : 'p-3'
              } ${
                row.playoffChange === 'in'
                  ? 'border-[#00CEB8]/45 bg-[#16293d]'
                  : row.playoffChange === 'out'
                    ? 'border-[#FF5A79]/40 bg-[#271b2e]'
                    : ''
              }`}
            >
              <div className="w-6 text-center font-mono-stat text-xs font-bold text-slate-400">#{row.medianSeed}</div>
              <Avatar
                src={row.manager.avatar}
                alt={row.manager.teamName}
                size="sm"
                ringColor={row.manager.copy.accent}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-display text-sm font-extrabold text-white">
                    {row.manager.teamName}
                  </span>
                  <DeltaBadge row={row} />
                </div>
                <div
                  className={`mt-0.5 flex items-center overflow-hidden whitespace-nowrap font-mono-stat text-slate-400 ${
                    compact ? 'gap-1.5 text-[9.5px]' : 'gap-2 text-[10.5px]'
                  }`}
                >
                  <span>H2H {formatRecord(row.manager.h2hWins, row.manager.h2hLosses, row.manager.h2hTies)}</span>
                  <span className="text-slate-300">
                    Med {formatRecord(row.medianWins, row.medianLosses, row.medianTies)}
                  </span>
                  <span>{row.manager.pfOfficial.toFixed(compact ? 0 : 1)} PF</span>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-display text-base font-extrabold text-white">
                  {formatRecord(row.combinedWins, row.combinedLosses, row.combinedTies)}
                </div>
                <div className="font-mono-stat text-[10px] text-slate-400">was #{row.manager.seed}</div>
              </div>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
