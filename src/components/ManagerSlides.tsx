import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Check,
  Copy,
  Download,
  HeartCrack,
  Repeat2,
  Share2,
  ShieldAlert,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import type { LeagueDataset, ManagerData, WrappedBundle } from '../types';
import type { StorySlideConfig } from './StoryEngine';
import { KineticBackground } from './KineticBackground';
import { Avatar } from './Avatar';
import { AnimatedNumber } from './AnimatedNumber';
import { PositionBadge, SleeperWrappedMark } from './PositionBadge';
import { renderWrappedPosterBlob } from '../utils/posterCanvas';
import { LuckContext } from './PeerRanks';
import { waiverSlide } from './WaiverSlide';
import { Activity } from './Activity';
import { personalDeals } from './TradeDesk';
import { LeagueSpread } from './LeagueLab';
import { draftScene } from './DraftRoom';
import { scheduleScene } from './Multiverse';

interface BuildSlidesOpts {
  manager: ManagerData;
  bundle: WrappedBundle;
  onSwitchManager: () => void;
  onOpenRankings: () => void;
  onOpenAwards: () => void;
  onOpenDraftRoom: (rosterId: number) => void;
}

function formatRec(m: { wins: number; losses: number; ties?: number }) {
  return m.ties ? `${m.wins}–${m.losses}–${m.ties}` : `${m.wins}–${m.losses}`;
}

function ArchetypeConfetti({ color }: { color: string }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        confetti({
          particleCount: 52,
          spread: 72,
          origin: { y: 0.42 },
          colors: [color, '#00CEB8', '#38BDF8', '#FFFFFF'],
          disableForReducedMotion: true,
        });
      } catch {
        // ignore
      }
    }, 220);
    return () => {
      window.clearTimeout(timer);
      try {
        confetti.reset();
      } catch {
        // ignore
      }
    };
  }, [color]);
  return null;
}

function WeeklyTrajectoryChart({ manager, average }: { manager: ManagerData; average: number }) {
  const ppg = manager.pfOfficial / Math.max(1, manager.weeks.length);
  const gap = ppg - average;
  const weeks = manager.weeks;
  const [chosen, select] = useState<number | null>(null);
  const game = weeks[chosen ?? 0];
  const minPts = Math.min(...weeks.map((w) => w.pts), 55);
  const maxPts = Math.max(...weeks.map((w) => w.pts), 160);
  const padX = 24;
  const padY = 24;
  const W = 340;
  const H = 148;
  const spanY = Math.max(maxPts - minPts, 40);

  const coords = weeks.map((w, i) => {
    const x = padX + (i / Math.max(1, weeks.length - 1)) * (W - padX * 2);
    const y = H - padY - ((w.pts - minPts) / spanY) * (H - padY * 2);
    return { ...w, x, y };
  });

  const pathD = coords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${H} L ${coords[0].x.toFixed(1)} ${H} Z`;
  const bestPt = coords.find((c) => c.week === manager.bestWeek.week) || coords[0];
  const worstPt = coords.find((c) => c.week === manager.worstWeek.week) || coords[0];

  return (
    <div className="sleeper-card relative rounded-[22px] p-3.5">
      <div className="mb-1.5 flex items-center justify-between font-mono-stat text-[10px] uppercase tracking-wider text-slate-300/75">
        <span>Tap a W or L to replay</span>
        <span className="font-bold text-[#00CEB8]">{ppg.toFixed(1)} PPG</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[134px] w-full overflow-visible">
        <defs>
          <linearGradient id="sleeperScoreFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00CEB8" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#00CEB8" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={padY} x2={W - padX} y2={padY} stroke="rgba(148,179,253,0.12)" strokeDasharray="3 4" />
        <line x1={padX} y1={H / 2} x2={W - padX} y2={H / 2} stroke="rgba(148,179,253,0.15)" strokeDasharray="3 4" />
        <line x1={padX} y1={H - padY} x2={W - padX} y2={H - padY} stroke="rgba(148,179,253,0.12)" strokeDasharray="3 4" />

        <motion.path d={areaD} fill="url(#sleeperScoreFill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, delay: 0.35 }} />
        <motion.path
          d={pathD}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.72, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
        />

        {coords.map((pt, idx) => (
          <motion.circle
            key={pt.week}
            cx={pt.x}
            cy={pt.y}
            r={pt.week === bestPt.week || pt.week === worstPt.week ? 5.2 : 3.6}
            fill={pt.tied ? '#CBD5E1' : pt.won ? '#00CEB8' : '#FF5A79'}
            stroke="#101829"
            strokeWidth="1.6"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.16 + idx * 0.032, type: 'spring', stiffness: 280 }}
          />
        ))}

        <motion.g initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.48 }}>
          <text
            x={Math.min(Math.max(bestPt.x, 42), W - 42)}
            y={Math.max(bestPt.y - 11, 13)}
            textAnchor="middle"
            className="fill-[#00CEB8] font-mono-stat text-[10px] font-bold"
          >
            {bestPt.pts.toFixed(1)}
          </text>
          <text
            x={Math.min(Math.max(worstPt.x, 42), W - 42)}
            y={Math.min(worstPt.y + 17, H - 3)}
            textAnchor="middle"
            className="fill-[#FF7597] font-mono-stat text-[10px] font-bold"
          >
            {worstPt.pts.toFixed(1)}
          </text>
        </motion.g>
      </svg>

      <div className="flex justify-between text-xs text-slate-300">
        <span>League average {average.toFixed(1)} PPG</span>
        <b style={{ color: gap >= 0 ? '#2ce6c3' : '#ff839a' }}>
          {gap >= 0 ? '+' : ''}
          {gap.toFixed(1)} per week
        </b>
      </div>
      <div className="mt-2 flex items-center justify-between gap-1">
        {weeks.map((w, idx) => (
          <motion.button
            aria-label={`Replay Week ${w.week}`}
            aria-pressed={chosen === idx}
            onClick={() => select(idx)}
            key={w.week}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ delay: 0.4 + idx * 0.03 }}
            className={`flex h-8 flex-1 items-center justify-center rounded-[6px] font-mono-stat text-[9px] font-bold ring-white aria-pressed:ring-2 ${
              w.tied ? 'bg-slate-300 text-[#0B1120]' : w.won ? 'bg-[#00CEB8] text-[#0B1120]' : 'bg-[#FF5A79]/85 text-white'
            }`}
          >
            {w.tied ? 'T' : w.won ? 'W' : 'L'}
          </motion.button>
        ))}
      </div>
      {chosen !== null && game && (
        <div aria-live="polite" className="mt-3 flex items-center justify-between gap-2 text-sm font-bold">
          <span className="truncate">
            W{game.week} vs {game.oppTeam}
          </span>
          <span className="shrink-0 font-mono-stat text-xs" style={{ color: game.won ? '#2ce6c3' : '#ff7894' }}>
            {game.pts.toFixed(2)} – {game.oppPts.toFixed(2)}
          </span>
        </div>
      )}
    </div>
  );
}

function CoachingGauge({ efficiency, rank, numTeams }: { efficiency: number; rank: number; numTeams: number }) {
  const radius = 56;
  const circ = 2 * Math.PI * radius;
  const pct = Math.min(Math.max(efficiency, 0), 100);
  const offset = circ - (pct / 100) * circ;
  const strokeColor = rank <= 3 ? '#00CEB8' : rank >= numTeams - 2 ? '#FF5A79' : '#F59E0B';

  return (
    <div className="relative flex h-34 w-34 shrink-0 items-center justify-center">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(148,179,253,0.16)" strokeWidth="11" />
        <motion.circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-[28px] font-extrabold leading-none text-white">
          <AnimatedNumber value={efficiency} decimals={1} suffix="%" />
        </span>
        <span className="mt-1 rounded-full bg-white/10 px-2 py-0.5 font-mono-stat text-[9px] font-bold uppercase tracking-wider text-slate-200">
          #{rank} OF {numTeams}
        </span>
      </div>
    </div>
  );
}

function FinalePosterSlide({
  manager,
  dataset,
  onSwitchManager,
  onOpenAwards,
}: {
  manager: ManagerData;
  dataset: LeagueDataset;
  onSwitchManager: () => void;
  onOpenAwards: () => void;
}) {
  const { league } = dataset;
  const [sharing, setSharing] = useState(false);
  const [shareDone, setShareDone] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const accent = manager.copy.accent;
  const apRec = manager.allPlayTies
    ? `${manager.allPlayWins}–${manager.allPlayLosses}–${manager.allPlayTies}`
    : `${manager.allPlayWins}–${manager.allPlayLosses}`;

  const handleSharePoster = async () => {
    setSharing(true);
    try {
      const blob = await renderWrappedPosterBlob(manager, dataset);
      const filename = `sleeper-${league.season}-wrapped-${manager.slug}.png`;
      const file = new File([blob], filename, { type: 'image/png' });
      const shareUrl = `${window.location.origin}${window.location.pathname}?league=${league.id}&team=${manager.slug}`;

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `${manager.teamName} • ${league.season} Sleeper Wrapped`,
          text: `My ${league.season} Sleeper Wrapped archetype: ${manager.copy.archetype} (${formatRec(manager)}). ${shareUrl}`,
          files: [file],
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      setShareDone(true);
      window.setTimeout(() => setShareDone(false), 3000);
    } catch {
      // user cancelled
    } finally {
      setSharing(false);
    }
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?league=${league.id}&team=${manager.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="pb-safe no-scrollbar relative flex h-full w-full flex-col justify-between overflow-y-auto px-4 pt-[76px]">
      <KineticBackground variant="poster" accent={accent} />

      <div className="relative z-10 flex flex-1 flex-col justify-between gap-2 py-0.5">
        <motion.div
          initial={{ y: 18, opacity: 0, scale: 0.97 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="sleeper-card relative overflow-hidden rounded-[22px] p-3.5 shadow-[0_24px_60px_rgba(4,9,20,0.72)]"
        >
          <div
            className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-22 blur-2xl"
            style={{ backgroundColor: accent }}
          />

          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00CEB8] px-2.5 py-0.5 font-mono-stat text-[9.5px] font-extrabold uppercase tracking-wider text-[#0B1120]">
              SLEEPER • {league.season} WRAPPED
            </span>
            <span className="font-mono-stat text-[10px] uppercase tracking-wider text-slate-300/75">
              {manager.inPlayoffs ? `${manager.hasBye ? 'BYE' : 'PLAYOFFS'} • #${manager.seed}` : `OUT • #${manager.seed}`}
            </span>
          </div>

          <div className="mb-2.5 flex items-center gap-3">
            <Avatar src={manager.avatar} alt={manager.teamName} size="sm" ringColor={accent} />
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-extrabold leading-tight text-white">
                {manager.teamName}
              </h2>
              <p className="truncate text-[11px] text-slate-400">
                @{manager.displayName}
                {manager.coOwners.length > 0 ? ` + ${manager.coOwners[0]}` : ''}
              </p>
            </div>
          </div>

          <div className="mb-2.5 rounded-xl border border-[#94B3FD]/16 bg-[#101829]/80 px-3 py-2">
            <div className="font-mono-stat text-[8.5px] uppercase tracking-[0.18em] text-slate-400">
              {league.season} SEASON ARCHETYPE
            </div>
            <div className="font-display text-xl font-extrabold leading-tight tracking-tight" style={{ color: accent }}>
              {manager.copy.archetype}
            </div>
          </div>

          <div className="mb-2.5 flex gap-0.5" aria-label={`Results, ${league.weeksCovered}`}>
            {manager.weeks.map((w) => (
              <span
                key={w.week}
                className="flex-1 rounded text-center text-[10px] font-black leading-5 text-[#0b1829]"
                style={{ background: w.tied ? '#cbd5e1' : w.won ? '#49e9cf' : '#ff859f' }}
              >
                {w.tied ? 'T' : w.won ? 'W' : 'L'}
              </span>
            ))}
          </div>

          <div className="mb-2.5 grid grid-cols-2 gap-1.5">
            <div className="rounded-xl border border-[#94B3FD]/10 bg-[#101829]/70 px-2.5 py-1.5">
              <div className="font-mono-stat text-[8.5px] uppercase text-slate-400">RECORD</div>
              <div className="font-display text-lg font-extrabold leading-tight text-white">{formatRec(manager)}</div>
              <div className="text-[10px] text-slate-400">All-Play {apRec}</div>
            </div>
            <div className="rounded-xl border border-[#94B3FD]/10 bg-[#101829]/70 px-2.5 py-1.5">
              <div className="font-mono-stat text-[8.5px] uppercase text-slate-400">POINTS FOR</div>
              <div className="font-display text-lg font-extrabold leading-tight text-white">
                {manager.pfOfficial.toFixed(2)}
              </div>
              <div className="text-[10px] text-slate-400">
                #{manager.pfRank} of {league.numTeams}
              </div>
            </div>
            <div className="rounded-xl border border-[#94B3FD]/10 bg-[#101829]/70 px-2.5 py-1.5">
              <div className="font-mono-stat text-[8.5px] uppercase text-slate-400">LUCK INDEX</div>
              <div className="font-display text-lg font-extrabold leading-tight" style={{ color: accent }}>
                {manager.luckDelta >= 0 ? '+' : ''}
                {manager.luckDelta.toFixed(2)}W
              </div>
              <div className="text-[10px] text-slate-400">vs Expected Wins</div>
            </div>
            <div className="rounded-xl border border-[#94B3FD]/10 bg-[#101829]/70 px-2.5 py-1.5">
              <div className="font-mono-stat text-[8.5px] uppercase text-slate-400">
                {league.capabilities.isBestBall ? 'POINTS AGAINST' : 'COACHING IQ'}
              </div>
              <div className="font-display text-lg font-extrabold leading-tight text-white">
                {league.capabilities.isBestBall ? manager.paOfficial.toFixed(1) : `${manager.coachingEff.toFixed(1)}%`}
              </div>
              <div className="text-[10px] text-slate-400">
                {league.capabilities.isBestBall ? `#${manager.paRank} toughest` : `#${manager.coachingRank} Efficiency`}
              </div>
            </div>
          </div>

          <div className="mb-2.5 flex items-center gap-2.5 rounded-xl border border-[#00CEB8]/25 bg-[#101829]/80 px-2.5 py-1.5">
            <Avatar src={manager.mvp.photo} alt={manager.mvp.name} size="xs" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <PositionBadge pos={manager.mvp.pos} size="xs" />
                <span className="truncate text-xs font-bold text-white">{manager.mvp.name}</span>
              </div>
              <div className="text-[10px] text-slate-400">
                Team MVP • {manager.mvp.points} starter pts ({manager.mvp.sharePct}%)
              </div>
            </div>
          </div>

          <p
            className="border-l-2 pl-2.5 font-accent-italic text-[12.5px] leading-snug text-slate-100"
            style={{ borderColor: '#00CEB8' }}
          >
            &ldquo;{manager.copy.posterQuote}&rdquo;
          </p>
        </motion.div>

        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.14 }}
          className="flex flex-col gap-1.5"
          data-no-story-tap="true"
        >
          <button
            type="button"
            onClick={handleSharePoster}
            disabled={sharing}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#00CEB8] px-4 py-3 font-display text-sm font-extrabold text-[#0B1120] shadow-[0_10px_30px_rgba(0,206,184,0.28)] transition hover:brightness-105 active:scale-[0.98]"
          >
            {shareDone ? (
              <>
                <Check className="h-4 w-4" />
                Poster saved
              </>
            ) : sharing ? (
              <>Generating 1080×1920 poster...</>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                Save / Share wrapped poster
                <Download className="h-3.5 w-3.5 opacity-75" />
              </>
            )}
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleCopyLink}
              className="sleeper-card flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white transition hover:border-[#00CEB8]/40 active:scale-[0.98]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#00CEB8]" />
                  Link copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-300" />
                  Copy my link
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenAwards}
              className="sleeper-card flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white transition hover:border-[#00CEB8]/40 active:scale-[0.98]"
            >
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              League awards
            </button>
          </div>

          <button
            type="button"
            onClick={onSwitchManager}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            <Users className="h-3.5 w-3.5" />
            View another manager&apos;s wrapped
          </button>
        </motion.div>
      </div>
    </div>
  );
}

export function buildManagerSlides({
  onOpenRankings,
  manager,
  bundle,
  onSwitchManager,
  onOpenAwards,
  onOpenDraftRoom,
}: BuildSlidesOpts): StorySlideConfig[] {
  const { dataset } = bundle;
  const { league, managers } = dataset;
  const accent = manager.copy.accent;
  const seasonLabel = `SLEEPER ${league.season} • ${league.weeksCovered}`;

  const luckBg =
    manager.luckDelta <= -0.5 ? 'verdict-cursed' : manager.luckDelta >= 0.5 ? 'verdict-blessed' : 'verdict-even';
  const luckAmbient = manager.luckDelta <= -0.5 ? '#EF476F' : manager.luckDelta >= 0.5 ? '#00CEB8' : '#F59E0B';
  const luckColor = manager.luckDelta <= -0.5 ? '#FF7597' : manager.luckDelta >= 0.5 ? '#00CEB8' : '#FBBF24';

  const glowUpLabel = (() => {
    if (!manager.prevSeason) return `${league.season} SLEEPER SEASON`;
    if (manager.prevSeason.wasChampion) return `DEFENDING ${manager.prevSeason.season} CHAMPION`;
    if (manager.prevSeason.wasRunnerUp) return `${manager.prevSeason.season} RUNNER-UP • REVENGE TOUR`;
    const diff = manager.wins - manager.prevSeason.wins;
    if (diff >= 3) return `${manager.prevSeason.season}: ${formatRec(manager.prevSeason)}, UP ${diff} WINS`;
    return `${manager.prevSeason.season} FINISH: ${formatRec(manager.prevSeason)} (#${manager.prevSeason.rank})`;
  })();

  const featuredSuperlatives = league.superlatives.slice(0, 4);
  const shares = managers.map((t) => t.mvp.sharePct ?? 0).sort((a, b) => b - a);
  const midIdx = Math.floor(shares.length / 2);
  const medianShare = shares.length % 2 === 1 ? shares[midIdx] : (shares[midIdx - 1] + shares[midIdx]) / 2;
  const apRec = manager.allPlayTies
    ? `${manager.allPlayWins}–${manager.allPlayLosses}–${manager.allPlayTies}`
    : `${manager.allPlayWins}–${manager.allPlayLosses}`;

  const slides: StorySlideConfig[] = [
    // SLIDE 1: OPENER
    {
      id: `opener-${manager.rosterId}`,
      label: `${league.season} WRAPPED`,
      durationMs: 12000,
      ambientColor: accent,
      shareCard: {
        kind: 'stat',
        filename: `sleeper-wrapped-${manager.slug}-opener.png`,
        accent,
        kicker: `${league.season} WRAPPED • SEED #${manager.seed}`,
        title: manager.teamName,
        subtitle: `@${manager.displayName} • ${formatRec(manager)}`,
        quote: manager.copy.openerHook,
        avatar: manager.avatar,
        fallbackAvatar: manager.fallbackAvatar,
        leagueName: league.name,
        seasonLabel,
      },
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-6 pb-12 pt-24">
          <KineticBackground variant="waves" accent={accent} />

          <div className="pointer-events-none absolute right-0 top-24 select-none font-display text-[152px] font-black leading-none tracking-tighter text-white/[0.035]">
            {league.season.slice(-2)}
          </div>

          <div className="relative z-10 mt-2">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="sleeper-card inline-flex items-center gap-2 rounded-full px-3 py-1"
            >
              <SleeperWrappedMark className="h-3.5 w-3.5" />
              <span className="font-mono-stat text-[10px] font-bold uppercase tracking-[0.18em] text-[#00CEB8]">
                SLEEPER • {league.weeksCovered}
              </span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.22, type: 'spring', stiffness: 170, damping: 18 }}
              className="mt-7 flex items-center gap-4"
            >
              <Avatar src={manager.avatar} alt={manager.teamName} size="xl" ringColor={accent} />
              <div className="min-w-0">
                <span
                  className="inline-block rounded-md px-2.5 py-0.5 font-mono-stat text-[10px] font-extrabold uppercase tracking-wider text-[#0B1120]"
                  style={{ backgroundColor: accent }}
                >
                  {glowUpLabel}
                </span>
                <div className="mt-1.5 font-mono-stat text-xs text-slate-300/80">
                  @{manager.displayName}
                  {manager.coOwners.length > 0 && ` & @${manager.coOwners[0]}`}
                </div>
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.34, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 font-display text-[42px] font-extrabold leading-[0.98] tracking-tight text-white"
            >
              {manager.teamName}
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.48 }}
              className="mt-2 font-accent-italic text-xl"
              style={{ color: accent }}
            >
              Your {league.season} season recap.
            </motion.div>
          </div>

          <div className="relative flex items-end gap-1.5" aria-label="Weekly results">
            {manager.weeks.map((w, i) => (
              <div key={w.week} className="flex flex-1 flex-col items-center gap-2">
                <motion.div
                  className="w-full origin-bottom rounded-md"
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ delay: 0.3 + i * 0.05 }}
                  style={{
                    height: `${12 + Math.min(60, Math.abs(w.pts - w.oppPts)) * 0.82}px`,
                    background: w.tied ? '#cbd5e1' : w.won ? accent : '#ff6687',
                  }}
                />
                <span className="font-mono-stat text-[10px] text-white/80">{w.tied ? 'T' : w.won ? 'W' : 'L'}</span>
              </div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.36 }}
            className="sleeper-card relative z-10 rounded-[22px] p-4"
          >
            <p className="text-[14.5px] font-medium leading-relaxed text-slate-100">{manager.copy.openerHook}</p>
            <div className="mt-3 flex items-center justify-between border-t border-[#94B3FD]/14 pt-2.5 font-mono-stat text-[11px] text-slate-400">
              <span>{manager.division ? `${manager.division.toUpperCase()} DIVISION` : league.name.toUpperCase()}</span>
              <span className="font-bold text-[#00CEB8]">FINAL SEED #{manager.seed}</span>
            </div>
          </motion.div>
        </div>
      ),
    },

    // SLIDE 2: SEASON ARC
    {
      id: `journey-${manager.rosterId}`,
      label: 'SEASON ARC',
      durationMs: 16500,
      ambientColor: '#38BDF8',
      shareCard: {
        kind: 'stat',
        filename: `sleeper-wrapped-${manager.slug}-arc.png`,
        accent: '#38BDF8',
        kicker: `${league.numWeeks} WEEKS OF SCORING`,
        title: manager.teamName,
        subtitle: `${formatRec(manager)} • #${manager.pfRank} of ${league.numTeams} in scoring`,
        heroValue: manager.pfOfficial.toFixed(2),
        heroLabel: `${(manager.pfOfficial / Math.max(1, league.numWeeks)).toFixed(1)} PPG`,
        quote: manager.copy.journeyTagline,
        avatar: manager.avatar,
        fallbackAvatar: manager.fallbackAvatar,
        rows: [
          {
            label: `Season High (Wk ${manager.bestWeek.week})`,
            sub: `vs ${manager.bestWeek.oppName}`,
            value: manager.bestWeek.pts.toFixed(1),
          },
          {
            label: `Season Low (Wk ${manager.worstWeek.week})`,
            sub: `vs ${manager.worstWeek.oppName}`,
            value: manager.worstWeek.pts.toFixed(1),
          },
        ],
        leagueName: league.name,
        seasonLabel,
      },
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-5 pb-7 pt-22">
          <KineticBackground variant="cobalt" />

          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8]"
            >
              {league.numWeeks} WEEKS OF SLEEPER SCORING
            </motion.div>

            <div className="mt-2 flex items-end justify-between gap-3">
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.14, type: 'spring', stiffness: 160 }}
                className="font-display text-[66px] font-black leading-[0.88] tracking-tight text-white"
              >
                {formatRec(manager)}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.26 }}
                className="text-right"
              >
                <div className="font-display text-2xl font-extrabold text-[#00CEB8]">
                  <AnimatedNumber value={manager.pfOfficial} decimals={2} />
                </div>
                <div className="font-mono-stat text-[10px] uppercase tracking-wider text-slate-300/75">
                  POINTS FOR (#{manager.pfRank} OF {league.numTeams})
                </div>
              </motion.div>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.34 }}
              className="mt-3 text-sm font-medium leading-snug text-slate-200/90"
            >
              {manager.copy.journeyTagline}
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.42 }}
            className="relative z-10"
          >
            <WeeklyTrajectoryChart
              manager={manager}
              average={league.totals.totalPoints / Math.max(1, managers.length) / Math.max(1, manager.weeks.length)}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.58 }}
            className="relative z-10 grid grid-cols-2 gap-2.5"
          >
            <div className="sleeper-card rounded-2xl border-[#00CEB8]/30 p-3">
              <div className="font-mono-stat text-[9px] font-bold uppercase tracking-wider text-[#00CEB8]">
                SEASON HIGH • WK {manager.bestWeek.week}
              </div>
              <div className="mt-0.5 font-display text-2xl font-extrabold text-white">
                {manager.bestWeek.pts.toFixed(1)}
              </div>
              <div className="truncate text-[11px] text-slate-300/75">
                vs {manager.bestWeek.oppName} ({manager.bestWeek.oppPts.toFixed(1)})
              </div>
            </div>

            <div className="sleeper-card rounded-2xl border-[#FF5A79]/30 p-3">
              <div className="font-mono-stat text-[9px] font-bold uppercase tracking-wider text-[#FF7597]">
                SEASON LOW • WK {manager.worstWeek.week}
              </div>
              <div className="mt-0.5 font-display text-2xl font-extrabold text-white">
                {manager.worstWeek.pts.toFixed(1)}
              </div>
              <div className="truncate text-[11px] text-slate-300/75">
                vs {manager.worstWeek.oppName} ({manager.worstWeek.oppPts.toFixed(1)})
              </div>
            </div>
          </motion.div>
        </div>
      ),
    },

    // SLIDE 3: LUCK CHECK
    {
      id: `luck-${manager.rosterId}`,
      label: 'LUCK CHECK',
      durationMs: 17500,
      ambientColor: luckAmbient,
      shareCard: {
        kind: 'stat',
        filename: `sleeper-wrapped-${manager.slug}-luck.png`,
        accent: luckColor,
        kicker: 'SCHEDULE REALITY CHECK',
        title: manager.teamName,
        subtitle: `Actual ${formatRec(manager)} vs Expected ${manager.expectedWins.toFixed(1)} wins`,
        heroValue: `${manager.luckDelta >= 0 ? '+' : ''}${manager.luckDelta.toFixed(2)}W`,
        heroLabel: `ALL-PLAY ${apRec}`,
        quote: manager.copy.luckVerdict,
        avatar: manager.avatar,
        fallbackAvatar: manager.fallbackAvatar,
        leagueName: league.name,
        seasonLabel,
      },
      render: () => {
        const verdictBadge =
          manager.luckDelta <= -1.0
            ? 'STATISTICALLY CURSED'
            : manager.luckDelta <= -0.35
              ? 'SLIGHTLY ROBBED'
              : manager.luckDelta >= 1.0
                ? 'CERTIFIED HORSESHOE'
                : manager.luckDelta >= 0.4
                  ? 'FAVORED BY SCHEDULE'
                  : 'PURE MERITOCRACY';

        return (
          <div className="relative flex h-full w-full flex-col justify-between px-6 pb-8 pt-22">
            <KineticBackground variant={luckBg} />

            <div className="relative z-10">
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-block rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono-stat text-[10px] font-bold uppercase tracking-[0.18em]"
                style={{ color: luckColor }}
              >
                {verdictBadge}
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14 }}
                className="mt-3 font-display text-[32px] font-extrabold leading-[1.04] text-white"
              >
                Were you actually good, or just lucky?
              </motion.h2>
            </div>

            <motion.div
              initial={{ scale: 0.82, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.28, type: 'spring', stiffness: 155, damping: 16 }}
              className="sleeper-card relative z-10 rounded-[24px] p-5 text-center"
            >
              <div className="font-mono-stat text-[10px] uppercase tracking-[0.2em] text-slate-400">
                WINS ABOVE OR BELOW EXPECTED
              </div>
              <div className="mt-1 font-display text-[64px] font-black leading-none tracking-tight" style={{ color: luckColor }}>
                <AnimatedNumber
                  value={manager.luckDelta}
                  decimals={2}
                  prefix={manager.luckDelta >= 0 ? '+' : ''}
                  suffix="W"
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#94B3FD]/14 pt-3.5 text-left">
                <div className="rounded-xl bg-[#101829]/80 p-2.5">
                  <div className="font-mono-stat text-[9px] uppercase text-slate-400">ACTUAL RECORD</div>
                  <div className="font-display text-2xl font-extrabold text-white">{formatRec(manager)}</div>
                  <div className="text-[10px] text-slate-400">
                    PA: {manager.paOfficial.toFixed(1)} (#{manager.paRank} hardest)
                  </div>
                </div>
                <div className="rounded-xl bg-[#101829]/80 p-2.5">
                  <div className="font-mono-stat text-[9px] uppercase text-slate-400">ALL-PLAY RECORD</div>
                  <div className="font-display text-2xl font-extrabold text-white">{apRec}</div>
                  <div className="text-[10px] text-slate-400">Expected: {manager.expectedWins.toFixed(1)} wins</div>
                </div>
              </div>
              <LuckContext team={manager} dataset={dataset} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="sleeper-card relative z-10 rounded-2xl p-4"
            >
              <p className="text-[14px] font-medium leading-relaxed text-slate-100">{manager.copy.luckVerdict}</p>
            </motion.div>
          </div>
        );
      },
    },
  ];

  const schedSlide = scheduleScene(manager, bundle);
  if (schedSlide) slides.push(schedSlide);

  // SLIDE 4: TEAM MVP
  slides.push({
    id: `mvp-${manager.rosterId}`,
    label: 'TEAM MVP',
    durationMs: 15000,
    ambientColor: '#00CEB8',
    shareCard: {
      kind: 'stat',
      filename: `sleeper-wrapped-${manager.slug}-mvp.png`,
      accent: '#00CEB8',
      kicker: `${league.season} TEAM MVP`,
      title: manager.mvp.name,
      subtitle: `${manager.teamName} • ${manager.mvp.pos} • ${manager.mvp.games} starts`,
      heroValue: `${manager.mvp.points}`,
      heroLabel: `STARTER PTS (${manager.mvp.sharePct}% OF TEAM)`,
      avatar: manager.mvp.photo,
      rows: [
        ...manager.supportingCast.map((p) => ({
          label: p.name,
          sub: `${p.pos} • ${p.games} starts`,
          value: `${p.points} pts`,
        })),
        {
          label: `Best game: ${manager.bestPlayerGame.name}`,
          sub: `Week ${manager.bestPlayerGame.week}`,
          value: `${manager.bestPlayerGame.points?.toFixed(2)} pts`,
        },
      ],
      leagueName: league.name,
      seasonLabel,
    },
    render: () => (
      <div className="relative flex h-full w-full flex-col justify-between px-6 pb-7 pt-22">
        <KineticBackground variant="emerald" />

        <div className="relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.22em] text-[#00CEB8]"
          >
            YOUR {league.season} TEAM MVP
          </motion.div>

          <motion.div
            initial={{ scale: 0.72, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.16, type: 'spring', stiffness: 160, damping: 16 }}
            className="mx-auto mt-4 flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-tr from-[#00CEB8] via-[#38BDF8] to-amber-300 p-1 shadow-[0_0_50px_rgba(0,206,184,0.35)]"
          >
            <div className="h-full w-full overflow-hidden rounded-full bg-[#101829]">
              <Avatar src={manager.mvp.photo} alt={manager.mvp.name} size="xl" className="!size-full" />
            </div>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="mt-3.5 font-display text-[36px] font-extrabold leading-[0.98] tracking-tight text-white"
          >
            {manager.mvp.name}
          </motion.h2>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.36 }}
            className="mt-2 flex items-center justify-center gap-2 font-mono-stat text-xs text-slate-300"
          >
            <PositionBadge pos={manager.mvp.pos} size="sm" />
            <span>
              {manager.mvp.team} • {manager.mvp.games} STARTS
            </span>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.44 }}
          className="sleeper-card relative z-10 rounded-[22px] p-4"
        >
          <div className="flex items-baseline justify-between">
            <div>
              <div className="font-display text-5xl font-black leading-none text-[#00CEB8]">
                <AnimatedNumber value={manager.mvp.points || 0} decimals={1} />
              </div>
              <div className="mt-1 font-mono-stat text-[10px] uppercase tracking-wider text-slate-400">
                STARTER PTS ({manager.mvp.ppg} PPG)
              </div>
            </div>
            <div className="text-right">
              <div className="font-display text-3xl font-extrabold text-white">{manager.mvp.sharePct}%</div>
              <div className="font-mono-stat text-[9px] uppercase text-slate-400">OF YOUR OFFENSE</div>
            </div>
          </div>

          <div className="mt-3 text-xs text-slate-300">
            Share of team points{' '}
            <b className="text-white">
              #{shares.indexOf(manager.mvp.sharePct ?? 0) + 1} of {league.numTeams} MVPs
            </b>{' '}
            • Median {medianShare.toFixed(1)}%
          </div>
          <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[#94B3FD]/14 pt-3">
            {manager.supportingCast.map((p) => (
              <div key={p.id} className="flex items-center gap-2 rounded-xl bg-[#101829]/75 px-2.5 py-1.5">
                <Avatar src={p.photo} alt={p.name} size="xs" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <PositionBadge pos={p.pos} size="xs" />
                    <span className="truncate text-[11px] font-bold text-white">{p.name.split(' ').slice(-1)[0]}</span>
                  </div>
                  <div className="font-mono-stat text-[10px] text-[#00CEB8]">{p.points} pts</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.34 }}
          className="relative z-10 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#00CEB8] to-[#38BDF8] px-4 py-3 text-[#0B1120] shadow-lg"
        >
          <Avatar src={manager.bestPlayerGame.photo} alt={manager.bestPlayerGame.name} size="sm" ringColor="#0B1120" />
          <div className="min-w-0 flex-1">
            <div className="font-mono-stat text-[9px] font-bold uppercase tracking-wider text-[#0B1120]/75">
              HIGHEST SINGLE GAME • WEEK {manager.bestPlayerGame.week}
            </div>
            <div className="font-display text-base font-extrabold leading-tight">
              {manager.bestPlayerGame.name}, {manager.bestPlayerGame.points?.toFixed(2)} pts
            </div>
          </div>
        </motion.div>
      </div>
    ),
  });

  // SLIDE 5: COACHING IQ (skip for Best Ball)
  if (!league.capabilities.isBestBall && manager.worstSwap) {
    const sw = manager.worstSwap;
    slides.push({
      id: `coaching-${manager.rosterId}`,
      label: 'COACHING IQ',
      durationMs: 17500,
      ambientColor: '#F59E0B',
      shareCard: {
        kind: 'stat',
        filename: `sleeper-wrapped-${manager.slug}-coaching.png`,
        accent: '#F59E0B',
        kicker: 'START / SIT ACCURACY',
        title: manager.teamName,
        subtitle: `#${manager.coachingRank} of ${league.numTeams} • ${manager.benchLeft.toFixed(1)} pts left on bench`,
        heroValue: `${manager.coachingEff.toFixed(1)}%`,
        heroLabel: 'LINEUP EFFICIENCY',
        quote: manager.copy.coachingNote,
        avatar: manager.avatar,
        fallbackAvatar: manager.fallbackAvatar,
        rows: [
          { label: `Started: ${sw.started.name}`, sub: `Week ${sw.week}`, value: `${sw.started.points?.toFixed(1)} pts` },
          { label: `Benched: ${sw.benched.name}`, sub: `Week ${sw.week}`, value: `${sw.benched.points?.toFixed(1)} pts` },
        ],
        leagueName: league.name,
        seasonLabel,
      },
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-5 pb-7 pt-22">
          <KineticBackground variant="playbook" />

          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300"
            >
              START / SIT LINEUP ACCURACY
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="mt-1.5 font-display text-[32px] font-extrabold leading-[1.02] text-white"
            >
              {manager.coachingRank <= 3
                ? 'Sharp lineup setting.'
                : manager.coachingRank >= league.numTeams - 2
                  ? 'Your bench deserves an apology.'
                  : 'Hits and misses on the bench.'}
            </motion.h2>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.24 }}
            className="sleeper-card relative z-10 flex items-center gap-4 rounded-[22px] p-4"
          >
            <CoachingGauge efficiency={manager.coachingEff} rank={manager.coachingRank} numTeams={league.numTeams} />
            <div className="min-w-0 flex-1">
              <div className="font-mono-stat text-[10px] uppercase tracking-wider text-slate-400">
                POINTS LEFT ON BENCH
              </div>
              <div className="font-display text-4xl font-black leading-none text-white">
                <AnimatedNumber value={manager.benchLeft} decimals={1} />
              </div>
              <div className="mt-1.5 text-xs text-slate-300">
                Max PF: <span className="font-mono-stat font-bold text-[#00CEB8]">{manager.optPf.toFixed(1)}</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                League average {(league.totals.totalBenchLeft / Math.max(1, managers.length)).toFixed(1)}
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.42 }}
            className="sleeper-card relative z-10 rounded-[22px] p-4 shadow-xl"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="font-mono-stat text-[10px] font-bold uppercase tracking-wider text-amber-300">
                WEEK {sw.week} LINEUP REGRET
              </span>
              {sw.costWin ? (
                <span className="rounded-full bg-[#EF476F] px-2.5 py-0.5 font-mono-stat text-[9px] font-extrabold uppercase tracking-wider text-white">
                  COST YOU THE WIN
                </span>
              ) : (
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono-stat text-[9px] font-bold uppercase tracking-wider text-slate-200">
                  -{sw.gain.toFixed(1)} PT SWING
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2.5 rounded-xl border border-[#EF476F]/30 bg-[#EF476F]/10 px-3 py-2">
                <PositionBadge pos={sw.started.pos} size="sm" />
                <Avatar src={sw.started.photo} alt={sw.started.name} size="xs" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-white">{sw.started.name}</div>
                  <div className="font-mono-stat text-[9px] uppercase text-[#FF7597]">STARTED IN LINEUP</div>
                </div>
                <div className="font-mono-stat text-base font-extrabold text-[#FF7597]">
                  {sw.started.points?.toFixed(1)}
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-[#00CEB8]/35 bg-[#00CEB8]/10 px-3 py-2">
                <PositionBadge pos="BN" size="sm" />
                <Avatar src={sw.benched.photo} alt={sw.benched.name} size="xs" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-white">{sw.benched.name}</div>
                  <div className="font-mono-stat text-[9px] uppercase text-[#00CEB8]">SAT ON BENCH ({sw.benched.pos})</div>
                </div>
                <div className="font-mono-stat text-base font-extrabold text-[#00CEB8]">
                  {sw.benched.points?.toFixed(1)}
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-300">{manager.copy.coachingNote}</p>
          </motion.div>
        </div>
      ),
    });
  }

  // SLIDE 6: FRONT OFFICE
  if (!league.capabilities.isBestBall || manager.moves > 0) {
    slides.push({
      id: `frontoffice-${manager.rosterId}`,
      label: 'ACTIVITY',
      durationMs: 17500,
      ambientColor: '#6366F1',
      shareCard: {
        kind: 'stat',
        filename: `sleeper-wrapped-${manager.slug}-activity.png`,
        accent: '#6366F1',
        kicker: 'FRONT OFFICE',
        title: manager.copy.frontOfficeHeadline,
        subtitle: manager.teamName,
        quote: manager.copy.frontOfficeRoast,
        avatar: manager.avatar,
        fallbackAvatar: manager.fallbackAvatar,
        rows: [
          { label: 'Roster moves', value: String(manager.moves) },
          ...(league.capabilities.hasTrades ? [{ label: 'Completed trades', value: String(manager.trades) }] : []),
          { label: 'Failed waiver claims', value: String(manager.failedWaivers) },
          ...(league.capabilities.hasFaab ? [{ label: 'FAAB spent', value: `$${manager.faabUsed}` }] : []),
        ],
        leagueName: league.name,
        seasonLabel,
      },
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-5 pb-7 pt-22">
          <KineticBackground variant="frontoffice" />

          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.2em] text-[#00CEB8]"
            >
              FRONT OFFICE • YOU VS. THE LEAGUE
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="mt-1.5 font-display text-[29px] font-extrabold leading-[1.06] text-white"
            >
              {manager.copy.frontOfficeHeadline}
            </motion.h2>
          </div>

          <Activity team={manager} dataset={dataset} />

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.38 }}
            className="sleeper-card relative z-10 flex flex-col gap-2.5 rounded-[22px] p-4"
          >
            {manager.toxicEx && (
              <div className="flex items-center gap-2.5 rounded-xl border border-[#FF5A79]/30 bg-[#FF5A79]/12 px-3 py-2">
                <Repeat2 className="h-4 w-4 shrink-0 text-[#FF7597]" />
                <div className="min-w-0 flex-1 text-xs text-rose-100">
                  <span className="font-bold text-[#FF7597]">Repeat pickup:</span> Added and dropped{' '}
                  <span className="font-bold text-white">{manager.toxicEx.name}</span>{' '}
                  <span className="font-mono-stat font-bold text-[#FF7597]">{manager.toxicEx.adds}×</span>
                </div>
              </div>
            )}

            <p className="pt-1 text-xs leading-relaxed text-slate-200/90">{manager.copy.frontOfficeRoast}</p>
          </motion.div>
        </div>
      ),
    });
  }

  // WAIVER WIRE SLIDE
  const wSlide = waiverSlide(manager, bundle, dataset);
  if (wSlide) slides.push(wSlide);

  // PERSONAL TRADE REPLAYS
  slides.push(...personalDeals(manager, bundle));

  // HEAD-TO-HEAD RIVALRIES
  if (manager.nemesis && manager.victim) {
    const nem = manager.nemesis;
    const vic = manager.victim;
    slides.push({
      id: `rivals-${manager.rosterId}`,
      label: 'HEAD-TO-HEAD',
      durationMs: 15000,
      ambientColor: '#EF476F',
      shareCard: {
        kind: 'stat',
        filename: `sleeper-wrapped-${manager.slug}-rivals.png`,
        accent: '#EF476F',
        kicker: 'MATCHUP RECEIPTS',
        title: 'Nemesis & Favorite Victim',
        subtitle: manager.teamName,
        quote: manager.copy.rivalNote,
        avatar: manager.avatar,
        fallbackAvatar: manager.fallbackAvatar,
        rows: [
          { label: `Nemesis: ${nem.teamName}`, sub: `@${nem.displayName}`, value: `${nem.record} (${nem.margin > 0 ? '+' : ''}${nem.margin})` },
          { label: `Victim: ${vic.teamName}`, sub: `@${vic.displayName}`, value: `${vic.record} (${vic.margin > 0 ? '+' : ''}${vic.margin})` },
        ],
        leagueName: league.name,
        seasonLabel,
      },
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-5 pb-7 pt-22">
          <KineticBackground variant="rivals" />

          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-1.5 font-mono-stat text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF7597]"
            >
              <Swords className="h-3.5 w-3.5" />
              MATCHUP RECEIPTS
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="mt-1.5 font-display text-[34px] font-extrabold leading-[1.02] text-white"
            >
              Who owned you.
              <br />
              <span className="font-accent-italic text-[#00CEB8]">And who you owned.</span>
            </motion.h2>
          </div>

          <div className="relative z-10 flex flex-col gap-3">
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25, type: 'spring', stiffness: 150 }}
              className="sleeper-card rounded-[22px] border-[#FF5A79]/35 p-4"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#FF7597]">
                  <HeartCrack className="h-3.5 w-3.5" />
                  YOUR NEMESIS
                </span>
                <span className="rounded-full bg-[#EF476F]/25 px-2.5 py-0.5 font-mono-stat text-[11px] font-bold text-[#FF7597]">
                  {nem.record} ({nem.margin > 0 ? '+' : ''}
                  {nem.margin})
                </span>
              </div>
              <div className="flex items-center gap-3.5">
                <Avatar src={nem.avatar} alt={nem.teamName} size="md" ringColor="#FF5A79" />
                <div className="min-w-0">
                  <div className="truncate font-display text-xl font-extrabold text-white">{nem.teamName}</div>
                  <div className="text-xs text-slate-400">@{nem.displayName}</div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4, type: 'spring', stiffness: 150 }}
              className="sleeper-card rounded-[22px] border-[#00CEB8]/35 p-4"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#00CEB8]">
                  <Trophy className="h-3.5 w-3.5" />
                  FAVORITE VICTIM
                </span>
                <span className="rounded-full bg-[#00CEB8]/20 px-2.5 py-0.5 font-mono-stat text-[11px] font-bold text-[#00CEB8]">
                  {vic.record} ({vic.margin > 0 ? '+' : ''}
                  {vic.margin})
                </span>
              </div>
              <div className="flex items-center gap-3.5">
                <Avatar src={vic.avatar} alt={vic.teamName} size="md" ringColor="#00CEB8" />
                <div className="min-w-0">
                  <div className="truncate font-display text-xl font-extrabold text-white">{vic.teamName}</div>
                  <div className="text-xs text-slate-400">@{vic.displayName}</div>
                </div>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.56 }}
            className="sleeper-card relative z-10 rounded-2xl p-3.5"
          >
            <p className="text-[13px] leading-relaxed text-slate-200">{manager.copy.rivalNote}</p>
          </motion.div>
        </div>
      ),
    });
  }

  // LEAGUE CHAOS
  if (featuredSuperlatives.length) {
    slides.push({
      id: `league-chaos-${manager.rosterId}`,
      label: 'LEAGUE CHAOS',
      durationMs: 18500,
      lightChrome: true,
      ambientColor: '#EEF4FB',
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-5 pb-6 pt-22 text-[#0E1628]">
          <KineticBackground variant="cream" />

          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-mono-stat text-[10px] font-bold uppercase tracking-[0.22em] text-[#009988]"
            >
              MEANWHILE IN {league.name.toUpperCase()}
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-1 font-display text-[32px] font-extrabold leading-[0.98] tracking-tight text-[#0E1628]"
            >
              Four moments from {league.season}.
            </motion.h2>
          </div>

          <div className="relative z-10 flex flex-col gap-2.5">
            {featuredSuperlatives.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 + idx * 0.1 }}
                className="flex items-center gap-3 rounded-2xl border border-[#0E1628]/10 bg-white/92 p-3 shadow-sm"
              >
                <Avatar src={item.avatar} alt={item.winner} size="sm" ringColor={item.color} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-stat text-[9px] font-bold uppercase tracking-wider text-slate-500">
                      {item.eyebrow}
                    </span>
                    <span
                      className="rounded-md px-1.5 py-0.5 font-mono-stat text-[10px] font-bold text-[#0E1628]"
                      style={{ backgroundColor: `${item.color}38` }}
                    >
                      {item.stat}
                    </span>
                  </div>
                  <div className="truncate font-display text-[14px] font-extrabold text-[#0E1628]">{item.title}</div>
                  <div className="truncate text-[11px] text-slate-600">
                    {item.winner} • {item.substat}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.34 }}
            className="relative z-10 flex items-center justify-between rounded-2xl bg-[#101829] px-4 py-3 text-white shadow-md"
          >
            <div>
              <div className="font-mono-stat text-[9px] uppercase tracking-wider text-[#00CEB8]">
                {league.season} LEAGUE TOTALS
              </div>
              <div className="text-xs font-semibold text-slate-200">
                {league.totals.totalPoints.toLocaleString()} pts • {league.totals.totalTrades} trades •{' '}
                {league.totals.totalFailedWaivers} failed claims
              </div>
            </div>
            <button
              type="button"
              data-no-story-tap="true"
              onClick={onOpenAwards}
              className="shrink-0 rounded-xl bg-[#00CEB8] px-2.5 py-1.5 font-display text-[11px] font-extrabold text-[#0B1120]"
            >
              All awards
            </button>
          </motion.div>
        </div>
      ),
    });
  }

  // ALL-PLAY SPREAD
  slides.push({
    id: `chaos-${manager.rosterId}`,
    label: 'ALL-PLAY RANKINGS',
    durationMs: 18500,
    lightChrome: true,
    ambientColor: '#EEF4FB',
    render: () => (
      <div className="relative flex h-full w-full flex-col justify-between px-5 text-[#0E1628]">
        <KineticBackground variant="cream" />
        <LeagueSpread teams={managers} team={manager} onOpenRankings={onOpenRankings} />
      </div>
    ),
  });

  // DRAFT REPLAY (only when online full draft exists)
  const dSlide = draftScene(manager, bundle.draft, dataset, onOpenDraftRoom);
  if (dSlide) slides.push(dSlide);

  // ARCHETYPE REVEAL
  slides.push({
    id: `archetype-${manager.rosterId}`,
    label: 'YOUR ARCHETYPE',
    durationMs: 17000,
    ambientColor: accent,
    shareCard: {
      kind: 'poster',
      filename: `sleeper-${league.season}-wrapped-${manager.slug}.png`,
      accent,
      kicker: `${league.season} ARCHETYPE`,
      title: manager.copy.archetype,
      leagueName: league.name,
      seasonLabel,
      manager,
      dataset,
    },
    render: () => (
      <div className="relative flex h-full w-full flex-col justify-between px-6 pb-7 pt-22">
        <KineticBackground variant="archetype" accent={accent} />
        <ArchetypeConfetti color={accent} />

        <div className="relative z-10 flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-mono-stat text-[10px] font-bold uppercase tracking-[0.24em] text-slate-400"
          >
            YOUR OFFICIAL {league.season} SLEEPER PERSONA
          </motion.div>

          <motion.div
            initial={{ scale: 0.72, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.12, type: 'spring', stiffness: 170, damping: 16 }}
            className="mt-4 flex items-center justify-center rounded-full p-1"
            style={{
              background: `linear-gradient(135deg, ${accent}, #38BDF8)`,
              boxShadow: `0 0 55px ${accent}4D`,
            }}
          >
            <Avatar src={manager.avatar} alt={manager.teamName} size="lg" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-3.5 rounded-full px-3 py-1 font-mono-stat text-[10px] font-extrabold uppercase tracking-wider text-[#0B1120]"
            style={{ backgroundColor: accent }}
          >
            {manager.copy.archetypeBadge}
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.26, duration: 0.42 }}
            className="mt-3 font-display text-[38px] font-black leading-[0.98] tracking-tight text-white"
          >
            {manager.copy.archetype}
          </motion.h2>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.34 }}
          className="relative z-10 flex flex-wrap justify-center gap-1.5"
        >
          {manager.copy.traits.map((trait) => (
            <span key={trait} className="sleeper-card rounded-full px-3 py-1 text-[11px] font-semibold text-slate-100">
              {trait}
            </span>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="relative z-10 flex flex-col gap-2.5"
        >
          <div className="sleeper-card rounded-[20px] p-4">
            <p className="text-[13.5px] leading-relaxed text-slate-100">{manager.copy.archetypeDesc}</p>
          </div>

          <div className="flex items-center gap-2.5 rounded-2xl border border-[#00CEB8]/25 bg-[#101829]/85 px-3.5 py-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#00CEB8]" />
            <div className="min-w-0 flex-1 text-[11.5px] leading-snug text-slate-300">
              <span className="font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#00CEB8]">
                AFTER WEEK {league.numWeeks} ·{' '}
              </span>
              {manager.copy.finaleStakes}
            </div>
          </div>
        </motion.div>
      </div>
    ),
  });

  // FINALE POSTER
  slides.push({
    id: `poster-${manager.rosterId}`,
    label: 'SHARE WRAPPED',
    durationMs: null,
    ambientColor: accent,
    shareCard: {
      kind: 'poster',
      filename: `sleeper-${league.season}-wrapped-${manager.slug}.png`,
      accent,
      kicker: `${league.season} WRAPPED`,
      title: manager.teamName,
      leagueName: league.name,
      seasonLabel,
      manager,
      dataset,
    },
    render: () => (
      <FinalePosterSlide
        manager={manager}
        dataset={dataset}
        onSwitchManager={onSwitchManager}
        onOpenAwards={onOpenAwards}
      />
    ),
  });

  return slides;
}
