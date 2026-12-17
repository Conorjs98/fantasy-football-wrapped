import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  LayoutGrid,
  Link2,
  Play,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { HubTab, LeagueDataset, ManagerData } from '../types';
import { Avatar } from './Avatar';
import { WrappedBrandMark } from './PositionBadge';
import { soundEngine } from '../utils/sound';

interface LandingPickerProps {
  dataset: LeagueDataset;
  chapterCount: number;
  customCopyApplied: boolean;
  onSwitchLeague: () => void;
  onOpenCustomize: () => void;
  onMultiverse: () => void;
  onSelectManager: (manager: ManagerData) => void;
  onOpenProfile: (manager: ManagerData) => void;
  onPlayLeagueReel: () => void;
  onOpenHub: (tab: HubTab) => void;
}

export function LandingPicker({
  dataset,
  chapterCount,
  customCopyApplied,
  onSwitchLeague,
  onOpenCustomize,
  onMultiverse,
  onSelectManager,
  onOpenProfile,
  onPlayLeagueReel,
  onOpenHub,
}: LandingPickerProps) {
  const { league, managers } = dataset;
  const [soundOn, setSoundOn] = useState(() => soundEngine.isEnabled());
  const [copiedLink, setCopiedLink] = useState(false);
  useEffect(() => soundEngine.subscribe(setSoundOn), []);

  async function handleCopyLeagueLink() {
    const shareUrl = `${window.location.origin}${window.location.pathname}?league=${league.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#0B1221] text-[#F4F7FC]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-[#20304F] bg-[#0B1221]/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={onSwitchLeague}
            className="inline-flex min-w-0 items-center gap-2 rounded-full border-2 border-[#26395E] bg-[#141F35] py-1 pl-2 pr-3.5 text-left transition hover:border-[#00CEB8]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#9EB3D6]" />
            <Avatar src={league.avatar} alt={league.name} size="xs" ringColor="#00CEB8" />
            <span className="truncate font-display text-xs font-black text-white">{league.name}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}
              onClick={() => soundEngine.toggle()}
              className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 font-mono-stat text-[10px] font-bold uppercase transition ${
                soundOn
                  ? 'border-[#00CEB8] bg-[#00CEB8] text-[#0B1221]'
                  : 'border-[#26395E] bg-[#141F35] text-[#C9D8F0] hover:border-[#00CEB8]'
              }`}
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{soundOn ? 'Sound on' : 'Sound off'}</span>
            </button>

            <div className="hidden items-center gap-1.5 rounded-full border border-[#00CEB8] bg-[#00CEB8]/15 px-2.5 py-1 sm:inline-flex">
              <WrappedBrandMark className="h-3.5 w-3.5" />
              <span className="font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#00CEB8]">
                WRAPPED &apos;{league.season.slice(-2)}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Top Sleeper Midnight Hero Band */}
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-9 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-7"
          >
            <div className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.18em] text-[#00CEB8]">
              FANTASY WRAPPED {league.season} · {league.weeksCovered.toUpperCase()}
            </div>
            <h1 className="font-display-wide mt-2 text-[clamp(38px,9vw,64px)] text-white">
              {league.name},
              <br />
              <span className="text-[#00CEB8]">recapped.</span>
            </h1>
            <p className="mt-3 max-w-lg text-[15px] font-medium leading-relaxed text-[#B5C6E0]">
              Watch the full league highlight reel or jump straight into any team&apos;s story and X-ready Card Studio.
            </p>

            {/* Primary Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onPlayLeagueReel}
                className="group inline-flex items-center gap-3 rounded-full border-2 border-[#0B1221] bg-[#00CEB8] py-3.5 pl-4 pr-6 text-[#0B1221] transition hover:brightness-105 active:scale-[0.985]"
                style={{ boxShadow: '4px 4px 0 #040812' }}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B1221] text-[#00CEB8]">
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </span>
                <span className="text-left">
                  <span className="block font-display text-sm font-black uppercase leading-tight">
                    Play league reel
                  </span>
                  <span className="block font-mono-stat text-[10px] font-bold opacity-80">
                    {chapterCount} chapters · {league.numTeams} teams
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={onMultiverse}
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#26395E] bg-[#141F35] px-5 py-3.5 font-display text-xs font-black uppercase text-white transition hover:border-[#38BDF8]"
              >
                <Shuffle className="h-4 w-4 text-[#38BDF8]" />
                Multiverse
              </button>

              <button
                type="button"
                onClick={handleCopyLeagueLink}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#26395E] bg-[#141F35] px-4 py-3.5 font-display text-xs font-black uppercase text-white transition hover:border-[#00CEB8]"
              >
                {copiedLink ? <Check size={14} className="text-[#00CEB8]" /> : <Link2 size={14} className="text-[#00CEB8]" />}
                {copiedLink ? 'Copied' : 'Share link'}
              </button>

              <button
                type="button"
                onClick={onOpenCustomize}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#26395E] bg-[#141F35] px-4 py-3.5 font-display text-xs font-black uppercase text-white transition hover:border-[#FFD166]"
              >
                <Sparkles size={14} className="text-[#FFD166]" />
                {customCopyApplied ? 'AI roasts on' : 'AI roasts'}
              </button>
            </div>
          </motion.div>

          {/* 4 Solid Color-Blocked League Stat Tiles */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="grid grid-cols-2 gap-3 text-[#0B1221] lg:col-span-5"
          >
            {[
              ['TOTAL POINTS', Math.round(league.totals.totalPoints).toLocaleString(), `${league.numWeeks} weeks`, '#00CEB8'],
              ['ROSTER MOVES', String(league.totals.totalMoves), `${league.numTeams} managers`, '#38BDF8'],
              [
                'COMPLETED TRADES',
                String(league.totals.totalTrades),
                league.totals.totalTrades > 0 ? 'Full replays ready' : 'Quiet trade block',
                '#A78BFA',
              ],
              league.capabilities.isBestBall && league.totals.totalFailedWaivers === 0
                ? [
                    'AVG SCORE',
                    (league.totals.totalPoints / Math.max(1, league.numTeams * league.numWeeks)).toFixed(1),
                    'League weekly avg',
                    '#FFD166',
                  ]
                : [
                    'REJECTED WAIVERS',
                    String(league.totals.totalFailedWaivers),
                    league.capabilities.hasFaab ? 'Outbid receipts' : 'Missed waiver claims',
                    '#FFD166',
                  ],
            ].map(([k, v, sub, bg]) => (
              <div key={k} className="sleeper-ink-card rounded-[18px] p-4" style={{ backgroundColor: bg }}>
                <div className="font-mono-stat text-[9.5px] font-bold uppercase opacity-75">{k}</div>
                <div className="font-display-wide mt-1 text-3xl">{v}</div>
                <div className="mt-1 text-[11px] font-bold opacity-80">{sub}</div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Secondary League Hub Tabs */}
        <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {(
            [
              ['trades', 'Trade Desk', ArrowLeftRight, '#00CEB8'],
              ['power', 'Power Rankings', ChartNoAxesColumn, '#A78BFA'],
              ['awards', 'League Awards', Trophy, '#FFD166'],
              ['standings', 'Standings', BarChart3, '#38BDF8'],
            ] as const
          ).map(([tab, label, Icon, color]) => (
            <button
              key={tab}
              type="button"
              onClick={() => onOpenHub(tab)}
              className="sleeper-card-solid flex items-center justify-between rounded-[16px] px-4 py-3 text-left font-display text-xs font-black uppercase text-white transition hover:-translate-y-0.5 hover:border-[#00CEB8]"
            >
              <span className="flex items-center gap-2.5">
                <Icon size={17} color={color} />
                {label}
              </span>
              <ChevronRight className="h-4 w-4 text-[#7D94BA]" />
            </button>
          ))}
        </div>
      </section>

      {/* Crisp Sleeper Ice Band: Team Roster Picker */}
      <section className="border-t-4 border-[#00CEB8] bg-[#EEF4FB] py-12 text-[#0B1221]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <div className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B1221]/55">
                EVERY MANAGER&apos;S WRAPPED
              </div>
              <h2 className="font-display-wide mt-1 text-3xl">Pick your team</h2>
            </div>
            <span className="rounded-full border-2 border-[#0B1221] bg-[#00CEB8] px-3 py-1 font-mono-stat text-[10px] font-extrabold uppercase text-[#0B1221]">
              {league.numTeams} TEAMS
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {managers.map((m, idx) => (
              <motion.div
                key={m.rosterId}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.04 + idx * 0.02 }}
                className="sleeper-ink-card flex flex-col justify-between rounded-[20px] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar src={m.avatar} alt={m.teamName} size="md" ringColor="#0B1221" />
                    <div className="min-w-0">
                      <div className="truncate font-display text-base font-black leading-tight text-[#0B1221]">
                        {m.teamName}
                      </div>
                      <div className="mt-0.5 truncate font-mono-stat text-[11px] font-bold text-[#0B1221]/55">
                        @{m.displayName}
                        {m.coOwners.length > 0 ? ` +${m.coOwners.length}` : ''}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border border-[#0B1221] px-2.5 py-0.5 font-mono-stat text-[10px] font-extrabold ${
                      m.inPlayoffs ? 'bg-[#00CEB8] text-[#0B1221]' : 'bg-[#EEF4FB] text-[#0B1221]/75'
                    }`}
                  >
                    {m.ties ? `${m.wins}-${m.losses}-${m.ties}` : `${m.wins}-${m.losses}`}
                  </span>
                </div>

                {/* Mini 14-week W/L bar */}
                <div className="my-3.5 flex gap-0.5">
                  {m.weeks.map((w) => (
                    <span
                      key={w.week}
                      className="h-2 flex-1 rounded-[2px]"
                      style={{
                        backgroundColor: w.isBye ? '#475569' : w.tied ? '#94A3B8' : w.won ? '#00CEB8' : '#FF5A79',
                      }}
                    />
                  ))}
                </div>

                <div className="mb-3.5 flex items-center justify-between font-mono-stat text-[10px] font-bold uppercase text-[#0B1221]/65">
                  <span>{m.division ? `${m.division} · #${m.seed}` : `Seed #${m.seed}`}</span>
                  <span>PF {m.pfOfficial.toFixed(1)}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectManager(m)}
                    className="flex items-center justify-center gap-1.5 rounded-full border-2 border-[#0B1221] bg-[#0B1221] py-2 font-display text-[11px] font-black uppercase text-[#00CEB8] transition hover:brightness-110"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Story
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProfile(m)}
                    className="flex items-center justify-center gap-1.5 rounded-full border-2 border-[#0B1221] bg-[#EEF4FB] py-2 font-display text-[11px] font-black uppercase text-[#0B1221] transition hover:bg-[#00CEB8]"
                  >
                    <LayoutGrid className="h-3 w-3" />
                    Cards
                  </button>
                </div>
              </motion.div>
            ))}
          </div>

          <footer className="mt-12 border-t-2 border-[#0B1221]/12 pt-5 text-center">
            <div className="font-mono-stat text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B1221]/55">
              {league.asOfLabel}
            </div>
            <div className="mt-1 text-[11px] font-semibold text-[#0B1221]/50">
              League #{league.id} · Unofficial fan project. Not affiliated with Sleeper or the NFL.
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
}
