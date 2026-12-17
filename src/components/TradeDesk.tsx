import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeftRight, ChevronDown, Info, Link2 } from 'lucide-react';
import type { LeagueDataset, ManagerData, TradeRecord, TradeReplayWeek, TradeSide, WrappedBundle } from '../types';
import type { StorySlideConfig } from './StoryEngine';
import { Avatar } from './Avatar';
import { AwardHeader, Medal } from './Medal';
import { KineticBackground } from './KineticBackground';
import { AnimatedNumber } from './AnimatedNumber';

const mint = '#2ce6c3';
const pink = '#ff839a';
const sideFor = (t: TradeRecord, id: number) => t.sides.find((s) => s.id === id)!;
const better = (a: TradeSide, b: TradeSide) => b.wins - a.wins || b.net - a.net;
const signed = (n: number, decimals = 0) => (n > 0 ? '+' : '') + n.toFixed(decimals);
const good = (s: TradeSide) => (s.wins || s.net) > 0;

function People({ side, heading }: { side: TradeSide; heading: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex shrink-0 -space-x-3">
        {side.received.slice(0, 4).map((p) => (
          <img
            key={p.id}
            src={p.photo || ''}
            alt=""
            crossOrigin={p.photo?.includes('sleepercdn.com') ? 'anonymous' : undefined}
            className="h-10 w-10 rounded-full bg-[#2d405e] object-cover ring-2 ring-[#182238]"
          />
        ))}
      </div>
      <div className="min-w-0">
        <div className="font-mono-stat text-[10px] uppercase tracking-wider text-slate-400">{heading}</div>
        <div className="mt-1 font-display text-sm font-bold leading-tight">
          {side.received.map((p) => p.name).join(' · ')}
          {side.picks.length > 0 && (
            <span className="text-sky-300">
              {side.received.length ? ' · ' : ''}
              {side.picks.join(', ')}
            </span>
          )}
          {side.cash > 0 && <span className="text-amber-300"> +${side.cash} FAAB</span>}
          {!side.received.length && !side.picks.length && !side.cash && 'No return listed'}
        </div>
      </div>
    </div>
  );
}

function Package({
  side,
  others,
  club,
  personal = false,
}: {
  side: TradeSide;
  others: TradeSide[];
  club: (n: number) => ManagerData;
  personal?: boolean;
}) {
  return (
    <div className="sleeper-card rounded-[20px] px-3.5 py-3">
      <People side={side} heading={personal ? 'You got' : `${club(side.id)?.displayName || 'Team'} got`} />
      {others.map((other) => (
        <div key={other.id}>
          <div className="my-2.5 border-t border-dashed border-white/15" />
          <People side={other} heading={`${club(other.id)?.displayName || 'Team'} got`} />
        </div>
      ))}
    </div>
  );
}

function keyWeek(side: TradeSide): TradeReplayWeek | undefined {
  if (!side.rows.length) return undefined;
  const sign = good(side) ? 1 : -1;
  return [...side.rows].sort((a, b) => sign * (b.flip - a.flip || b.delta - a.delta))[0];
}

function Pivot({ wk }: { wk: TradeReplayWeek }) {
  const label = (pts: number) => (pts > wk.opp ? 'W' : pts < wk.opp ? 'L' : 'T');
  return (
    <div className="rounded-2xl bg-[#0a1426]/75 p-3">
      <div className="mb-2 flex items-center justify-between font-mono-stat text-[10px] uppercase tracking-wider text-slate-300">
        <span>Week {wk.week} • Best lineup</span>
        <span>vs {wk.opp.toFixed(2)}</span>
      </div>
      {(
        [
          ['With deal', wk.after, wk.added],
          ['No deal', wk.before, wk.lost],
        ] as const
      ).map(([title, v, players]) => (
        <div className="flex items-center gap-2 border-t border-white/10 py-1.5 text-xs" key={title}>
          <div className="flex-1">
            <b>{title}</b>
            <div className="mt-0.5 text-[11px] text-slate-300">
              {players.map((p) => p.player).join(' + ') || 'Same starters'}
            </div>
          </div>
          <strong className="font-mono-stat text-sm">{v.toFixed(2)}</strong>
          <b className="font-display" style={{ color: v > wk.opp ? mint : pink }}>
            {label(v)}
          </b>
        </div>
      ))}
    </div>
  );
}

export function personalRanking(trades: TradeRecord[], id: number): TradeRecord[] {
  return trades
    .filter((t) => t.sides.some((s) => s.id === id && !s.reason && s.rows.length >= 2))
    .sort((a, b) => better(sideFor(a, id), sideFor(b, id)));
}

function Impact({
  t,
  side,
  trades,
  dataset,
}: {
  t: TradeRecord;
  side: TradeSide;
  trades: TradeRecord[];
  dataset: LeagueDataset;
}) {
  const [copied, setCopied] = useState(false);
  const [method, show] = useState(false);
  const managers = dataset.managers;
  const club = (id: number) => managers.find((m) => m.rosterId === id)!;
  const highlight = keyWeek(side);
  const others = t.sides.filter((x) => x !== side);
  const accent = good(side) ? mint : side.wins === 0 ? '#ffcb70' : pink;
  const best = personalRanking(trades, side.id);
  const title =
    best.length === 1
      ? 'Your trade replay'
      : best[0] === t
        ? good(side)
          ? 'Your best trade'
          : 'Your best trade?'
        : good(side)
          ? 'Your smaller win'
          : 'Your worst trade';

  const explanation = `We replayed your best legal lineup each week (${dataset.league.starterSlots.join(', ')}), then removed the arrivals and restored the players you sent. Both lineups face the actual opposing score and use perfect hindsight.`;
  const rules = `We stop at Week ${dataset.league.numWeeks} or if a traded player returns. FAAB and future draft picks are shown separately. Reversals, one-way deals, and samples under two weeks are excluded.`;

  async function copy() {
    const url = new URL(location.href);
    url.searchParams.set('slide', `trade-${t.n}`);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="relative flex h-full flex-col justify-between gap-3 px-5 pb-6 pt-22">
      <KineticBackground variant={good(side) ? 'verdict-blessed' : side.wins === 0 ? 'verdict-even' : 'verdict-cursed'} />
      <div className="relative">
        <div className="story-kicker flex items-center gap-2" style={{ color: accent }}>
          <ArrowLeftRight size={15} /> {t.date} • {side.rows.length} weeks replayed
        </div>
        <h2 className="headline">{title}</h2>
        <div className="mt-3 flex items-center gap-3">
          <div className="font-display text-[30px] font-black leading-none tracking-tight" style={{ color: accent }}>
            {side.wins === 0 ? (
              'Same record'
            ) : (
              <>
                <AnimatedNumber value={side.wins} prefix={side.wins > 0 ? '+' : ''} />{' '}
                {Math.abs(side.wins) === 1 ? 'win' : 'wins'}
              </>
            )}
          </div>
          <div className="border-l border-white/25 pl-3 text-[11px] leading-tight text-slate-300">
            Projected change
            <br />
            <b className="font-mono-stat text-white">{signed(side.net, 2)} lineup pts</b>
          </div>
        </div>
      </div>
      {method ? (
        <div className="sleeper-card rounded-2xl p-4 text-sm leading-relaxed text-slate-200">
          <p>{explanation}</p>
          <p className="mt-3">{rules}</p>
        </div>
      ) : (
        <>
          <Package side={side} others={others} club={club} personal />
          {highlight && <Pivot wk={highlight} />}
        </>
      )}
      <div>
        <p className="text-[15px] font-semibold leading-snug text-white">
          {side.note || 'The difference came down to who cracked the starting lineup.'}
        </p>
        <div className="flex items-baseline justify-between gap-1">
          <button
            type="button"
            data-pause=""
            onClick={() => show(!method)}
            className="flex items-center gap-1.5 pb-1 pt-3 text-xs font-bold text-slate-300"
          >
            <Info size={14} />
            {method ? 'Back to the deal' : 'How we replayed it'}
          </button>
          <button
            type="button"
            data-pause=""
            onClick={copy}
            className="flex items-center gap-1 text-xs font-bold text-[#6ce7dd]"
          >
            <Link2 size={14} />
            {copied ? 'Copied!' : 'Copy trade'}
          </button>
        </div>
      </div>
    </div>
  );
}

function tradeScene(
  t: TradeRecord,
  trades: TradeRecord[],
  dataset: LeagueDataset,
  id: number,
  label: string
): StorySlideConfig {
  const side = sideFor(t, id);
  const manager = dataset.managers.find((m) => m.rosterId === id)!;
  const other = t.sides.find((s) => s !== side);
  const accent = good(side) ? mint : pink;
  return {
    id: `trade-${t.n}`,
    label,
    ambientColor: accent,
    durationMs: 21000,
    shareCard: {
      kind: 'stat',
      filename: `sleeper-wrapped-${manager.slug}-trade-${t.n}.png`,
      accent,
      kicker: `${label} • ${t.date}`,
      title: manager.teamName,
      subtitle: `${side.rows.length} weeks replayed`,
      heroValue: `${signed(side.wins)} W`,
      heroLabel: `${signed(side.net, 2)} LINEUP PTS`,
      quote: side.note,
      avatar: manager.avatar,
      fallbackAvatar: manager.fallbackAvatar,
      rows: [
        { label: 'Got', value: side.received.map((p) => p.name).join(', ') || 'Picks/FAAB' },
        ...(other ? [{ label: 'Sent', value: other.received.map((p) => p.name).join(', ') || 'Picks/FAAB' }] : []),
      ],
      leagueName: dataset.league.name,
      seasonLabel: `FANTASY WRAPPED ${dataset.league.season} • ${dataset.league.weeksCovered}`,
    },
    render: () => <Impact t={t} side={side} trades={trades} dataset={dataset} />,
  };
}

export function personalDeals(m: ManagerData, bundle: WrappedBundle): StorySlideConfig[] {
  const deals = personalRanking(bundle.trades, m.rosterId);
  if (!deals.length) return [];
  if (deals.length === 1) return [tradeScene(deals[0], bundle.trades, bundle.dataset, m.rosterId, 'TRADE REPLAY')];
  const worst = deals[deals.length - 1];
  return [
    tradeScene(
      worst,
      bundle.trades,
      bundle.dataset,
      m.rosterId,
      good(sideFor(worst, m.rosterId)) ? 'TRADE REPLAY' : 'YOUR WORST TRADE'
    ),
    tradeScene(deals[0], bundle.trades, bundle.dataset, m.rosterId, 'YOUR BEST TRADE'),
  ];
}

type RankedDeal = { trade: TradeRecord; side: TradeSide };

function LeagueTrade({
  dataset,
  ranked,
  best,
  story,
}: {
  dataset: LeagueDataset;
  ranked: RankedDeal[];
  best: boolean;
  story: string;
}) {
  const { trade, side } = ranked[0];
  const teams = dataset.managers;
  const club = (id: number) => teams.find((m) => m.rosterId === id)!;
  const others = trade.sides.filter((s) => s !== side);
  const flips = side.rows.filter((r) => r.flip !== 0);
  const [week, setWeek] = useState<TradeReplayWeek>();
  const [details, setDetails] = useState(false);
  const accent = best ? mint : pink;
  const focus = club(side.id);
  const reduced = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div className="relative flex h-full flex-col justify-between px-5 pb-6 pt-22">
      <KineticBackground variant={best ? 'verdict-blessed' : 'verdict-cursed'} />
      <div className="relative">
        <AwardHeader category={best ? 'Best trade' : 'Worst trade'} period={trade.date} />
        <div className="league-deal flex items-center justify-center gap-2">
          <Medal photo={focus.avatar} name={focus.teamName} />
          <motion.div
            initial={reduced ? false : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.22, ease }}
            className="mt-2 flex items-center gap-3"
          >
            <div className="text-xs text-slate-200">
              <b className="font-display text-xl">{focus.teamName}</b>
              <strong className="block font-display text-3xl tracking-tight" style={{ color: accent }}>
                {signed(side.wins)} wins
              </strong>
              Estimate • {side.rows.length} weeks replayed
            </div>
          </motion.div>
        </div>
      </div>
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.32, ease }}
      >
        <Package side={side} others={others} club={club} />
      </motion.div>
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.44, ease }}
        className="relative"
      >
        {flips.length > 0 && (
          <>
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-300">
              <span>Games that flipped in the replay</span>
              <span>Tap a week</span>
            </div>
            <div className="flex gap-1.5">
              {flips.map((row) => (
                <button
                  key={row.week}
                  data-pause=""
                  aria-pressed={week === row}
                  onClick={() => {
                    setWeek(week === row ? undefined : row);
                    setDetails(false);
                  }}
                  className="flex-1 rounded-xl border border-white/10 bg-[#101829]/80 px-1 py-2 font-mono-stat text-xs aria-pressed:border-white"
                >
                  W{row.week} <b style={{ color: row.flip > 0 ? mint : pink }}>{row.flip > 0 ? 'L→W' : 'W→L'}</b>
                </button>
              ))}
            </div>
          </>
        )}
        <p className="mt-2 text-[14px] font-medium leading-snug">{story || side.note}</p>
      </motion.div>
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.56, ease }}
        className="relative"
      >
        {details ? (
          <div className="sleeper-card rounded-2xl p-3 text-xs leading-relaxed">
            Optimal lineups replayed before and after each deal against actual opponent scores. FAAB and future draft
            picks are shown separately. Reversals, one-way deals, and samples under two weeks are excluded.
          </div>
        ) : week ? (
          <Pivot wk={week} />
        ) : (
          <div className="sleeper-card rounded-2xl px-3 py-2">
            <div className="flex justify-between py-1 font-mono-stat text-[10px] uppercase text-slate-300">
              <span>Tiebreak • Lineup points</span>
              <span>Wins / Pts</span>
            </div>
            {ranked.slice(0, 3).map(({ trade: t, side: s }, i) => {
              const partner = t.sides.find((o) => o.id !== s.id);
              return (
                <div className="flex items-center gap-2 border-t border-white/10 py-1.5" key={`${t.n}-${s.id}`}>
                  <span className="font-mono-stat text-xs text-slate-400">#{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-[13px] font-bold leading-tight">{club(s.id).teamName}</div>
                    <div className="text-[10px] text-slate-300">
                      {partner ? `vs ${club(partner.id)?.displayName}` : 'Trade'} • {t.date}
                    </div>
                  </div>
                  <b className="font-mono-stat text-[12px]" style={{ color: accent }}>
                    {signed(s.wins)} W
                  </b>
                  <span className="w-14 text-right font-mono-stat text-[11px]">{signed(s.net, 2)}</span>
                </div>
              );
            })}
          </div>
        )}
        <div className="mt-2 flex justify-between text-xs text-slate-200">
          <button
            data-pause=""
            onClick={() => {
              setDetails(!details);
              setWeek(undefined);
            }}
            className="flex items-center gap-1 py-1"
          >
            <Info size={14} />
            {details ? 'Show top three' : 'How we replayed it'}
          </button>
          {week && (
            <button data-pause="" className="py-1" onClick={() => setWeek(undefined)}>
              Show top three
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export function leagueDeals(bundle: WrappedBundle): StorySlideConfig[] {
  const { dataset, trades, recordStories } = bundle;
  const teams = dataset.managers;
  const all = trades.flatMap((trade) =>
    trade.sides.filter((s) => !s.reason && s.rows.length >= 2).map((side) => ({ trade, side }))
  );
  const slides: StorySlideConfig[] = [];
  for (const best of [true, false]) {
    const ranked = all
      .filter(({ side }) => (best ? side.wins > 0 : side.wins < 0))
      .sort((a, b) => better(a.side, b.side) * (best ? 1 : -1));
    if (!ranked.length) continue;
    const winner = ranked[0].side;
    const club = teams.find((t) => t.rosterId === winner.id);
    if (!club) continue;
    const story = best ? recordStories.bestTrade : recordStories.worstTrade;
    slides.push({
      award: {
        category: best ? 'Best trade' : 'Worst trade',
        recipient: club.teamName,
        photo: club.avatar,
        stat: signed(winner.wins),
        unit: 'est. wins',
      },
      id: best ? `trade-${ranked[0].trade.n}` : 'worst-trade',
      label: best ? 'BEST TRADE' : 'WORST TRADE',
      ambientColor: best ? mint : pink,
      durationMs: 22000,
      shareCard: {
        kind: 'award',
        filename: `sleeper-wrapped-${best ? 'best' : 'worst'}-trade.png`,
        accent: best ? mint : pink,
        kicker: `LEAGUE HONORS • ${best ? 'BEST TRADE' : 'WORST TRADE'}`,
        title: club.teamName,
        subtitle: `${ranked[0].trade.date} • ${winner.rows.length} weeks replayed`,
        heroValue: `${signed(winner.wins)} W`,
        heroLabel: `${signed(winner.net, 2)} OPTIMAL LINEUP PTS`,
        quote: story,
        avatar: club.avatar,
        fallbackAvatar: club.fallbackAvatar,
        leagueName: dataset.league.name,
        seasonLabel: `FANTASY WRAPPED ${dataset.league.season} • ${dataset.league.weeksCovered}`,
      },
      render: () => <LeagueTrade dataset={dataset} ranked={ranked} best={best} story={story} />,
    });
  }
  return slides;
}

function Breakdown({ side, manager }: { side: TradeSide; manager: ManagerData }) {
  const [selected, pick] = useState<number>();
  const week = side.rows.find((r) => r.week === selected) ?? keyWeek(side);
  if (side.reason || !week) {
    return (
      <p className="fine py-2">
        {manager.displayName} • {side.reason || 'Unranked'}
      </p>
    );
  }
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-2">
        <b className="truncate text-sm">{manager.displayName}</b>
        <span className="shrink-0 font-mono-stat text-[11px]" style={{ color: good(side) ? mint : pink }}>
          {signed(side.wins)} net W • {signed(side.net, 2)} pts
        </span>
      </div>
      <div className="my-2 flex flex-wrap gap-1">
        {side.rows.map((r) => (
          <button
            className="w-10 rounded-lg bg-white/10 py-2 text-[11px] font-bold aria-pressed:bg-[#00ceb8] aria-pressed:text-[#0b1120]"
            key={r.week}
            aria-pressed={r === week}
            onClick={() => pick(r.week)}
          >
            W{r.week}
          </button>
        ))}
      </div>
      <Pivot wk={week} />
      {side.note && <p className="fine mt-2">{side.note}</p>}
    </div>
  );
}

export function TradeDesk({ dataset, trades }: { dataset: LeagueDataset; trades: TradeRecord[] }) {
  const managers = dataset.managers;
  const [filter, setFilter] = useState(0);
  const club = (id: number) => managers.find((m) => m.rosterId === id)!;

  function top(t: TradeRecord) {
    return filter
      ? sideFor(t, filter)
      : [...t.sides].sort((a, b) => Number(!!a.reason) - Number(!!b.reason) || better(a, b))[0];
  }

  const list = trades
    .filter((t) => !filter || t.sides.some((s) => s.id === filter))
    .sort((a, b) => Number(!!top(a).reason) - Number(!!top(b).reason) || better(top(a), top(b)));

  const filteredManager = filter ? club(filter) : null;

  return (
    <div>
      <div className="story-kicker text-[#2ce6c3]">
        {trades.length} {trades.length === 1 ? 'trade' : 'trades'} • {dataset.league.weeksCovered}
      </div>
      <h2 className="headline">The trade desk</h2>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        Pick a team to rank its deals or replay both sides week by week. Each row shows the estimated change for the
        first team listed.
      </p>
      {trades.length > 0 && (
        <select
          className="sleeper-card-solid my-5 w-full rounded-xl px-3 py-3 text-sm font-bold text-white"
          aria-label="Filter trades by team"
          value={filter}
          onChange={(e) => setFilter(+e.target.value)}
        >
          <option value={0}>All teams • Best returns first</option>
          {managers.map((m) => (
            <option key={m.rosterId} value={m.rosterId}>
              {m.teamName} ({m.trades})
            </option>
          ))}
        </select>
      )}
      {!list.length && (
        <div className="sleeper-card-solid mt-5 rounded-2xl p-5 text-center">
          <p className="story-quote">
            {filteredManager
              ? `${filteredManager.teamName} made zero trades all season. Trust the roster or afraid to press accept?`
              : 'Zero completed trades this season. Everybody held their cards.'}
          </p>
        </div>
      )}
      {list.map((t) => {
        const side = top(t);
        const others = t.sides.filter((s) => s !== side);
        const a = club(side.id);
        const b = others[0] ? club(others[0].id) : a;
        const summaryPlayers = t.sides
          .flatMap((s) => [...s.received.map((p) => p.name.split(' ').slice(-1)[0]), ...s.picks])
          .join(', ');
        return (
          <details
            key={`${filter}-${t.n}`}
            className="sleeper-card-solid group mb-3 overflow-hidden rounded-2xl"
          >
            <summary className="flex cursor-pointer list-none items-center gap-2.5 p-3.5">
              <div className="flex -space-x-2">
                <Avatar src={a?.avatar} alt={a?.teamName || ''} size="xs" />
                <Avatar src={b?.avatar} alt={b?.teamName || ''} size="xs" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-sm font-bold">
                  {t.sides.map((s) => club(s.id)?.displayName || `Team ${s.id}`).join(' ↔ ')}
                </div>
                <div className="mt-1 truncate text-[11px] text-slate-400">
                  {t.date} • {summaryPlayers || 'Draft picks / FAAB'}
                </div>
              </div>
              <div
                className="max-w-24 text-right font-mono-stat text-[11px]"
                style={{ color: side.reason ? '#afbed2' : good(side) ? mint : pink }}
              >
                {side.reason || (
                  <>
                    <b>{signed(side.wins)} net W</b>
                    <br />
                    {signed(side.net, 2)} pts
                  </>
                )}
              </div>
              <ChevronDown size={15} className="group-open:rotate-180" />
            </summary>
            <div className="p-3 pt-0">
              <Package side={side} others={others} club={club} />
              {[side, ...others].map((s) => {
                const mgr = club(s.id);
                return mgr ? <Breakdown key={s.id} side={s} manager={mgr} /> : null;
              })}
            </div>
          </details>
        );
      })}
    </div>
  );
}
