import { useState } from 'react';
import { ArrowLeft, ChevronRight, Trophy } from 'lucide-react';
import type { DraftTeamSummary, LeagueDataset, ManagerData as Team } from '../types';
import type { StorySlideConfig } from './StoryEngine';
import { Avatar } from './Avatar';
import { PositionBadge } from './PositionBadge';
import { KineticBackground } from './KineticBackground';

const points = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const top = (c: DraftTeamSummary) => [...c.picks].sort((a, b) => b.counted - a.counted);

function DraftStats({ m, d }: { m: Team; d: DraftTeamSummary }) {
  const realRec = m.ties ? `${m.wins}–${m.losses}–${m.ties}` : `${m.wins}–${m.losses}`;
  return (
    <div className="grid grid-cols-3 gap-2">
      {[
        ['Real record', realRec],
        ['Draft only', d.record],
        ['Draft rank', `#${d.rank}`],
      ].map(([label, value], i) => (
        <div key={label} className="rounded-2xl border border-white/10 bg-[#14233e] py-3 text-center">
          <p className="font-mono-stat text-[10px] uppercase text-slate-300">{label}</p>
          <p className="font-display text-[26px] font-black" style={{ color: i ? '#60e5de' : 'white' }}>
            {value}
          </p>
        </div>
      ))}
    </div>
  );
}

export function draftScene(
  m: Team,
  draft: DraftTeamSummary[],
  dataset: LeagueDataset,
  onOpenDraftRoom: (rosterId: number) => void
): StorySlideConfig | null {
  const d = draft.find((t) => t.owner === m.rosterId);
  if (!d || !d.picks.length) return null;

  const sortedPicks = top(d);
  const best = sortedPicks[0];
  const lateThreshold = Math.max(6, d.rounds - 4);
  const late = sortedPicks.find((p) => p.round >= lateThreshold);
  const other = sortedPicks.find((p) => p.id !== best.id);
  const standouts = [best, late && late.id !== best.id ? late : other].filter(Boolean) as typeof d.picks;
  const draftWins = Number(d.record.split('–')[0]);
  const delta = m.h2hWins - draftWins;
  const guide = `We kept all ${d.picks.length} players from your draft board, picked your best legal lineup each week, and replayed the schedule against everyone else's original picks.`;
  const verdict =
    delta === 0
      ? 'All your roster moves landed you on the exact same win total.'
      : delta > 0
        ? `You won ${delta} more ${delta === 1 ? 'game' : 'games'} in real life. Your waivers and trades paid off.`
        : `Your original draft won ${-delta} more ${delta === -1 ? 'game' : 'games'} with perfect hindsight.`;

  return {
    id: `draft-${m.rosterId}`,
    label: 'DRAFT NIGHT',
    ambientColor: '#a3a5ff',
    durationMs: 19000,
    shareCard: {
      kind: 'stat',
      filename: `sleeper-wrapped-${m.slug}-draft.png`,
      accent: '#a3a5ff',
      kicker: `DRAFT REPLAY • SLOT ${d.slot}`,
      title: m.teamName,
      subtitle: `Draft rank #${d.rank} of ${draft.length} • ${d.record} in replay`,
      heroValue: points(d.points),
      heroLabel: 'OPTIMAL DRAFT POINTS',
      quote: verdict,
      avatar: m.avatar,
      fallbackAvatar: m.fallbackAvatar,
      rows: standouts.map((p) => ({
        label: p.name,
        sub: `${p.pos} • Round ${p.round}`,
        value: `${points(p.counted)} pts`,
      })),
      leagueName: dataset.league.name,
      seasonLabel: `FANTASY WRAPPED ${dataset.league.season} • ${dataset.league.weeksCovered}`,
    },
    render: () => (
      <div className="relative flex h-full flex-col justify-between px-5">
        <KineticBackground variant="frontoffice" />
        <div className="relative">
          <div className="story-kicker text-[#c5b9ff]">
            Draft slot {d.slot} • {d.rounds} rounds
          </div>
          <h2 className="headline">
            What if you kept
            <br />
            all {d.picks.length} picks?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-200">{guide}</p>
        </div>
        <DraftStats m={m} d={d} />
        <div className="sleeper-card rounded-[22px] p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="story-kicker text-[#62e9da]">Draft points</p>
            <strong className="font-display text-2xl">{points(d.points)}</strong>
          </div>
          {standouts.map((p, i) => (
            <div key={p.id} className="flex items-center gap-3 border-t border-white/10 py-2.5">
              <PositionBadge pos={p.pos} />
              <div className="flex-1">
                <p className="text-[11px] text-slate-300">
                  {i === 0 ? 'Most points' : late && p.id === late.id ? 'Best late pick' : 'Second most'} · Round{' '}
                  {p.round}
                </p>
                <b className="font-display">{p.name}</b>
              </div>
              <strong className="font-mono-stat text-sm">{points(p.counted)}</strong>
            </div>
          ))}
        </div>
        <div className="relative">
          <p className="story-quote">{verdict}</p>
          <button
            type="button"
            data-no-story-tap="true"
            onClick={() => onOpenDraftRoom(m.rosterId)}
            className="flex items-center gap-1 py-2 text-sm font-bold text-sky-200"
          >
            See every pick <ChevronRight size={16} />
          </button>
        </div>
      </div>
    ),
  };
}

export function DraftRoom({
  dataset,
  draft,
  initial,
  onHome,
  onOpenAwards,
  onBackToStory,
}: {
  dataset: LeagueDataset;
  draft: DraftTeamSummary[];
  initial?: Team;
  onHome: () => void;
  onOpenAwards: () => void;
  onBackToStory: (team: Team) => void;
}) {
  const teams = dataset.managers;
  const [selected, setSelected] = useState(initial);
  const d = selected ? draft.find((t) => t.owner === selected.rosterId) : undefined;
  const [byPoints, sort] = useState(false);
  const totalPicks = draft.reduce((s, t) => s + t.picks.length, 0);

  function choose(m?: Team) {
    setSelected(m);
    const url = new URL(location.href);
    if (m) url.searchParams.set('team', m.slug);
    else url.searchParams.delete('team');
    history.replaceState({}, '', url);
    window.scrollTo(0, 0);
  }

  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(ellipse_at_top_right,#20335d,transparent_55%)]">
      <main className="pt-safe pb-safe mx-auto max-w-xl px-4">
        <div className="flex items-center justify-between">
          {selected ? (
            <button
              type="button"
              className="sleeper-card flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold"
              onClick={() => choose()}
            >
              <ArrowLeft size={16} />
              All drafts
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAwards}
              className="sleeper-card flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold"
            >
              <ArrowLeft size={16} />
              Awards
            </button>
          )}
          <button type="button" onClick={onHome} className="px-2 py-2 text-sm font-bold text-sky-200">
            Home
          </button>
        </div>
        <div className="my-6">
          <div className="story-kicker text-[#6aedd7]">
            {dataset.league.season} draft • {totalPicks} picks
          </div>
          <h1 className="headline">{selected?.teamName ?? 'The draft, replayed.'}</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            We kept each manager&apos;s original draft picks, set the best legal lineup every week, and replayed the
            schedule. A bye or missed game scores zero.
          </p>
        </div>
        {d && selected ? (
          <>
            <DraftStats m={selected} d={d} />
            <div className="my-5 flex items-center justify-between gap-2">
              <p className="font-display text-xl font-extrabold">{points(d.points)} pts</p>
              <button className="py-2 text-sm font-bold text-[#6aedd7]" onClick={() => sort((v) => !v)}>
                Sort by {byPoints ? 'round' : 'points'}
              </button>
            </div>
            <div className="grid grid-cols-[30px_1fr_60px_70px] px-1 font-mono-stat text-[10px] uppercase text-slate-400">
              <span>Rd</span>
              <span>Player</span>
              <span className="text-right">Scored</span>
              <span className="text-right text-[#6aedd7]">Counted</span>
            </div>
            <div className="mt-2">
              {(byPoints ? top(d) : d.picks).map((p) => (
                <div
                  className="grid grid-cols-[30px_1fr_60px_70px] items-center border-t border-white/10 px-1 py-2.5"
                  key={`${p.round}-${p.id}`}
                >
                  <span className="font-mono-stat text-xs text-slate-400">{p.round}</span>
                  <span className="font-display text-sm font-semibold">
                    <PositionBadge pos={p.pos} /> {p.name}
                  </span>
                  <span className="text-right font-mono-stat text-xs text-slate-300">{points(p.points)}</span>
                  <b className="text-right font-mono-stat text-xs text-[#6aedd7]">{points(p.counted)}</b>
                </div>
              ))}
            </div>
            <p className="fine mt-2">
              Scored includes every regular-season game. Counted includes only the weeks a player cracked your best
              starting lineup.
            </p>
            <button
              type="button"
              onClick={() => onBackToStory(selected)}
              className="mt-5 block w-full rounded-2xl bg-[#00ceb8] py-3 text-center font-bold text-[#11182a]"
            >
              Back to your story
            </button>
          </>
        ) : (
          <>
            <p className="fine mb-2">Tap a team to see how its draft board performed.</p>
            {draft.map((c) => {
              const t = teams.find((m) => m.rosterId === c.owner);
              if (!t) return null;
              return (
                <button
                  type="button"
                  key={c.owner}
                  onClick={() => choose(t)}
                  className="flex w-full items-center gap-2 border-t border-white/10 px-1 py-3 text-left"
                >
                  <b className="w-6 text-sm text-amber-200">{c.rank === 1 ? <Trophy size={19} /> : `#${c.rank}`}</b>
                  <Avatar src={t.avatar} alt={t.teamName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-bold leading-tight">{t.teamName}</div>
                    <div className="mt-1 text-[11px] text-slate-300">
                      Slot {c.slot} · {c.record} in replay
                    </div>
                  </div>
                  <b className="font-mono-stat text-sm text-[#62e9da]">{points(c.points)}</b>
                  <ChevronRight size={16} className="text-slate-400" />
                </button>
              );
            })}
          </>
        )}
      </main>
    </div>
  );
}
