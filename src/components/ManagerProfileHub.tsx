import { useState } from 'react';
import { ArrowLeft, Check, Copy, Download, Play, Share2, Shuffle, Trophy } from 'lucide-react';
import type { HubTab, ManagerData, WrappedBundle } from '../types';
import {
  renderStudioCardBlob,
  STUDIO_THEMES,
  type StudioCardAspect,
  type StudioCardStyle,
} from '../utils/studioCardCanvas';
import { StudioCardPreview } from './CardStudio';
import { Avatar } from './Avatar';
import { trackEvent } from '../utils/metrics';

interface ManagerProfileHubProps {
  manager: ManagerData;
  bundle: WrappedBundle;
  onSelectManager: (manager: ManagerData) => void;
  onWatchStory: (manager: ManagerData) => void;
  onBackToLeague: () => void;
  onSwitchLeague: () => void;
  onOpenMultiverse: (rosterId: number) => void;
  onOpenDraft: (rosterId: number) => void;
  onOpenHub: (tab: HubTab) => void;
}

const STYLES: StudioCardStyle[] = ['bento', 'poster', 'headline', 'og'];

function formatRec(m: { wins: number; losses: number; ties?: number }) {
  return m.ties ? `${m.wins}-${m.losses}-${m.ties}` : `${m.wins}-${m.losses}`;
}

export function ManagerProfileHub({
  manager,
  bundle,
  onSelectManager,
  onWatchStory,
  onBackToLeague,
  onSwitchLeague,
  onOpenMultiverse,
  onOpenDraft,
  onOpenHub,
}: ManagerProfileHubProps) {
  const { dataset, waivers, draft, trades } = bundle;
  const { league, managers } = dataset;

  const [aspect, setAspect] = useState<StudioCardAspect>('wide');
  const [themeIdx, setThemeIdx] = useState<Record<StudioCardStyle, number>>({
    bento: 0,
    poster: 0,
    headline: 0,
    og: 0,
  });
  const [downloading, setDownloading] = useState<StudioCardStyle | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const rec = formatRec(manager);
  const apRec = manager.allPlayTies
    ? `${manager.allPlayWins}-${manager.allPlayLosses}-${manager.allPlayTies}`
    : `${manager.allPlayWins}-${manager.allPlayLosses}`;
  const luckStr = `${manager.luckDelta >= 0 ? '+' : ''}${manager.luckDelta.toFixed(2)}W`;
  const ppg = (manager.pfOfficial / Math.max(1, manager.weeks.length)).toFixed(1);
  const seedBadge =
    league.playoffTeams === 0
      ? `#${manager.seed} STANDINGS`
      : manager.inPlayoffs
        ? manager.hasBye
          ? `#${manager.seed} SEED · FIRST-ROUND BYE`
          : `#${manager.seed} SEED · PLAYOFFS`
        : `#${manager.seed} SEED · MISSED PLAYOFFS`;

  const profileUrl = `${window.location.origin}${window.location.pathname}?league=${league.id}&team=${manager.slug}&view=profile`;
  const xShareText = encodeURIComponent(
    `My ${league.season} Sleeper Wrapped: ${manager.teamName} (${rec}, ${manager.pfOfficial.toFixed(1)} pts, ${luckStr} luck, ${manager.copy.archetype}).`
  );

  const waiverSummary = waivers.find((w) => w.owner === manager.rosterId) || null;
  const draftSummary = draft.find((d) => d.owner === manager.rosterId) || null;
  const bestDraftPick = draftSummary?.picks.slice().sort((a, b) => b.counted - a.counted)[0] || null;
  const managerTrades = trades.filter((t) => t.sides.some((s) => s.id === manager.rosterId));
  const bestTrade = managerTrades
    .map((t) => ({
      t,
      side: t.sides.find((s) => s.id === manager.rosterId)!,
    }))
    .sort((a, b) => b.side.net - a.side.net)[0] || null;

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // ignore
    }
  }

  async function handleDownload(style: StudioCardStyle) {
    setDownloading(style);
    try {
      const blob = await renderStudioCardBlob(manager, dataset, style, themeIdx[style], aspect);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sleeper-wrapped-${league.season}-${manager.slug}-${style}-${aspect}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      trackEvent({
        event: 'card_exported',
        leagueId: league.id,
        season: league.season,
        detail: 'studio_download',
        format: `${style}:${aspect}`,
      });
    } finally {
      setDownloading(null);
    }
  }

  const ledgerRows: [string, string][] = [
    ['Season Record', `${rec} (${seedBadge})`],
    ['All-Play Record', `${apRec} (${manager.expectedWins.toFixed(1)} expected wins)`],
    ['Total Points For', `${manager.pfOfficial.toFixed(2)} pts (${ppg} PPG, #${manager.pfRank} of ${league.numTeams})`],
    ['Points Against', `${manager.paOfficial.toFixed(2)} pts (#${manager.paRank} toughest schedule)`],
    [
      'Best Week',
      `Week ${manager.bestWeek.week} · ${manager.bestWeek.pts.toFixed(2)} pts${manager.bestWeek.isBye ? ' · Bye week' : ` vs ${manager.bestWeek.oppTeam}`}`,
    ],
    [
      'Worst Week',
      `Week ${manager.worstWeek.week} · ${manager.worstWeek.pts.toFixed(2)} pts${manager.worstWeek.isBye ? ' · Bye week' : ` vs ${manager.worstWeek.oppTeam}`}`,
    ],
    ...(!league.capabilities.isBestBall
      ? ([
          [
            'Coaching IQ',
            `${manager.coachingEff.toFixed(1)}% (#${manager.coachingRank} of ${league.numTeams} · ${manager.benchLeft.toFixed(1)} bench pts left)`,
          ],
        ] as [string, string][])
      : []),
    ['Team MVP', `${manager.mvp.name} (${manager.mvp.pos}) · ${manager.mvp.points} pts (${manager.mvp.sharePct}%)`],
    ...(manager.nemesis
      ? ([['Biggest Nemesis', `${manager.nemesis.teamName} (${manager.nemesis.record}, ${manager.nemesis.margin > 0 ? '+' : ''}${manager.nemesis.margin} pts)`]] as [string, string][])
      : []),
    ...(manager.victim
      ? ([['Favorite Victim', `${manager.victim.teamName} (${manager.victim.record}, ${manager.victim.margin > 0 ? '+' : ''}${manager.victim.margin} pts)`]] as [string, string][])
      : []),
    ...(waiverSummary?.best
      ? ([['Top Waiver Pickup', `${waiverSummary.best.name} (${waiverSummary.best.pos}) · ${waiverSummary.best.total.toFixed(1)} starter pts`]] as [string, string][])
      : []),
    ...(bestDraftPick
      ? ([['Best Draft Pick', `${bestDraftPick.name} (Rd ${bestDraftPick.round}) · ${bestDraftPick.counted.toFixed(1)} starter pts`]] as [string, string][])
      : []),
    ...(bestTrade
      ? ([
          [
            'Top Trade Replay',
            `Week ${bestTrade.t.week} · ${bestTrade.side.net >= 0 ? '+' : ''}${bestTrade.side.net.toFixed(1)} net pts (${bestTrade.side.received.map((r) => r.name).join(', ') || 'Picks'})`,
          ],
        ] as [string, string][])
      : []),
    ['Season Archetype', `${manager.copy.archetype} · ${manager.copy.posterQuote}`],
  ];

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#0B1221] text-[#F4F7FC]">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-[#20304F] bg-[#0B1221]/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={onBackToLeague}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#26395E] bg-[#141F35] px-3 py-1.5 font-mono-stat text-[11px] font-bold uppercase text-[#C9D8F0] transition hover:border-[#00CEB8] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {league.name}
          </button>

          <button
            type="button"
            onClick={() => onWatchStory(manager)}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0B1221] bg-[#00CEB8] px-4 py-1.5 font-display text-xs font-black uppercase text-[#0B1221] transition hover:brightness-105"
          >
            <Play className="h-3 w-3 fill-current" />
            Watch Story
          </button>
        </div>
      </header>

      {/* Top Midnight Hero Band */}
      <div className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6">
        {/* Manager Switcher Strip */}
        <div className="no-scrollbar mb-8 flex items-center gap-2 overflow-x-auto border-b border-[#1E2E4D] pb-4">
          <span className="shrink-0 font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#7D94BA]">
            TEAMS:
          </span>
          {managers.map((tm) => {
            const active = tm.rosterId === manager.rosterId;
            return (
              <button
                key={tm.rosterId}
                type="button"
                onClick={() => onSelectManager(tm)}
                className={`shrink-0 rounded-full border-2 px-3 py-1 font-mono-stat text-[11px] font-bold transition ${
                  active
                    ? 'border-[#00CEB8] bg-[#00CEB8] text-[#0B1221]'
                    : 'border-[#26395E] bg-[#141F35] text-[#C9D8F0] hover:border-[#00CEB8]'
                }`}
              >
                {tm.teamName} ({formatRec(tm)})
              </button>
            );
          })}
        </div>

        {/* Hero Split */}
        <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="flex flex-col items-start gap-5 sm:flex-row lg:col-span-7">
            <div
              className="shrink-0 overflow-hidden rounded-[24px] border-2 border-[#0B1221]"
              style={{ boxShadow: '5px 5px 0 #00CEB8' }}
            >
              <Avatar src={manager.avatar} alt={manager.teamName} size="xl" />
            </div>
            <div className="min-w-0">
              <div className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.16em] text-[#00CEB8]">
                SLEEPER WRAPPED {league.season} · {league.weeksCovered.toUpperCase()}
              </div>
              <h1 className="font-display-wide mt-1.5 text-4xl text-white sm:text-5xl">{manager.teamName}</h1>
              <p className="mt-2 text-sm font-semibold text-[#B5C6E0] sm:text-base">
                @{manager.displayName} · {seedBadge} · {manager.copy.archetype}
              </p>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onWatchStory(manager)}
                  className="inline-flex items-center gap-2 rounded-full border-2 border-[#0B1221] bg-[#00CEB8] px-6 py-3 font-display text-xs font-black uppercase text-[#0B1221] transition hover:brightness-105"
                  style={{ boxShadow: '3px 3px 0 #040812' }}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Watch {manager.teamName}&apos;s story
                </button>
                <a
                  href={`https://x.com/intent/tweet?text=${xShareText}&url=${encodeURIComponent(profileUrl)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#26395E] bg-[#141F35] px-5 py-3 font-display text-xs font-black uppercase text-white transition hover:border-[#00CEB8]"
                >
                  <Share2 className="h-3.5 w-3.5 text-[#00CEB8]" />
                  Post on X
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#26395E] bg-[#141F35] px-5 py-3 font-display text-xs font-black uppercase text-white transition hover:border-[#00CEB8]"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5 text-[#00CEB8]" /> : <Copy className="h-3.5 w-3.5 text-[#9EB3D6]" />}
                  {copiedLink ? 'Link copied' : 'Copy link'}
                </button>
              </div>
            </div>
          </div>

          {/* 4 Solid Color-Blocked Hero Stat Tiles */}
          <div className="grid grid-cols-2 gap-3 text-[#0B1221] lg:col-span-5">
            {[
              ['POINTS FOR', manager.pfOfficial.toFixed(1), `#${manager.pfRank} of ${league.numTeams} (${ppg} PPG)`, '#00CEB8'],
              ['RECORD', rec, `All-Play ${apRec}`, '#38BDF8'],
              ['SCHEDULE LUCK', luckStr, `Expected ${manager.expectedWins.toFixed(1)}W`, '#A78BFA'],
              league.capabilities.isBestBall
                ? ['POINTS AGAINST', manager.paOfficial.toFixed(1), `#${manager.paRank} toughest`, '#FFD166']
                : ['COACHING IQ', `${manager.coachingEff.toFixed(1)}%`, `${manager.benchLeft.toFixed(1)} bench pts`, '#FFD166'],
            ].map(([k, v, sub, bg]) => (
              <div key={k} className="sleeper-ink-card rounded-[18px] p-4" style={{ backgroundColor: bg }}>
                <div className="font-mono-stat text-[10px] font-bold uppercase opacity-75">{k}</div>
                <div className="font-display-wide mt-1 text-3xl">{v}</div>
                <div className="mt-1 truncate text-xs font-bold opacity-80">{sub}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Crisp Sleeper Ice Section: 4-Card Download Gallery + Season Ledger */}
      <div className="border-t-4 border-[#00CEB8] bg-[#EEF4FB] py-14 text-[#0B1221]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono-stat text-xs font-bold uppercase tracking-wider text-[#0B1221]/55">
                SHAREABLE X &amp; STORY ARTWORK
              </div>
              <h2 className="font-display-wide mt-1 text-3xl">Download the cards</h2>
            </div>

            <div className="inline-flex self-start rounded-full border-2 border-[#0B1221] bg-white p-1">
              {(
                [
                  ['story', 'Story 9:16'],
                  ['square', 'Square 1:1'],
                  ['wide', 'Wide 4:3'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setAspect(k)}
                  className={`rounded-full px-3.5 py-1.5 font-mono-stat text-[11px] font-bold uppercase transition ${
                    aspect === k ? 'bg-[#0B1221] text-[#00CEB8]' : 'text-[#0B1221]/70 hover:text-[#0B1221]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {STYLES.map((st) => (
              <div key={st} className="flex flex-col gap-3">
                <StudioCardPreview
                  manager={manager}
                  dataset={dataset}
                  style={st}
                  themeIdx={themeIdx[st]}
                  compact
                />
                <div className="flex items-center justify-between px-1">
                  <span className="font-mono-stat text-xs font-extrabold uppercase">{st}</span>
                  <div className="flex items-center gap-1.5">
                    {STUDIO_THEMES[st].map((th, i) => (
                      <button
                        key={th.name}
                        type="button"
                        title={th.name}
                        aria-label={`${st} theme ${th.name}`}
                        onClick={() => setThemeIdx((prev) => ({ ...prev, [st]: i }))}
                        className={`h-5 w-5 rounded-full border-2 transition ${
                          themeIdx[st] === i ? 'scale-110 border-[#0B1221]' : 'border-[#0B1221]/30'
                        }`}
                        style={{ backgroundColor: th.swatch }}
                      />
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={downloading === st}
                  onClick={() => handleDownload(st)}
                  className="sleeper-ink-card-sm flex w-full items-center justify-center gap-1.5 rounded-full bg-white py-2.5 font-display text-xs font-black uppercase text-[#0B1221] transition hover:bg-[#00CEB8] disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloading === st ? 'Rendering PNG...' : `Download ${aspect.toUpperCase()} PNG`}
                </button>
              </div>
            ))}
          </div>

          {/* Season Ledger + Quick Deep-Tool Links */}
          <div className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="font-mono-stat text-xs font-bold uppercase tracking-wider text-[#0B1221]/55">
                COMPLETE RECEIPTS
              </div>
              <h2 className="font-display-wide mb-5 mt-1 text-3xl">
                {manager.teamName}&apos;s {league.season} Ledger
              </h2>
              <div className="divide-y-2 divide-[#0B1221]/12 border-y-2 border-[#0B1221]">
                {ledgerRows.map(([k, v]) => (
                  <div key={k} className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                    <span className="shrink-0 font-mono-stat text-xs font-bold uppercase text-[#0B1221]/60">{k}</span>
                    <span className="text-left text-sm font-bold text-[#0B1221] sm:text-right">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="font-mono-stat text-xs font-bold uppercase tracking-wider text-[#0B1221]/55">
                EXPLORE DEEPER
              </div>
              <h3 className="font-display-wide mb-4 mt-1 text-2xl">League Tools</h3>
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => onOpenMultiverse(manager.rosterId)}
                  className="sleeper-ink-card flex items-center justify-between rounded-[18px] bg-white p-4 text-left transition hover:bg-[#00CEB8]"
                >
                  <div>
                    <div className="font-display text-sm font-black uppercase">Schedule Multiverse</div>
                    <div className="mt-0.5 text-xs font-semibold text-[#0B1221]/70">
                      {league.capabilities.isBestBall
                        ? "Borrow any opponent's schedule."
                        : `Swap ${manager.teamName}'s schedule or starters.`}
                    </div>
                  </div>
                  <Shuffle className="h-5 w-5 shrink-0" />
                </button>
                {league.capabilities.hasDraftReplay && (
                  <button
                    type="button"
                    onClick={() => onOpenDraft(manager.rosterId)}
                    className="sleeper-ink-card flex items-center justify-between rounded-[18px] bg-white p-4 text-left transition hover:bg-[#38BDF8]"
                  >
                    <div>
                      <div className="font-display text-sm font-black uppercase">Draft Room Grades</div>
                      <div className="mt-0.5 text-xs font-semibold text-[#0B1221]/70">
                        Inspect every pick and draft value.
                      </div>
                    </div>
                    <Trophy className="h-5 w-5 shrink-0" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenHub('awards')}
                  className="sleeper-ink-card flex items-center justify-between rounded-[18px] bg-white p-4 text-left transition hover:bg-[#FFD166]"
                >
                  <div>
                    <div className="font-display text-sm font-black uppercase">Awards &amp; Standings Hub</div>
                    <div className="mt-0.5 text-xs font-semibold text-[#0B1221]/70">
                      Browse League Honors, Power Rankings, and Trades.
                    </div>
                  </div>
                  <Trophy className="h-5 w-5 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sleeper Midnight Conversion Footer */}
      <section className="border-t-2 border-[#1E2E4D] bg-[#0B1221] px-4 py-12 text-center text-[#F4F7FC]">
        <div className="mx-auto max-w-xl">
          <div className="font-mono-stat text-xs font-bold uppercase tracking-[0.16em] text-[#00CEB8]">
            FREE · NO LOGIN · ANY SLEEPER LEAGUE
          </div>
          <h2 className="font-display-wide mt-2 text-3xl text-white sm:text-4xl">Unwrap your own Sleeper league</h2>
          <button
            type="button"
            onClick={onSwitchLeague}
            className="mt-6 rounded-full border-2 border-[#0B1221] bg-[#00CEB8] px-7 py-3.5 font-display text-xs font-black uppercase text-[#0B1221] transition hover:brightness-105"
            style={{ boxShadow: '4px 4px 0 #040812' }}
          >
            Enter a Sleeper username or League ID →
          </button>
        </div>
      </section>
    </div>
  );
}
