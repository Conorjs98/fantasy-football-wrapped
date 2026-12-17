import type { LeagueDataset, ManagerData } from '../types';
import {
  STUDIO_THEMES,
  type StudioCardStyle,
} from '../utils/studioCardCanvas';
import { Avatar } from './Avatar';

interface StudioCardPreviewProps {
  manager: ManagerData;
  dataset: LeagueDataset;
  style: StudioCardStyle;
  themeIdx: number;
  compact?: boolean;
}

function formatRec(m: { wins: number; losses: number; ties?: number }) {
  return m.ties ? `${m.wins}-${m.losses}-${m.ties}` : `${m.wins}-${m.losses}`;
}

function shortLastName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const suffixes = new Set(['jr', 'jr.', 'sr', 'sr.', 'ii', 'iii', 'iv', 'v']);
  while (parts.length > 1 && suffixes.has(parts[parts.length - 1].toLowerCase())) {
    parts.pop();
  }
  return parts[parts.length - 1] || fullName;
}

export function StudioCardPreview({
  manager,
  dataset,
  style,
  themeIdx,
  compact = false,
}: StudioCardPreviewProps) {
  const { league } = dataset;
  const themes = STUDIO_THEMES[style];
  const t = themes[themeIdx % themes.length];
  const pad = compact ? 'p-3.5' : 'p-4';
  const rec = formatRec(manager);
  const luckStr = `${manager.luckDelta >= 0 ? '+' : ''}${manager.luckDelta.toFixed(1)}W`;
  const apRec = manager.allPlayTies
    ? `${manager.allPlayWins}-${manager.allPlayLosses}-${manager.allPlayTies}`
    : `${manager.allPlayWins}-${manager.allPlayLosses}`;
  const seedShort = manager.inPlayoffs
    ? manager.hasBye
      ? `#${manager.seed} BYE`
      : `#${manager.seed} SEED`
    : `#${manager.seed} OUT`;

  const topPlayers = [manager.mvp, ...manager.supportingCast].slice(0, 3);

  const wlStrip = (
    <div className="flex gap-0.5" aria-label={`Weekly results, ${league.weeksCovered}`}>
      {manager.weeks.map((wk) => (
        <div
          key={wk.week}
          className="flex h-4 flex-1 items-center justify-center rounded-[4px] font-mono-stat text-[8.5px] font-extrabold"
          style={{
            backgroundColor: wk.tied
              ? '#CBD5E1'
              : wk.won
                ? style === 'poster'
                  ? '#0B1221'
                  : '#00CEB8'
                : style === 'poster'
                  ? 'rgba(11,18,33,0.2)'
                  : '#FF5A79',
            color: wk.won ? (style === 'poster' ? t.bg : '#0B1221') : '#0B1221',
          }}
        >
          {wk.tied ? 'T' : wk.won ? 'W' : 'L'}
        </div>
      ))}
    </div>
  );

  if (style === 'bento') {
    const fourthLabel = league.capabilities.isBestBall ? 'POINTS AGAINST' : 'COACH IQ';
    const fourthVal = league.capabilities.isBestBall
      ? manager.paOfficial.toFixed(0)
      : `${manager.coachingEff.toFixed(1)}%`;

    return (
      <div
        className={`rounded-[20px] border-2 border-[#0B1221] text-left ${pad}`}
        style={{ backgroundColor: t.bg, color: t.fg, boxShadow: '4px 4px 0 #040812' }}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Avatar src={manager.avatar} alt={manager.teamName} size="xs" ringColor={t.t1} />
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-black leading-tight">{manager.teamName}</div>
              <div className="truncate font-mono-stat text-[9.5px] opacity-65">
                @{manager.displayName} · {league.season}
              </div>
            </div>
          </div>
          <span
            className="shrink-0 rounded-full border border-[#0B1221] px-2 py-0.5 font-mono-stat text-[9.5px] font-extrabold"
            style={{ backgroundColor: t.t1, color: '#0B1221' }}
          >
            {seedShort}
          </span>
        </div>

        <div className="mb-2.5 grid grid-cols-2 gap-2">
          <div
            className="rounded-[12px] border-2 border-[#0B1221] p-2.5 text-[#0B1221]"
            style={{ backgroundColor: t.t1 }}
          >
            <div className="font-mono-stat text-[8.5px] font-bold opacity-75">POINTS FOR</div>
            <div className="font-display-wide mt-0.5 whitespace-nowrap text-[21px]">{manager.pfOfficial.toFixed(1)}</div>
          </div>
          <div
            className="rounded-[12px] border-2 border-[#0B1221] p-2.5 text-[#0B1221]"
            style={{ backgroundColor: t.t2 }}
          >
            <div className="font-mono-stat text-[8.5px] font-bold opacity-75">RECORD</div>
            <div className="font-display-wide mt-0.5 whitespace-nowrap text-[21px]">{rec}</div>
          </div>
          <div
            className="rounded-[12px] border-2 border-[#0B1221] p-2.5 text-[#0B1221]"
            style={{ backgroundColor: t.t3 }}
          >
            <div className="font-mono-stat text-[8.5px] font-bold opacity-75">LUCK INDEX</div>
            <div className="font-display-wide mt-0.5 whitespace-nowrap text-[20px]">{luckStr}</div>
          </div>
          <div
            className="rounded-[12px] border-2 border-[#0B1221] p-2.5 text-[#0B1221]"
            style={{ backgroundColor: t.t4 }}
          >
            <div className="font-mono-stat text-[8.5px] font-bold opacity-75">{fourthLabel}</div>
            <div className="font-display-wide mt-0.5 whitespace-nowrap text-[20px]">{fourthVal}</div>
          </div>
        </div>

        <div className="mb-2.5">{wlStrip}</div>

        <div className="flex items-center justify-between gap-2 border-t border-current/15 pt-2 font-mono-stat text-[9.5px]">
          <span className="truncate font-extrabold uppercase">{manager.copy.archetype}</span>
          <span className="shrink-0 opacity-65">MVP: {shortLastName(manager.mvp.name)}</span>
        </div>
      </div>
    );
  }

  if (style === 'poster') {
    return (
      <div
        className={`rounded-[20px] border-2 border-[#0B1221] text-left ${pad}`}
        style={{ backgroundColor: t.bg, color: t.fg, boxShadow: '4px 4px 0 #040812' }}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate font-mono-stat text-[9.5px] font-extrabold uppercase" style={{ color: t.sub }}>
            {league.name} · {league.season}
          </span>
          <span
            className="shrink-0 whitespace-nowrap rounded-full bg-[#0B1221] px-2 py-0.5 font-mono-stat text-[9.5px] font-extrabold"
            style={{ color: t.bg }}
          >
            {rec}
          </span>
        </div>

        <div className="font-display-wide mb-2 truncate text-xl">{manager.teamName}</div>
        <div className="mb-3">{wlStrip}</div>

        <div className="grid grid-cols-2 items-end gap-3 border-t-2 border-[#0B1221] pt-2.5">
          <div className="min-w-0">
            <div className="mb-1 font-mono-stat text-[8.5px] font-extrabold uppercase" style={{ color: t.sub }}>
              TOP STARTERS
            </div>
            {topPlayers.map((p, i) => (
              <div key={p.id} className="truncate text-[11.5px] font-bold leading-snug">
                {i + 1}. {shortLastName(p.name)}{' '}
                <span className="font-mono-stat text-[9.5px] opacity-75">{p.points}</span>
              </div>
            ))}
          </div>
          <div className="text-right">
            <div className="font-mono-stat text-[8.5px] font-extrabold uppercase" style={{ color: t.sub }}>
              TOTAL POINTS
            </div>
            <div className="font-display-wide text-3xl leading-none">{manager.pfOfficial.toFixed(0)}</div>
            <div className="mt-1 whitespace-nowrap font-mono-stat text-[9.5px] font-extrabold">LUCK {luckStr}</div>
          </div>
        </div>
      </div>
    );
  }

  if (style === 'headline') {
    const boxes = [
      ['ALL-PLAY', apRec],
      ['LUCK', luckStr],
      [league.capabilities.isBestBall ? 'PA' : 'COACH IQ', league.capabilities.isBestBall ? manager.paOfficial.toFixed(0) : `${manager.coachingEff.toFixed(1)}%`],
      ['PEAK WK', manager.bestWeek.pts.toFixed(1)],
      ['BENCH', manager.benchLeft.toFixed(0)],
      ['SEED', `#${manager.seed}`],
    ];
    return (
      <div
        className={`rounded-[20px] border-2 border-[#0B1221] text-left ${pad}`}
        style={{ backgroundColor: t.bg, color: t.fg, boxShadow: '4px 4px 0 #040812' }}
      >
        <div className="mb-2 truncate font-mono-stat text-[9.5px] font-bold uppercase opacity-65">
          {manager.teamName} · {league.season} WRAPPED
        </div>
        <div className="font-display-wide mb-3 text-[21px] leading-[1.03]">
          This season I scored <span style={{ color: t.hi }}>{manager.pfOfficial.toFixed(1)}</span> pts and finished{' '}
          <span style={{ color: t.hi }}>{rec}</span>.
        </div>
        <div className="mb-2.5 grid grid-cols-3 gap-1.5">
          {boxes.map(([k, v]) => (
            <div
              key={k}
              className="rounded-[10px] border px-2 py-1.5"
              style={{ backgroundColor: t.boxBg, borderColor: t.border }}
            >
              <div className="truncate font-mono-stat text-[8px] font-bold opacity-65">{k}</div>
              <div className="font-display mt-0.5 whitespace-nowrap text-[12.5px] font-black">{v}</div>
            </div>
          ))}
        </div>
        {wlStrip}
      </div>
    );
  }

  // OG Wide Broadcast
  const ogTiles = [
    ['RECORD', rec],
    ['PTS FOR', manager.pfOfficial.toFixed(0)],
    ['LUCK', luckStr],
    [league.capabilities.isBestBall ? 'PA' : 'IQ', league.capabilities.isBestBall ? manager.paOfficial.toFixed(0) : `${manager.coachingEff.toFixed(0)}%`],
  ];
  return (
    <div
      className={`rounded-[20px] border-2 border-[#0B1221] text-left ${pad}`}
      style={{ backgroundColor: t.bg, color: t.fg, boxShadow: '4px 4px 0 #040812' }}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar src={manager.avatar} alt={manager.teamName} size="xs" ringColor={t.accent} />
          <div className="truncate font-display text-sm font-black">{manager.teamName}</div>
        </div>
        <span className="max-w-[44%] truncate font-mono-stat text-[9px] font-extrabold uppercase" style={{ color: t.accent }}>
          {manager.copy.archetype}
        </span>
      </div>
      <div className="mb-2.5">{wlStrip}</div>
      <div className="grid grid-cols-4 gap-1.5">
        {ogTiles.map(([k, v]) => (
          <div
            key={k}
            className="rounded-[10px] border px-1.5 py-2"
            style={{ backgroundColor: t.card, borderColor: t.border }}
          >
            <div className="truncate font-mono-stat text-[7.5px] font-bold opacity-65">{k}</div>
            <div
              className="font-display mt-0.5 whitespace-nowrap text-[12.5px] font-black"
              style={{ color: k === 'LUCK' ? t.accent : t.fg }}
            >
              {v}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex justify-between gap-2 font-mono-stat text-[9px] font-bold uppercase opacity-65">
        <span className="truncate">MVP: {manager.mvp.name}</span>
        <span className="shrink-0 whitespace-nowrap">BEST WK: {manager.bestWeek.pts.toFixed(1)}</span>
      </div>
    </div>
  );
}
