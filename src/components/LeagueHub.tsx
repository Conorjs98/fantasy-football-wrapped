import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import type { HubTab, ManagerData, WrappedBundle } from '../types';
import { AwardShelf } from './AwardShelf';
import type { StorySlideConfig } from './StoryEngine';
import { TradeDesk } from './TradeDesk';
import { Power } from './LeagueLab';
import { LeagueMedianTable } from './LeagueMedian';
import { Avatar } from './Avatar';

interface LeagueHubProps {
  bundle: WrappedBundle;
  awards: StorySlideConfig[];
  tab: HubTab;
  onTab: (tab: HubTab) => void;
  medianMode?: boolean;
  onMedianMode?: (median: boolean) => void;
  onBack: () => void;
  onSelectManager: (manager: ManagerData) => void;
  onWatchAward: (slideId: string) => void;
  onOpenDraft: () => void;
}

export function LeagueHub({
  bundle,
  awards,
  tab,
  onTab,
  medianMode = false,
  onMedianMode,
  onBack,
  onSelectManager,
  onWatchAward,
  onOpenDraft,
}: LeagueHubProps) {
  const { dataset, trades } = bundle;
  const { league, managers } = dataset;
  const [localStandingsMode, setLocalStandingsMode] = useState<'actual' | 'median'>(medianMode ? 'median' : 'actual');
  useEffect(() => {
    setLocalStandingsMode(medianMode ? 'median' : 'actual');
  }, [medianMode]);
  const mode = onMedianMode ? (medianMode ? 'median' : 'actual') : localStandingsMode;
  const setMode = (next: 'actual' | 'median') => {
    setLocalStandingsMode(next);
    onMedianMode?.(next === 'median');
  };

  const findManager = (rid: number) => managers.find((m) => m.rosterId === rid) || managers[0];
  const removingMedian = league.capabilities.hasLeagueMedian;

  const standingsGroups =
    league.capabilities.hasDivisions && league.divisions.length >= 2
      ? league.divisions.map((d) => ({
          title: d.name.toUpperCase(),
          list: managers.filter((m) => m.divisionId === d.id),
        }))
      : [{ title: 'LEAGUE STANDINGS', list: managers }];

  return (
    <div className="pb-safe min-h-[100dvh] w-full bg-[#0B1221] text-[#F4F7FC]">
      <div className="pt-safe sticky top-0 z-30 border-b-2 border-[#20304F] bg-[#0B1221]/95 px-4 pb-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#26395E] bg-[#141F35] px-3 py-1.5 font-mono-stat text-[11px] font-bold uppercase text-white transition hover:border-[#00CEB8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </button>
          <div className="min-w-0 text-center">
            <div className="truncate font-display text-sm font-black uppercase text-white">
              {tab === 'awards' ? 'League awards' : league.name}
            </div>
            <div className="whitespace-nowrap font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#00CEB8]">
              {league.season} WRAPPED · {league.weeksCovered.toUpperCase()}
            </div>
          </div>
          <div className="w-16" />
        </div>

        <div className="mx-auto mt-3 grid max-w-2xl grid-cols-4 gap-1 rounded-full border-2 border-[#26395E] bg-[#141F35] p-1">
          {(['awards', 'standings', 'power', 'trades'] as const).map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => onTab(k)}
              aria-pressed={tab === k}
              className="rounded-full py-2 font-display text-[11.5px] font-black uppercase text-[#9EB3D6] transition aria-pressed:bg-[#00ceb8] aria-pressed:text-[#0b1221]"
            >
              {{ awards: 'Awards', standings: 'Standings', power: 'Rankings', trades: 'Trades' }[k]}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 py-5">
        {tab === 'power' ? (
          <Power
            dataset={dataset}
            onPick={onSelectManager}
            initialMode={medianMode ? 'Median' : 'All-play'}
            onModeChange={(m) => onMedianMode?.(m === 'Median')}
          />
        ) : tab === 'trades' ? (
          <TradeDesk dataset={dataset} trades={trades} />
        ) : tab === 'awards' ? (
          <div className="flex flex-col gap-3">
            <AwardShelf bundle={bundle} awards={awards} onWatchAward={onWatchAward} onOpenDraft={onOpenDraft} />
            {league.superlatives.length > 0 && (
              <details>
                <summary className="cursor-pointer py-4 font-display text-lg font-bold">More league awards</summary>
                <div className="grid gap-3">
                  {league.superlatives.map((item, idx) => (
                    <motion.button
                      key={item.id}
                      type="button"
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      onClick={() => onSelectManager(findManager(item.rosterId))}
                      className="sleeper-card-solid group relative overflow-hidden rounded-[22px] p-4 text-left transition hover:border-[#00CEB8]/40 active:scale-[0.99]"
                    >
                      <div
                        className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-18 blur-2xl transition group-hover:opacity-32"
                        style={{ backgroundColor: item.color }}
                      />
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span
                          className="font-mono-stat text-[10px] font-bold uppercase tracking-[0.16em]"
                          style={{ color: item.color }}
                        >
                          {item.eyebrow}
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 font-mono-stat text-[11px] font-extrabold text-[#0B1120]"
                          style={{ backgroundColor: item.color }}
                        >
                          {item.stat}
                        </span>
                      </div>
                      <div className="flex items-start gap-3.5">
                        <Avatar src={item.avatar} alt={item.winner} size="md" ringColor={item.color} />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display text-lg font-extrabold leading-tight text-white">{item.title}</h3>
                          <div className="mt-0.5 font-mono-stat text-[11px] text-slate-400">
                            {item.winner} • {item.teamName} • {item.substat}
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.blurb}</p>
                        </div>
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-[#00CEB8]" />
                      </div>
                    </motion.button>
                  ))}
                </div>
              </details>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-1 rounded-2xl border border-[#94B3FD]/14 bg-[#182238] p-1">
              {(
                [
                  ['actual', 'Actual standings'],
                  ['median', removingMedian ? 'H2H Only' : 'League Median'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={mode === key}
                  onClick={() => setMode(key)}
                  className="rounded-xl py-2.5 font-display text-xs font-bold text-slate-300 transition aria-pressed:bg-[#00CEB8] aria-pressed:text-[#0B1120]"
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === 'median' ? (
              <LeagueMedianTable dataset={dataset} onSelectManager={onSelectManager} />
            ) : (
              <>
                {league.capabilities.hasDivisions && league.divisions.length >= 2 && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {league.divisions.map((div, idx) => (
                      <div
                        key={div.id}
                        className={`sleeper-card-solid rounded-2xl p-3.5 ${
                          idx === 0 ? 'border-[#00CEB8]/30' : 'border-[#FF5A79]/30'
                        }`}
                      >
                        <div
                          className={`font-mono-stat text-[10px] font-bold uppercase tracking-wider ${
                            idx === 0 ? 'text-[#00CEB8]' : 'text-[#FF7597]'
                          }`}
                        >
                          {div.name}
                        </div>
                        <div className="mt-1 font-display text-3xl font-black text-white">{div.record}</div>
                        <div className="text-[11px] text-slate-400">
                          {div.above500Count} of {div.teamCount} above .500
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {standingsGroups.map((group) => (
                  <div key={group.title}>
                    <div className="mb-2.5 px-1 font-mono-stat text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      {group.title}
                    </div>
                    <div className="flex flex-col gap-2">
                      {group.list.map((m) => (
                        <button
                          key={m.rosterId}
                          type="button"
                          onClick={() => onSelectManager(m)}
                          className="sleeper-card-solid flex items-center gap-3 rounded-2xl p-3 text-left transition hover:border-[#00CEB8]/40 active:scale-[0.99]"
                        >
                          <div className="w-6 text-center font-mono-stat text-xs font-bold text-slate-400">
                            #{m.seed}
                          </div>
                          <Avatar src={m.avatar} alt={m.teamName} size="sm" ringColor={m.copy.accent} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-display text-sm font-extrabold text-white">
                                {m.teamName}
                              </span>
                              {m.hasBye && (
                                <span className="shrink-0 rounded bg-[#00CEB8] px-1.5 py-0.5 font-mono-stat text-[9px] font-extrabold text-[#0B1120]">
                                  BYE
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 overflow-hidden whitespace-nowrap text-[10.5px] text-slate-400">
                              <span className="truncate">@{m.displayName}</span>
                              <span className="shrink-0 font-mono-stat">PF {m.pfOfficial.toFixed(1)}</span>
                              {!league.capabilities.isBestBall && (
                                <span className="shrink-0 font-mono-stat">IQ {m.coachingEff}%</span>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-display text-lg font-extrabold text-white">
                              {m.ties ? `${m.wins}–${m.losses}–${m.ties}` : `${m.wins}–${m.losses}`}
                            </div>
                            <div
                              className={`font-mono-stat text-[10px] font-bold ${
                                m.luckDelta <= -0.5
                                  ? 'text-[#FF7597]'
                                  : m.luckDelta >= 0.5
                                    ? 'text-[#00CEB8]'
                                    : 'text-slate-400'
                              }`}
                            >
                              {m.luckDelta >= 0 ? '+' : ''}
                              {m.luckDelta.toFixed(2)}W
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
