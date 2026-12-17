import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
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
    <div className="pb-safe relative min-h-[100dvh] min-h-[100lvh] w-full overflow-x-hidden bg-[#101829] text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -right-24 top-10 h-[400px] w-[400px] rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: '#00CEB8' }}
        />
        <div
          className="absolute -left-24 top-1/3 h-[340px] w-[340px] rounded-full opacity-16 blur-3xl"
          style={{ backgroundColor: '#38BDF8' }}
        />
        <svg viewBox="0 0 600 600" className="absolute -right-28 top-4 h-[440px] w-[440px] opacity-18">
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              cx="300"
              cy="300"
              r={80 + i * 52}
              fill="none"
              stroke={i % 2 === 0 ? '#00CEB8' : '#38BDF8'}
              strokeWidth={i % 2 === 0 ? 1.8 : 0.9}
            />
          ))}
        </svg>
        <div className="grain-overlay" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, #101829 0%, rgba(16,24,41,0) 12%, rgba(16,24,41,0) 88%, #101829 100%)',
          }}
        />
      </div>

      <div className="pt-safe relative z-10 mx-auto max-w-xl px-4 pb-10">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 flex items-center justify-between gap-2"
        >
          <button
            type="button"
            onClick={onSwitchLeague}
            className="sleeper-card inline-flex min-w-0 items-center gap-2 rounded-full py-1 pl-1.5 pr-3 transition hover:border-[#00CEB8]/50"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-slate-300" />
            <Avatar src={league.avatar} alt={league.name} size="xs" ringColor="#00CEB8" />
            <span className="truncate font-display text-xs font-bold tracking-tight text-white">{league.name}</span>
          </button>
          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#00CEB8]/30 bg-[#00CEB8]/12 px-2.5 py-1">
            <WrappedBrandMark className="h-3.5 w-3.5" />
            <span className="font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#00CEB8]">
              WRAPPED &apos;{league.season.slice(-2)}
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.55 }}
          className="mt-7"
        >
          <div className="inline-flex items-center gap-2 font-mono-stat text-[11px] font-bold uppercase tracking-[0.2em] text-[#00CEB8]">
            <span>FANTASY WRAPPED {league.season}</span>
            <span className="h-1 w-1 rounded-full bg-[#38BDF8]" />
            <span className="text-[#38BDF8]">{league.weeksCovered.toUpperCase()} RECAP</span>
          </div>
          <h1 className="mt-2 font-display text-[clamp(36px,11.5vw,46px)] font-black leading-[0.95] tracking-tight text-white sm:text-[56px]">
            Your {league.season} season,
            <br />
            <span className="bg-gradient-to-r from-[#00CEB8] via-[#38BDF8] to-[#00CEB8] bg-clip-text text-transparent">
              recapped.
            </span>
          </h1>
          <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-slate-300/85">
            See who stole the schedule, who bombed on waivers, and how every roster actually finished.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="mt-5 flex flex-col gap-2.5"
        >
          <button
            type="button"
            aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}
            onClick={() => soundEngine.toggle()}
            className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition active:scale-[0.99] ${
              soundOn
                ? 'border-[#00CEB8]/45 bg-[#00CEB8]/12 text-[#d9fff8]'
                : 'border-[#00CEB8]/30 bg-[#15243b]/90 text-slate-200 hover:border-[#00CEB8]/55'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  soundOn ? 'bg-[#00CEB8] text-[#0B1120]' : 'bg-[#00CEB8]/16 text-[#2ce6c3]'
                }`}
              >
                {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                {!soundOn && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-pulse rounded-full bg-[#00CEB8]"
                  />
                )}
              </span>
              <span className="truncate text-xs font-semibold">
                {soundOn ? 'Sound is on for stories' : 'Turn on sound before you play'}
              </span>
            </span>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 font-mono-stat text-[10px] font-bold uppercase tracking-wider ${
                soundOn ? 'bg-[#00CEB8]/20 text-[#2ce6c3]' : 'bg-[#00CEB8] text-[#0B1120]'
              }`}
            >
              {soundOn ? 'Mute' : 'Sound on'}
            </span>
          </button>

          <button
            type="button"
            onClick={onPlayLeagueReel}
            className="group flex w-full items-center justify-between rounded-[22px] bg-gradient-to-r from-[#00CEB8] to-[#1DD3D3] px-5 py-4 text-[#0B1120] shadow-[0_14px_38px_rgba(0,206,184,0.28)] transition hover:brightness-105 active:scale-[0.985]"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0E1628] text-[#00CEB8]">
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              </div>
              <div className="text-left">
                <div className="font-display text-base font-extrabold leading-tight">Play the league reel</div>
                <div className="font-mono-stat text-[11px] font-semibold text-[#0B1120]/75">
                  {chapterCount} chapters • All {league.numTeams} teams
                </div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 transition group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={onMultiverse}
            className="flex items-center gap-3 rounded-[20px] border border-sky-300/30 bg-gradient-to-r from-[#243968] to-[#18243d] px-4 py-3 text-left transition hover:border-sky-200 active:scale-[.98]"
          >
            <Shuffle className="shrink-0 text-sky-300" size={22} />
            <span className="flex-1">
              <span className="block font-display text-base font-bold">Explore the Multiverse</span>
              <span className="block text-xs text-slate-300">Swap schedules, change starters, or undo trades.</span>
            </span>
            <ChevronRight size={19} className="shrink-0 text-sky-200" />
          </button>

          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                ['trades', 'Trades', ArrowLeftRight, '#2ce6c3'],
                ['power', 'Rankings', ChartNoAxesColumn, '#a6a4ff'],
                ['awards', 'Awards', Trophy, '#ffd67c'],
                ['standings', 'Standings', BarChart3, '#52caff'],
              ] as const
            ).map(([tab, label, Icon, color]) => (
              <button
                key={tab}
                onClick={() => onOpenHub(tab)}
                className="sleeper-card-solid flex flex-col items-center gap-2 rounded-2xl py-3 font-display text-xs font-bold transition hover:border-[#00CEB8]/50 active:scale-95"
              >
                <Icon size={19} color={color} />
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleCopyLeagueLink}
              className="sleeper-card flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-100 transition hover:border-[#00CEB8]/40"
            >
              {copiedLink ? <Check size={14} className="text-[#00CEB8]" /> : <Link2 size={14} className="text-[#00CEB8]" />}
              {copiedLink ? 'League link copied' : 'Share league link'}
            </button>
            <button
              type="button"
              onClick={onOpenCustomize}
              className="sleeper-card flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-100 transition hover:border-[#00CEB8]/40"
            >
              <Sparkles size={14} className="text-amber-300" />
              {customCopyApplied ? 'Custom AI roasts on' : 'Customize with AI'}
            </button>
          </div>
        </motion.div>

        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between px-0.5">
            <h2 className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
              PICK YOUR STORY
            </h2>
            <span className="font-mono-stat text-[10px] text-[#00CEB8]">{league.numTeams} TEAMS</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {managers.map((m, idx) => (
              <motion.button
                key={m.rosterId}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22 + idx * 0.025 }}
                onClick={() => onSelectManager(m)}
                className="sleeper-card-solid group relative flex flex-col justify-between overflow-hidden rounded-[20px] p-3.5 text-left transition hover:border-[#00CEB8]/45 hover:bg-[#1E2A44] active:scale-[0.97]"
              >
                <div
                  className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-14 blur-xl transition group-hover:opacity-30"
                  style={{ backgroundColor: m.copy.accent }}
                />

                <div className="flex items-start justify-between gap-2">
                  <Avatar src={m.avatar} alt={m.teamName} size="md" ringColor={m.copy.accent} />
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono-stat text-[10px] font-bold ${
                      m.inPlayoffs ? 'bg-[#00CEB8]/18 text-[#00CEB8]' : 'bg-slate-400/14 text-slate-300'
                    }`}
                  >
                    {m.ties ? `${m.wins}–${m.losses}–${m.ties}` : `${m.wins}–${m.losses}`}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="line-clamp-2 font-display text-[15px] font-extrabold leading-tight text-white">
                    {m.teamName}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-400">
                    @{m.displayName}
                    {m.coOwners.length > 0 ? ` +${m.coOwners.length}` : ''}
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-[#94B3FD]/12 pt-2 font-mono-stat text-[9px] uppercase tracking-wider text-slate-400">
                    <span className="truncate">{m.division ? `${m.division} • #${m.seed}` : `Seed #${m.seed}`}</span>
                    <span
                      className="font-bold transition group-hover:translate-x-0.5"
                      style={{ color: m.copy.accent }}
                    >
                      OPEN
                    </span>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        <footer className="mt-9 border-t border-[#94B3FD]/12 pt-5 text-center">
          <div className="font-mono-stat text-[10px] uppercase tracking-[0.18em] text-slate-400">
            {league.asOfLabel}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            League #{league.id} • Unofficial fan project. Not affiliated with Sleeper or the NFL.
          </div>
        </footer>
      </div>
    </div>
  );
}
