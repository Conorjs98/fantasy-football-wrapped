import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Check,
  Copy,
  Download,
  HeartCrack,
  LayoutGrid,
  Repeat2,
  Share2,
  ShieldAlert,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { LeagueDataset, ManagerData, WrappedBundle } from '../types';
import type { StorySlideConfig } from './StoryEngine';
import { KineticBackground } from './KineticBackground';
import { Avatar } from './Avatar';
import { AnimatedNumber } from './AnimatedNumber';
import { PositionBadge } from './PositionBadge';
import { LuckContext } from './PeerRanks';
import { waiverSlide } from './WaiverSlide';
import { trackEvent } from '../utils/metrics';
import { Activity } from './Activity';
import { personalDeals } from './TradeDesk';
import { LeagueSpread } from './LeagueLab';
import { draftScene } from './DraftRoom';
import { scheduleScene } from './Multiverse';
import { StudioCardPreview } from './CardStudio';
import {
  renderStudioCardBlob,
  STUDIO_THEMES,
  type StudioCardAspect,
  type StudioCardStyle,
} from '../utils/studioCardCanvas';

interface BuildSlidesOpts {
  manager: ManagerData;
  bundle: WrappedBundle;
  onSwitchManager: () => void;
  onOpenProfile: () => void;
  onOpenRankings: () => void;
  onOpenAwards: () => void;
  onOpenDraftRoom: (rosterId: number) => void;
}

function formatRec(m: { wins: number; losses: number; ties?: number }) {
  return m.ties ? `${m.wins}-${m.losses}-${m.ties}` : `${m.wins}-${m.losses}`;
}

function ArchetypeConfetti({ color }: { color: string }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        confetti({
          particleCount: 44,
          spread: 68,
          origin: { y: 0.4 },
          colors: [color, '#00CEB8', '#38BDF8', '#0B1221'],
          disableForReducedMotion: true,
        });
      } catch {
        // ignore
      }
    }, 240);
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

function WeeklyReplayBar({ manager }: { manager: ManagerData }) {
  const [chosen, select] = useState<number | null>(null);
  const game = chosen !== null ? manager.weeks[chosen] : null;

  return (
    <div className="relative z-10" data-no-story-tap="true">
      <div className="mb-1.5 flex items-center justify-between font-mono-stat text-[9.5px] font-bold uppercase text-[#0B1221]/70">
        <span>TAP ANY WEEK TO REPLAY</span>
        <span>{formatRec(manager)}</span>
      </div>
      <div className="flex gap-1">
        {manager.weeks.map((w, idx) => (
          <button
            key={w.week}
            type="button"
            aria-label={`Replay Week ${w.week}`}
            aria-pressed={chosen === idx}
            onClick={() => select(chosen === idx ? null : idx)}
            className={`flex h-7 flex-1 items-center justify-center rounded-[6px] border border-[#0B1221] font-mono-stat text-[9px] font-black transition aria-pressed:ring-2 aria-pressed:ring-white ${
              w.tied
                ? 'bg-[#EEF4FB] text-[#0B1221]'
                : w.won
                  ? 'bg-[#0B1221] text-[#00CEB8]'
                  : 'bg-[#0B1221]/18 text-[#0B1221]'
            }`}
          >
            {w.tied ? 'T' : w.won ? 'W' : 'L'}
          </button>
        ))}
      </div>
      {game && (
        <div
          aria-live="polite"
          className="mt-2 flex items-center justify-between gap-2 rounded-xl border-2 border-[#0B1221] bg-[#EEF4FB] px-3 py-1.5 text-xs font-extrabold text-[#0B1221]"
        >
          <span className="truncate">
            Wk {game.week} vs {game.oppTeam}
          </span>
          <span className="shrink-0 font-mono-stat">
            {game.pts.toFixed(1)} - {game.oppPts.toFixed(1)}
          </span>
        </div>
      )}
    </div>
  );
}

const STUDIO_STYLES: StudioCardStyle[] = ['bento', 'poster', 'headline', 'og'];

function FinaleCardStudioSlide({
  manager,
  dataset,
  onSwitchManager,
  onOpenProfile,
  onOpenAwards,
}: {
  manager: ManagerData;
  dataset: LeagueDataset;
  onSwitchManager: () => void;
  onOpenProfile: () => void;
  onOpenAwards: () => void;
}) {
  const { league } = dataset;
  const [style, setStyle] = useState<StudioCardStyle>('bento');
  const [themeIdx, setThemeIdx] = useState<Record<StudioCardStyle, number>>({
    bento: 0,
    poster: 0,
    headline: 0,
    og: 0,
  });
  const [sheet, setSheet] = useState<'share' | 'save' | null>(null);
  const [aspect, setAspect] = useState<StudioCardAspect>('wide');
  const [saving, setSaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const profileUrl = `${window.location.origin}${window.location.pathname}?league=${league.id}&team=${manager.slug}&view=profile`;
  const luckStr = `${manager.luckDelta >= 0 ? '+' : ''}${manager.luckDelta.toFixed(1)}W`;
  const tweetText = encodeURIComponent(
    `My ${league.season} Sleeper Wrapped: ${manager.teamName} (${formatRec(manager)}, ${manager.pfOfficial.toFixed(1)} pts, ${luckStr} luck, ${manager.copy.archetype}).`
  );

  async function handleDownload(targetAspect: StudioCardAspect) {
    setSaving(true);
    try {
      const blob = await renderStudioCardBlob(manager, dataset, style, themeIdx[style], targetAspect);
      const filename = `sleeper-${league.season}-${manager.slug}-${style}-${targetAspect}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      if (
        targetAspect === 'story' &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `${manager.teamName} · ${league.season} Sleeper Wrapped`,
          text: `${manager.teamName} (${formatRec(manager)}) · ${manager.copy.archetype}`,
          files: [file],
        });
        trackEvent({
          event: 'card_exported',
          leagueId: league.id,
          season: league.season,
          detail: 'poster_share',
          format: `${style}:${targetAspect}`,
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
        trackEvent({
          event: 'card_exported',
          leagueId: league.id,
          season: league.season,
          detail: 'poster_save',
          format: `${style}:${targetAspect}`,
        });
      }
      setSheet(null);
    } catch {
      // user cancelled
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // ignore
    }
  }

  const themes = STUDIO_THEMES[style];

  return (
    <div
      className="pb-safe no-scrollbar relative flex h-full w-full flex-col justify-between overflow-y-auto px-4 pt-[76px] text-[#F4F7FC]"
      data-no-story-tap="true"
    >
      <KineticBackground variant="poster" />

      <div className="relative z-10 flex flex-1 flex-col justify-between gap-2.5 py-0.5">
        <div className="my-auto">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#00CEB8]">
              PICK STYLE &amp; COLOR
            </span>
            <span className="font-mono-stat text-[10px] font-bold uppercase text-[#8FA5CA]">
              {themes[themeIdx[style]].name}
            </span>
          </div>

          <StudioCardPreview
            manager={manager}
            dataset={dataset}
            style={style}
            themeIdx={themeIdx[style]}
            compact
          />

          {/* 4 Style Pills */}
          <div className="mt-3 flex items-center justify-center gap-1.5">
            {STUDIO_STYLES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStyle(st)}
                className={`rounded-full px-3 py-1 font-mono-stat text-[10px] font-extrabold uppercase transition ${
                  style === st
                    ? 'bg-[#00CEB8] text-[#0B1221]'
                    : 'border border-[#26395E] bg-[#141F35] text-[#9EB3D6] hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* 5 Color Swatches */}
          <div className="mt-2.5 flex items-center justify-center gap-2.5">
            {themes.map((th, i) => (
              <button
                key={th.name}
                type="button"
                title={th.name}
                aria-label={`Color theme ${th.name}`}
                onClick={() => setThemeIdx((prev) => ({ ...prev, [style]: i }))}
                className={`h-6 w-6 rounded-full border-2 transition ${
                  themeIdx[style] === i ? 'scale-110 border-[#00CEB8]' : 'border-white/30'
                }`}
                style={{ backgroundColor: th.swatch }}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSheet('share')}
              className="flex h-11 items-center justify-center gap-1.5 rounded-full border-2 border-[#0B1221] bg-[#00CEB8] font-display text-xs font-black uppercase text-[#0B1221] transition hover:brightness-105"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share on X
            </button>
            <button
              type="button"
              onClick={() => setSheet('save')}
              className="flex h-11 items-center justify-center gap-1.5 rounded-full border-2 border-[#26395E] bg-[#141F35] font-display text-xs font-black uppercase text-white transition hover:border-[#00CEB8]"
            >
              <Download className="h-3.5 w-3.5 text-[#00CEB8]" />
              Save Image
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex items-center justify-center gap-1.5 rounded-full border border-[#26395E] bg-[#141F35] py-2 font-mono-stat text-[10.5px] font-bold uppercase text-[#00CEB8] transition hover:border-[#00CEB8]"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Profile &amp; Cards
            </button>
            <button
              type="button"
              onClick={onOpenAwards}
              className="flex items-center justify-center gap-1.5 rounded-full border border-[#26395E] bg-[#141F35] py-2 font-mono-stat text-[10.5px] font-bold uppercase text-white transition hover:border-[#FFD166]"
            >
              <Trophy className="h-3.5 w-3.5 text-[#FFD166]" />
              League awards
            </button>
          </div>

          <button
            type="button"
            onClick={onSwitchManager}
            className="flex w-full items-center justify-center gap-1.5 py-1 font-mono-stat text-[10.5px] font-bold uppercase text-[#8FA5CA] transition hover:text-white"
          >
            <Users className="h-3.5 w-3.5" />
            Switch manager
          </button>
        </div>
      </div>

      {/* Share / Save Ice Bottom Sheet */}
      {sheet && (
        <div
          className="absolute inset-0 z-50 flex items-end bg-[#040812]/80"
          onClick={() => setSheet(null)}
        >
          <div
            className="w-full rounded-t-[26px] border-t-4 border-[#00CEB8] bg-[#EEF4FB] p-5 text-[#0B1221]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display-wide text-lg">
                {sheet === 'share' ? 'Share your Wrapped' : 'Save image'}
              </span>
              <button
                type="button"
                aria-label="Close sheet"
                onClick={() => setSheet(null)}
                className="rounded-full border border-[#0B1221]/20 p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {sheet === 'share' ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`https://x.com/intent/tweet?text=${tweetText}&url=${encodeURIComponent(profileUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-11 items-center justify-center rounded-full bg-[#0B1221] font-display text-xs font-black uppercase text-[#00CEB8]"
                  >
                    Post on X →
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-full border-2 border-[#0B1221] bg-white font-display text-xs font-black uppercase text-[#0B1221]"
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5 text-[#00A896]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedLink ? 'Copied' : 'Copy link'}
                  </button>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDownload('wide')}
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border-2 border-[#0B1221] bg-[#00CEB8] font-display text-xs font-black uppercase text-[#0B1221]"
                >
                  <Download className="h-3.5 w-3.5" />
                  {saving ? 'Rendering...' : 'Download X-Wide 4:3 PNG'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['story', 'Story', '9:16'],
                      ['square', 'Square', '1:1'],
                      ['wide', 'X Wide', '4:3'],
                    ] as const
                  ).map(([k, lbl, ratio]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setAspect(k)}
                      className={`rounded-xl border-2 p-2.5 text-center transition ${
                        aspect === k ? 'border-[#0B1221] bg-[#00CEB8]' : 'border-[#0B1221]/25 bg-white'
                      }`}
                    >
                      <div className="font-display text-xs font-black uppercase">{lbl}</div>
                      <div className="font-mono-stat text-[10px] font-bold opacity-75">{ratio}</div>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDownload(aspect)}
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#0B1221] font-display text-xs font-black uppercase text-[#00CEB8]"
                >
                  <Download className="h-3.5 w-3.5" />
                  {saving ? 'Rendering PNG...' : `Download ${aspect.toUpperCase()} PNG`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function buildManagerSlides({
  onOpenRankings,
  onOpenProfile,
  manager,
  bundle,
  onSwitchManager,
  onOpenAwards,
  onOpenDraftRoom,
}: BuildSlidesOpts): StorySlideConfig[] {
  const { dataset } = bundle;
  const { league, managers } = dataset;
  const accent = manager.copy.accent;
  const seasonLabel = `FANTASY WRAPPED ${league.season} · ${league.weeksCovered}`;
  const ppg = manager.pfOfficial / Math.max(1, manager.weeks.length);
  const leagueAvgPpg =
    league.totals.totalPoints / Math.max(1, managers.length) / Math.max(1, manager.weeks.length);

  const apRec = manager.allPlayTies
    ? `${manager.allPlayWins}-${manager.allPlayLosses}-${manager.allPlayTies}`
    : `${manager.allPlayWins}-${manager.allPlayLosses}`;
  const featuredSuperlatives = league.superlatives.slice(0, 4);
  const maxWeekPts = Math.max(...manager.weeks.map((w) => w.pts), 1);

  const seedTag = manager.inPlayoffs
    ? manager.hasBye
      ? `SEED #${manager.seed} · BYE`
      : `SEED #${manager.seed} · PLAYOFFS`
    : `SEED #${manager.seed} · OUT`;

  const slides: StorySlideConfig[] = [
    // SLIDE 1: FULL-BLEED SLEEPER MINT STADIUM SCOREBOARD COVER
    {
      id: `cover-${manager.rosterId}`,
      label: `${league.season} FINAL`,
      durationMs: 7500,
      lightChrome: true,
      ambientColor: '#00CEB8',
      portalColor: '#00CEB8',
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-6 pb-10 text-[#0B1221]">
          <KineticBackground variant="mint-solid" />

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="relative z-10 mt-2"
          >
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1221] px-3 py-1 font-mono-stat text-[10px] font-extrabold uppercase tracking-wider text-[#00CEB8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00CEB8]" />
              {league.season} FINAL BOX SCORE
            </div>
            <h1 className="font-display-wide mt-3 text-[34px] leading-[0.95] text-[#0B1221]">
              {manager.teamName}
            </h1>
            <div className="mt-1.5 truncate font-mono-stat text-[10.5px] font-bold uppercase tracking-wider text-[#0B1221]/70">
              {league.name} · @{manager.displayName}
            </div>
          </motion.div>

          {/* Stadium Scoreboard Module */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 my-auto"
          >
            <div
              className="rounded-[22px] border-2 border-[#0B1221] bg-[#0B1221] p-5 text-white"
              style={{ boxShadow: '6px 6px 0 rgba(11,18,33,0.28)' }}
            >
              <div className="flex items-center justify-between border-b border-[#20304F] pb-2.5 font-mono-stat text-[9.5px] font-bold uppercase tracking-wider text-[#00CEB8]">
                <span>{league.weeksCovered.toUpperCase()}</span>
                <span>{seedTag}</span>
              </div>

              <div className="py-5 text-center">
                <div className="font-display-wide text-[78px] leading-none tracking-tight text-white">
                  {manager.wins}
                  <span className="text-[#00CEB8]">-</span>
                  {manager.losses}
                  {manager.ties ? (
                    <>
                      <span className="text-[#00CEB8]">-</span>
                      {manager.ties}
                    </>
                  ) : null}
                </div>
                <div className="mt-2.5 font-mono-stat text-[10.5px] font-bold uppercase tracking-wider text-[#9EB3D6]">
                  {manager.pfOfficial.toFixed(1)} PTS FOR · #{manager.pfRank} OF {league.numTeams}
                </div>
              </div>

              <div className="flex gap-1 border-t border-[#20304F] pt-3" aria-label="Season weekly results">
                {manager.weeks.map((wk) => (
                  <div
                    key={wk.week}
                    className="h-3 flex-1 rounded-[3px]"
                    style={{
                      backgroundColor: wk.tied ? '#CBD5E1' : wk.won ? '#00CEB8' : '#FF5A79',
                    }}
                  />
                ))}
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="relative z-10"
          >
            <div className="font-display-wide text-2xl leading-tight">
              Your {league.season} season tape is ready.
            </div>
          </motion.div>
        </div>
      ),
    },

    // SLIDE 2: INTRO (DEEP SLEEPER NAVY)
    {
      id: `opener-${manager.rosterId}`,
      label: 'INTRO',
      durationMs: 9500,
      ambientColor: '#13203B',
      portalColor: '#13203B',
      shareCard: {
        kind: 'stat',
        filename: `sleeper-wrapped-${manager.slug}-opener.png`,
        accent: '#00CEB8',
        kicker: `${league.season} WRAPPED · SEED #${manager.seed}`,
        title: manager.teamName,
        subtitle: `@${manager.displayName} · ${formatRec(manager)}`,
        quote: manager.copy.openerHook,
        avatar: manager.avatar,
        fallbackAvatar: manager.fallbackAvatar,
        leagueName: league.name,
        seasonLabel,
      },
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-6 pb-10 text-[#F4F7FC]">
          <KineticBackground variant="waves" />

          <div className="relative z-10 mt-3">
            <motion.div
              initial={{ opacity: 0, scale: 0.78, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: -3 }}
              transition={{ type: 'spring', stiffness: 180, damping: 16 }}
              className="inline-block overflow-hidden rounded-[22px] border-2 border-[#0B1221]"
              style={{ boxShadow: '5px 5px 0 #EEF4FB' }}
            >
              <Avatar src={manager.avatar} alt={manager.teamName} size="xl" />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="font-display-wide mt-7 text-[40px] text-white"
            >
              Hey, {manager.teamName}.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32 }}
              className="mt-4 text-lg font-bold leading-snug text-[#F4F7FC]"
            >
              {league.numWeeks} weeks. {formatRec(manager)} record.
              <span className="mt-1.5 block text-[#00CEB8]">{manager.copy.openerHook}</span>
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.48 }}
            className="relative z-10 font-mono-stat text-[11px] font-bold uppercase tracking-wider"
          >
            <div className="text-[#00CEB8]">
              @{manager.displayName}
              {manager.coOwners.length > 0 ? ` + @${manager.coOwners[0]}` : ''}
            </div>
            <div className="mt-0.5 text-[#8FA5CA]">
              {league.name} · SEED #{manager.seed}
            </div>
          </motion.div>
        </div>
      ),
    },

    // SLIDE 3: TOTAL POINTS FOR (RED-ZONE CORAL + MARQUEE + LIVE COUNTER)
    {
      id: `journey-${manager.rosterId}`,
      label: 'POINTS FOR',
      durationMs: 12500,
      lightChrome: true,
      ambientColor: '#FF5A79',
      portalColor: '#FF5A79',
      shareCard: {
        kind: 'stat',
        filename: `sleeper-wrapped-${manager.slug}-points.png`,
        accent: '#FF5A79',
        kicker: `${league.numWeeks} WEEKS OF SCORING`,
        title: manager.teamName,
        subtitle: `${formatRec(manager)} · #${manager.pfRank} of ${league.numTeams} in scoring`,
        heroValue: manager.pfOfficial.toFixed(1),
        heroLabel: `${ppg.toFixed(1)} PPG`,
        quote: manager.copy.journeyTagline,
        avatar: manager.avatar,
        fallbackAvatar: manager.fallbackAvatar,
        leagueName: league.name,
        seasonLabel,
      },
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-6 pb-8 text-[#0B1221]">
          <KineticBackground variant="coral-solid" />

          <div className="relative z-10 mt-10">
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-mono-stat text-[11px] font-extrabold uppercase tracking-[0.16em]"
            >
              TOTAL POINTS FOR
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="mt-2 text-base font-bold leading-snug"
            >
              {manager.copy.journeyTagline}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, type: 'spring', stiffness: 160 }}
              className="font-display-wide mt-3 text-[68px] leading-none text-[#0B1221]"
            >
              <AnimatedNumber value={manager.pfOfficial} decimals={1} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="mt-3 text-base font-extrabold"
            >
              {ppg.toFixed(1)} PPG · #{manager.pfRank} of {league.numTeams} (league avg {leagueAvgPpg.toFixed(1)}).
            </motion.div>
          </div>

          <WeeklyReplayBar manager={manager} />
        </div>
      ),
    },

    // SLIDE 4: PEAK WEEK (ELECTRIC SKY + 14-COLUMN STACKED BLOCK BAR CHART)
    {
      id: `peak-${manager.rosterId}`,
      label: 'PEAK WEEK',
      durationMs: 11500,
      lightChrome: true,
      ambientColor: '#38BDF8',
      portalColor: '#38BDF8',
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-6 pb-8 text-[#0B1221]">
          <KineticBackground variant="sky-solid" />

          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-mono-stat text-[11px] font-extrabold uppercase tracking-[0.16em]"
            >
              PEAK PERFORMANCE WEEK
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="font-display-wide mt-2 text-[54px]"
            >
              Week {manager.bestWeek.week}
            </motion.h2>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-2 text-base font-extrabold leading-snug"
            >
              {manager.bestWeek.pts.toFixed(1)} pts vs {manager.bestWeek.oppTeam} (
              {manager.bestWeek.pts - manager.bestWeek.oppPts >= 0 ? '+' : ''}
              {(manager.bestWeek.pts - manager.bestWeek.oppPts).toFixed(1)}).
            </motion.div>
          </div>

          {/* Stacked Rounded-Block Column Chart */}
          <div className="relative z-10 pb-2">
            <div className="flex h-44 items-end gap-1">
              {manager.weeks.map((wk, i) => {
                const isPeak = wk.week === manager.bestWeek.week;
                const blocks = Math.max(2, Math.round((wk.pts / maxWeekPts) * 7));
                return (
                  <div key={wk.week} className="flex flex-1 flex-col items-center gap-1">
                    <motion.div
                      initial={{ scaleY: 0, opacity: 0 }}
                      animate={{ scaleY: 1, opacity: 1 }}
                      transition={{ delay: 0.16 + i * 0.03, duration: 0.42 }}
                      className="flex w-full origin-bottom flex-col-reverse gap-1"
                    >
                      {Array.from({ length: blocks }).map((_, b) => (
                        <div
                          key={b}
                          className="h-3.5 w-full rounded-[4px]"
                          style={{ backgroundColor: isPeak ? '#0B1221' : 'rgba(11,18,33,0.22)' }}
                        />
                      ))}
                    </motion.div>
                    <span
                      className={`font-mono-stat text-[8.5px] font-extrabold ${
                        isPeak ? 'text-[#0B1221]' : 'opacity-55'
                      }`}
                    >
                      {wk.week}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t-2 border-[#0B1221]/20 pt-2 font-mono-stat text-[10px] font-extrabold uppercase">
              <span>LOW: WK {manager.worstWeek.week} ({manager.worstWeek.pts.toFixed(1)})</span>
              <span>HIGH: {manager.bestWeek.pts.toFixed(1)}</span>
            </div>
          </div>
        </div>
      ),
    },

    // SLIDE 5: SCHEDULE LUCK (ROYAL COBALT + GIANT SLEEPER MINT DELTA)
    {
      id: `luck-${manager.rosterId}`,
      label: 'LUCK CHECK',
      durationMs: 13500,
      ambientColor: '#1D4ED8',
      portalColor: '#1D4ED8',
      shareCard: {
        kind: 'stat',
        filename: `sleeper-wrapped-${manager.slug}-luck.png`,
        accent: '#00CEB8',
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
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-6 pb-8 text-white">
          <KineticBackground variant="royal-solid" />

          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-mono-stat text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#00CEB8]"
            >
              SCHEDULE LUCK INDEX
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 }}
              className="mt-2.5 text-lg font-bold leading-snug text-white/95"
            >
              Your record said {formatRec(manager)}. The math said:
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.28, type: 'spring', stiffness: 165 }}
              className="font-display-wide mt-3 text-[74px] leading-none text-[#00CEB8]"
            >
              <AnimatedNumber
                value={manager.luckDelta}
                decimals={2}
                prefix={manager.luckDelta >= 0 ? '+' : ''}
                suffix="W"
              />
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.44 }}
              className="mt-3 text-[15px] font-semibold leading-snug text-white/90"
            >
              {manager.copy.luckVerdict}
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.56 }}
            className="relative z-10 space-y-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border-2 border-[#0B1221] bg-[#0B1221]/45 p-2.5">
                <div className="font-mono-stat text-[9px] font-bold uppercase text-white/70">ALL-PLAY</div>
                <div className="font-display-wide mt-0.5 text-2xl text-white">{apRec}</div>
                <div className="font-mono-stat text-[9.5px] text-[#00CEB8]">
                  Exp {manager.expectedWins.toFixed(1)}W
                </div>
              </div>
              <div className="rounded-xl border-2 border-[#0B1221] bg-[#0B1221]/45 p-2.5">
                <div className="font-mono-stat text-[9px] font-bold uppercase text-white/70">POINTS AGAINST</div>
                <div className="font-display-wide mt-0.5 text-2xl text-white">{manager.paOfficial.toFixed(0)}</div>
                <div className="font-mono-stat text-[9.5px] text-white/75">#{manager.paRank} toughest</div>
              </div>
            </div>
            <LuckContext team={manager} dataset={dataset} />
          </motion.div>
        </div>
      ),
    },
  ];

  const schedSlide = scheduleScene(manager, bundle);
  if (schedSlide) slides.push(schedSlide);

  // TEAM MVP & TOP CORE (SLEEPER ICE + TILTED MIDNIGHT HERO CARD + HAIRLINE LIST)
  slides.push({
    id: `mvp-${manager.rosterId}`,
    label: 'TOP STARTERS',
    durationMs: 13000,
    lightChrome: true,
    ambientColor: '#EEF4FB',
    portalColor: '#EEF4FB',
    shareCard: {
      kind: 'stat',
      filename: `sleeper-wrapped-${manager.slug}-mvp.png`,
      accent: '#00CEB8',
      kicker: `${league.season} TEAM MVP`,
      title: manager.mvp.name,
      subtitle: `${manager.teamName} · ${manager.mvp.pos} · ${manager.mvp.games} starts`,
      heroValue: `${manager.mvp.points}`,
      heroLabel: `STARTER PTS (${manager.mvp.sharePct}% OF TEAM)`,
      avatar: manager.mvp.photo,
      leagueName: league.name,
      seasonLabel,
    },
    render: () => (
      <div className="relative flex h-full w-full flex-col justify-between px-6 pb-8 text-[#0B1221]">
        <KineticBackground variant="cream" />

        <div className="relative z-10">
          <div className="font-mono-stat text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B1221]/55">
            TOP STARTERS
          </div>
          <h2 className="font-display-wide mt-1 text-3xl text-[#0B1221]">Who carried the roster.</h2>

          {/* Tilted #1 Midnight Hero Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.88, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: -1 }}
            transition={{ delay: 0.16, type: 'spring', stiffness: 170 }}
            className="mt-4 rounded-[18px] border-2 border-[#0B1221] bg-[#0B1221] p-4 text-[#F4F7FC]"
            style={{ boxShadow: '5px 5px 0 #00CEB8' }}
          >
            <div className="flex items-center justify-between font-mono-stat text-[10px] font-extrabold uppercase text-[#00CEB8]">
              <span>#1 TEAM MVP · {manager.mvp.pos}</span>
              <span>{manager.mvp.sharePct}% OF POINTS</span>
            </div>
            <div className="mt-2.5 flex items-center gap-3">
              <Avatar src={manager.mvp.photo} alt={manager.mvp.name} size="md" ringColor="#00CEB8" />
              <div className="min-w-0">
                <div className="font-display-wide text-[21px] leading-tight text-white">{manager.mvp.name}</div>
                <div className="mt-1 font-mono-stat text-[11px] text-[#9EB3D6]">
                  {manager.mvp.points} PTS · {manager.mvp.games} STARTS ({manager.mvp.ppg} PPG)
                </div>
              </div>
            </div>
          </motion.div>

          {/* Hairline #2 - #5 */}
          <div className="mt-4 divide-y-2 divide-[#0B1221]/14">
            {manager.supportingCast.slice(0, 4).map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.28 + i * 0.06 }}
                className="flex items-center justify-between py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="font-mono-stat text-xs font-extrabold text-[#0B1221]/45">{i + 2}</span>
                  <span className="truncate text-sm font-extrabold text-[#0B1221]">{p.name}</span>
                  <PositionBadge pos={p.pos} size="xs" />
                </div>
                <span className="shrink-0 font-mono-stat text-xs font-extrabold text-[#0B1221]">
                  {p.points} pts
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Single-Game Peak Receipt */}
        <div className="relative z-10 flex items-center gap-2.5 rounded-2xl border-2 border-[#0B1221] bg-[#00CEB8] px-3.5 py-2.5 text-[#0B1221]">
          <Avatar src={manager.bestPlayerGame.photo} alt={manager.bestPlayerGame.name} size="xs" ringColor="#0B1221" />
          <div className="min-w-0 flex-1">
            <div className="font-mono-stat text-[9px] font-extrabold uppercase opacity-75">
              HIGHEST SINGLE GAME · WK {manager.bestPlayerGame.week}
            </div>
            <div className="truncate font-display text-sm font-black">
              {manager.bestPlayerGame.name} · {manager.bestPlayerGame.points?.toFixed(2)} pts
            </div>
          </div>
        </div>
      </div>
    ),
  });

  // COACHING IQ & BENCH PAIN (OBSIDIAN NAVY + SPARKLES + GIANT MINT %)
  if (!league.capabilities.isBestBall && manager.worstSwap) {
    const sw = manager.worstSwap;
    slides.push({
      id: `coaching-${manager.rosterId}`,
      label: 'COACHING IQ',
      durationMs: 14500,
      ambientColor: '#080E1A',
      portalColor: '#080E1A',
      shareCard: {
        kind: 'stat',
        filename: `sleeper-wrapped-${manager.slug}-coaching.png`,
        accent: '#00CEB8',
        kicker: 'START / SIT ACCURACY',
        title: manager.teamName,
        subtitle: `#${manager.coachingRank} of ${league.numTeams} · ${manager.benchLeft.toFixed(1)} pts left on bench`,
        heroValue: `${manager.coachingEff.toFixed(1)}%`,
        heroLabel: 'LINEUP EFFICIENCY',
        quote: manager.copy.coachingNote,
        avatar: manager.avatar,
        fallbackAvatar: manager.fallbackAvatar,
        leagueName: league.name,
        seasonLabel,
      },
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-6 pb-8 text-[#F4F7FC]">
          <KineticBackground variant="obsidian-solid" />

          <div className="relative z-10 mt-2">
            <div className="font-mono-stat text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#00CEB8]">
              COACHING EFFICIENCY · #{manager.coachingRank} OF {league.numTeams}
            </div>
            <div className="mt-2 text-base font-bold text-[#C9D8F0]">They say start your studs.</div>
            <div className="font-display-wide mt-2 text-[72px] leading-none text-[#00CEB8]">
              <AnimatedNumber value={manager.coachingEff} decimals={1} suffix="%" />
            </div>
            <div className="mt-2.5 text-sm font-bold text-[#C9D8F0]">
              {manager.benchLeft.toFixed(1)} pts left on your bench (Max PF {manager.optPf.toFixed(1)}).
            </div>
          </div>

          <div className="sleeper-card relative z-10 rounded-[20px] p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono-stat text-[10px] font-extrabold uppercase text-[#FFD166]">
                WEEK {sw.week} WORST SWAP
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono-stat text-[9px] font-extrabold uppercase ${
                  sw.costWin ? 'bg-[#FF5A79] text-[#0B1221]' : 'bg-[#26395E] text-white'
                }`}
              >
                {sw.costWin ? 'COST THE WIN' : `-${sw.gain.toFixed(1)} PTS`}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FF5A79]/50 bg-[#241020] px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <PositionBadge pos={sw.started.pos} size="xs" />
                  <span className="truncate text-xs font-bold text-white">{sw.started.name}</span>
                </div>
                <span className="font-mono-stat text-sm font-black text-[#FF5A79]">
                  {sw.started.points?.toFixed(1)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#00CEB8]/60 bg-[#0C2629] px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <PositionBadge pos="BN" size="xs" />
                  <span className="truncate text-xs font-bold text-white">{sw.benched.name}</span>
                </div>
                <span className="font-mono-stat text-sm font-black text-[#00CEB8]">
                  {sw.benched.points?.toFixed(1)}
                </span>
              </div>
            </div>
            <p className="mt-2.5 text-xs font-medium leading-snug text-[#B5C6E0]">{manager.copy.coachingNote}</p>
          </div>
        </div>
      ),
    });
  }

  // FRONT OFFICE ACTIVITY
  if (!league.capabilities.isBestBall || manager.moves > 0) {
    slides.push({
      id: `frontoffice-${manager.rosterId}`,
      label: 'ACTIVITY',
      durationMs: 14500,
      ambientColor: '#121633',
      portalColor: '#121633',
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-5 pb-7 text-[#F4F7FC]">
          <KineticBackground variant="frontoffice" />

          <div className="relative z-10">
            <div className="font-mono-stat text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#00CEB8]">
              FRONT OFFICE · YOU VS. THE LEAGUE
            </div>
            <h2 className="font-display-wide mt-1.5 text-[28px] text-white">{manager.copy.frontOfficeHeadline}</h2>
          </div>

          <Activity team={manager} dataset={dataset} />

          <div className="sleeper-card relative z-10 flex flex-col gap-2 rounded-[20px] p-3.5">
            {manager.toxicEx && (
              <div className="flex items-center gap-2 rounded-xl border border-[#FF5A79]/50 bg-[#241020] px-3 py-2">
                <Repeat2 className="h-4 w-4 shrink-0 text-[#FF5A79]" />
                <div className="min-w-0 flex-1 text-xs text-rose-100">
                  <span className="font-bold text-[#FF5A79]">Repeat pickup:</span> Added and dropped{' '}
                  <span className="font-bold text-white">{manager.toxicEx.name}</span>{' '}
                  <span className="font-mono-stat font-bold text-[#FF5A79]">{manager.toxicEx.adds}×</span>
                </div>
              </div>
            )}
            <p className="text-xs font-medium leading-relaxed text-[#C9D8F0]">{manager.copy.frontOfficeRoast}</p>
          </div>
        </div>
      ),
    });
  }

  const wSlide = waiverSlide(manager, bundle, dataset);
  if (wSlide) slides.push(wSlide);

  slides.push(...personalDeals(manager, bundle));

  // HEAD-TO-HEAD RIVALRIES
  if (manager.nemesis && manager.victim) {
    const nem = manager.nemesis;
    const vic = manager.victim;
    slides.push({
      id: `rivals-${manager.rosterId}`,
      label: 'HEAD-TO-HEAD',
      durationMs: 13500,
      ambientColor: '#10182B',
      portalColor: '#10182B',
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-5 pb-7 text-[#F4F7FC]">
          <KineticBackground variant="rivals" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 font-mono-stat text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FF5A79]">
              <Swords className="h-3.5 w-3.5" />
              MATCHUP RECEIPTS
            </div>
            <h2 className="font-display-wide mt-1.5 text-[34px] text-white">
              Who owned you.
              <br />
              <span className="text-[#00CEB8]">And who you owned.</span>
            </h2>
          </div>

          <div className="relative z-10 flex flex-col gap-3">
            <div className="sleeper-card rounded-[20px] border-[#FF5A79] p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono-stat text-[10px] font-extrabold uppercase text-[#FF5A79]">
                  <HeartCrack className="h-3.5 w-3.5" />
                  YOUR NEMESIS
                </span>
                <span className="rounded-full bg-[#FF5A79] px-2.5 py-0.5 font-mono-stat text-[10.5px] font-extrabold text-[#0B1221]">
                  {nem.record} ({nem.margin > 0 ? '+' : ''}
                  {nem.margin})
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Avatar src={nem.avatar} alt={nem.teamName} size="md" ringColor="#FF5A79" />
                <div className="min-w-0">
                  <div className="truncate font-display text-lg font-black text-white">{nem.teamName}</div>
                  <div className="font-mono-stat text-[11px] text-[#8FA5CA]">@{nem.displayName}</div>
                </div>
              </div>
            </div>

            <div className="sleeper-card rounded-[20px] border-[#00CEB8] p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono-stat text-[10px] font-extrabold uppercase text-[#00CEB8]">
                  <Trophy className="h-3.5 w-3.5" />
                  FAVORITE VICTIM
                </span>
                <span className="rounded-full bg-[#00CEB8] px-2.5 py-0.5 font-mono-stat text-[10.5px] font-extrabold text-[#0B1221]">
                  {vic.record} ({vic.margin > 0 ? '+' : ''}
                  {vic.margin})
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Avatar src={vic.avatar} alt={vic.teamName} size="md" ringColor="#00CEB8" />
                <div className="min-w-0">
                  <div className="truncate font-display text-lg font-black text-white">{vic.teamName}</div>
                  <div className="font-mono-stat text-[11px] text-[#8FA5CA]">@{vic.displayName}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="sleeper-card relative z-10 rounded-2xl p-3.5">
            <p className="text-[13px] font-medium leading-relaxed text-[#C9D8F0]">{manager.copy.rivalNote}</p>
          </div>
        </div>
      ),
    });
  }

  // LEAGUE CHAOS
  if (featuredSuperlatives.length) {
    slides.push({
      id: `league-chaos-${manager.rosterId}`,
      label: 'LEAGUE CHAOS',
      durationMs: 14500,
      lightChrome: true,
      ambientColor: '#EEF4FB',
      portalColor: '#EEF4FB',
      render: () => (
        <div className="relative flex h-full w-full flex-col justify-between px-5 pb-6 text-[#0B1221]">
          <KineticBackground variant="cream" />

          <div className="relative z-10">
            <div className="font-mono-stat text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#008C7D]">
              MEANWHILE IN {league.name.toUpperCase()}
            </div>
            <h2 className="font-display-wide mt-1 text-[32px] text-[#0B1221]">
              Four moments from {league.season}.
            </h2>
          </div>

          <div className="relative z-10 flex flex-col gap-2.5">
            {featuredSuperlatives.map((item) => (
              <div
                key={item.id}
                className="sleeper-ink-card-sm flex items-center gap-3 rounded-2xl bg-white p-3"
              >
                <Avatar src={item.avatar} alt={item.winner} size="sm" ringColor="#0B1221" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-stat text-[9px] font-extrabold uppercase text-[#0B1221]/55">
                      {item.eyebrow}
                    </span>
                    <span
                      className="rounded-md border border-[#0B1221] px-1.5 py-0.5 font-mono-stat text-[10px] font-extrabold text-[#0B1221]"
                      style={{ backgroundColor: item.color }}
                    >
                      {item.stat}
                    </span>
                  </div>
                  <div className="truncate font-display text-[14px] font-black text-[#0B1221]">{item.title}</div>
                  <div className="truncate text-[11px] font-semibold text-[#0B1221]/65">
                    {item.winner} · {item.substat}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="relative z-10 flex items-center justify-between rounded-2xl border-2 border-[#0B1221] bg-[#0B1221] px-3.5 py-2.5 text-white">
            <div className="min-w-0">
              <div className="font-mono-stat text-[9px] font-bold uppercase text-[#00CEB8]">
                {league.season} TOTALS
              </div>
              <div className="truncate text-xs font-semibold text-[#C9D8F0]">
                {Math.round(league.totals.totalPoints).toLocaleString()} pts · {league.totals.totalTrades} trades
              </div>
            </div>
            <button
              type="button"
              data-no-story-tap="true"
              onClick={onOpenAwards}
              className="shrink-0 rounded-full bg-[#00CEB8] px-3 py-1.5 font-display text-[10.5px] font-black uppercase text-[#0B1221]"
            >
              Awards
            </button>
          </div>
        </div>
      ),
    });
  }

  // ALL-PLAY SPREAD
  slides.push({
    id: `chaos-${manager.rosterId}`,
    label: 'ALL-PLAY',
    durationMs: 14500,
    lightChrome: true,
    ambientColor: '#EEF4FB',
    portalColor: '#EEF4FB',
    render: () => (
      <div className="relative flex h-full w-full flex-col justify-between px-5 text-[#0B1221]">
        <KineticBackground variant="cream" />
        <LeagueSpread teams={managers} team={manager} onOpenRankings={onOpenRankings} />
      </div>
    ),
  });

  const dSlide = draftScene(manager, bundle.draft, dataset, onOpenDraftRoom);
  if (dSlide) slides.push(dSlide);

  // ARCHETYPE STAMP (CHAMPIONSHIP GOLD)
  slides.push({
    id: `archetype-${manager.rosterId}`,
    label: 'VERDICT',
    durationMs: 14500,
    lightChrome: true,
    ambientColor: '#FFD166',
    portalColor: '#FFD166',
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
      <div className="relative flex h-full w-full flex-col justify-between px-6 pb-8 text-[#0B1221]">
        <KineticBackground variant="gold-solid" />
        <ArchetypeConfetti color={accent} />

        <div className="relative z-10 mt-2">
          <div className="font-mono-stat text-[11px] font-extrabold uppercase tracking-[0.18em]">
            {league.season} SEASON ARCHETYPE
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8, rotate: -6 }}
            animate={{ opacity: 1, scale: 1, rotate: -2 }}
            transition={{ delay: 0.16, type: 'spring', stiffness: 170 }}
            className="font-display-wide mt-4 inline-block rounded-2xl border-2 border-[#0B1221] bg-[#0B1221] px-4 py-2.5 text-[32px] text-[#00CEB8]"
            style={{ boxShadow: '5px 5px 0 #EEF4FB' }}
          >
            {manager.copy.archetype}
          </motion.div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {manager.copy.traits.map((trait) => (
              <span
                key={trait}
                className="rounded-full border-2 border-[#0B1221] bg-[#EEF4FB] px-3 py-1 font-mono-stat text-[10px] font-extrabold uppercase text-[#0B1221]"
              >
                {trait}
              </span>
            ))}
          </div>
        </div>

        <div className="relative z-10 space-y-2.5">
          <div className="sleeper-ink-card rounded-[18px] bg-white p-4">
            <p className="text-[13.5px] font-bold leading-relaxed text-[#0B1221]">{manager.copy.archetypeDesc}</p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border-2 border-[#0B1221] bg-[#0B1221] px-3.5 py-2.5 text-white">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#00CEB8]" />
            <div className="min-w-0 flex-1 text-[11.5px] font-semibold leading-snug text-[#C9D8F0]">
              <span className="font-mono-stat text-[10px] font-extrabold uppercase text-[#00CEB8]">
                AFTER WEEK {league.numWeeks} ·{' '}
              </span>
              {manager.copy.finaleStakes}
            </div>
          </div>
        </div>
      </div>
    ),
  });

  // FINALE: INTERACTIVE 4x5 CARD STUDIO
  slides.push({
    id: `poster-${manager.rosterId}`,
    label: 'CARD STUDIO',
    durationMs: null,
    ambientColor: '#080E1A',
    portalColor: '#080E1A',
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
      <FinaleCardStudioSlide
        manager={manager}
        dataset={dataset}
        onSwitchManager={onSwitchManager}
        onOpenProfile={onOpenProfile}
        onOpenAwards={onOpenAwards}
      />
    ),
  });

  return slides;
}
