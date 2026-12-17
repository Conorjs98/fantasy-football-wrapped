import type { CSSProperties } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { LeagueDataset, ManagerData, WrappedBundle } from '../types';
import { Avatar } from './Avatar';
import { AnimatedNumber } from './AnimatedNumber';
import { AwardHeader, Medal } from './Medal';
import type { StorySlideConfig } from './StoryEngine';
import { formatRecord } from '../utils/leagueMedian';

type Entry = { name: string; detail: string; photo: string | null; value: number | string };

interface Award {
  id: string;
  category: string;
  story: string;
  entries: Entry[];
  accent: string;
  unit: string;
  period?: string;
  bid?: boolean;
}

function RecordSlideView({ award, season }: { award: Award; season: string }) {
  const reduced = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;
  const { category, accent, entries, story, unit, period = season } = award;
  const [winner, ...others] = entries;
  const format = (v: Entry['value']) => (typeof v === 'string' ? v : award.bid ? `$${v}` : v.toFixed(2));

  return (
    <div
      className="award-stage relative flex h-full flex-col justify-between px-5"
      style={{ '--award': accent } as CSSProperties}
    >
      <AwardHeader category={category} period={period} />
      <div className="relative text-center">
        <Medal photo={winner.photo} name={winner.name} />
        <motion.h3
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.24, ease }}
          className="mt-1 font-display text-[clamp(22px,7cqw,32px)] font-extrabold leading-tight tracking-tight"
        >
          {winner.name}
        </motion.h3>
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.32, ease }}
          className="mt-0.5 text-[13px] text-slate-300"
        >
          {winner.detail}
        </motion.div>
        <motion.div
          initial={reduced ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.48, delay: 0.4, ease }}
          className="mt-1 flex items-baseline justify-center gap-2"
          style={{ color: accent }}
        >
          <strong className="font-display text-[clamp(36px,6.5cqh,58px)] font-black leading-none tracking-tight">
            {typeof winner.value === 'string' ? (
              winner.value
            ) : (
              <AnimatedNumber value={winner.value} decimals={award.bid ? 0 : 2} prefix={award.bid ? '$' : ''} />
            )}
          </strong>
          <span className="font-mono-stat text-xs uppercase">{unit}</span>
        </motion.div>
      </div>
      <motion.p
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.52, ease }}
        className="award-caption text-pretty text-center text-[15px] leading-snug text-slate-100"
      >
        {story}
      </motion.p>
      {others.length > 0 && (
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.6, ease }}
          className="award-list rounded-[20px] border border-white/10 bg-[#192640ed] px-3.5 py-3"
        >
          <div className="flex items-center justify-between pb-1.5 font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#ffda88]">
            <span>Also nominated</span>
            <span>{unit}</span>
          </div>
          {others.map((row, i) => (
            <motion.div
              key={i}
              className="award-entry flex items-center gap-2 border-t border-white/10 py-2"
              initial={reduced ? false : { opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.68 + i * 0.09, ease }}
            >
              <b className="font-mono-stat text-xs text-slate-400">#{i + 2}</b>
              <Avatar src={row.photo} alt={row.name} size="xs" />
              <div className="min-w-0 flex-1">
                <div className="font-display text-[14px] font-bold leading-tight">{row.name}</div>
                <div className="mt-0.5 text-[11px] leading-snug text-slate-300">{row.detail}</div>
              </div>
              <strong className="font-mono-stat text-[13px]">{format(row.value)}</strong>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}

function recordSlide(award: Award, dataset: LeagueDataset): StorySlideConfig {
  const { category, accent, entries, unit } = award;
  const [winner, ...others] = entries;
  const format = (v: Entry['value']) => (typeof v === 'string' ? v : award.bid ? `$${v}` : v.toFixed(2));
  return {
    id: award.id,
    label: category.toUpperCase(),
    durationMs: 18500,
    ambientColor: accent,
    award: { category, recipient: winner.name, photo: winner.photo, stat: format(winner.value), unit },
    shareCard: {
      kind: 'award',
      filename: `sleeper-wrapped-award-${award.id}.png`,
      accent,
      kicker: `LEAGUE HONORS • ${category.toUpperCase()}`,
      title: winner.name,
      subtitle: winner.detail,
      heroValue: format(winner.value),
      heroLabel: unit,
      quote: award.story,
      avatar: winner.photo,
      rows: others.slice(0, 3).map((o, idx) => ({
        label: `#${idx + 2} ${o.name}`,
        sub: o.detail,
        value: `${format(o.value)} ${unit}`,
      })),
      leagueName: dataset.league.name,
      seasonLabel: `FANTASY WRAPPED ${dataset.league.season} • ${dataset.league.weeksCovered}`,
    },
    render: () => <RecordSlideView award={award} season={dataset.league.season} />,
  };
}

const mint = '#54efd1';
const pink = '#ff93ae';
const gold = '#ffcf69';
const sky = '#8edfff';
const lilac = '#c4adff';

export function recordSlides(bundle: WrappedBundle): StorySlideConfig[] {
  const { dataset, highlights, waivers, recordStories } = bundle;
  const teams = dataset.managers;
  const { capabilities, faabBudget } = dataset.league;
  const teamFor = (id: number) => teams.find((m) => m.rosterId === id)!;
  const scores = teams.flatMap((team) => team.weeks.map((w) => ({ ...w, team })));
  const highest = [...scores].sort((a, b) => b.pts - a.pts);
  const games = scores
    .filter((w) => !w.isBye && w.won)
    .map((w) => ({ ...w, margin: Math.round((w.pts - w.oppPts) * 100) / 100 }))
    .sort((a, b) => a.margin - b.margin);

  const lineup = (w: (typeof scores)[number]): Entry => ({
    name: w.team.teamName,
    detail: w.isBye ? `Week ${w.week} · Bye week` : `Week ${w.week} · vs ${w.oppName}`,
    photo: w.team.avatar,
    value: w.pts,
  });

  const result = (w: (typeof games)[number], loss = false): Entry => {
    const opponent = teams.find((t) => t.rosterId === w.oppRosterId) || teams.find((t) => t.displayName === w.oppName);
    const subject = loss && opponent ? opponent : w.team;
    return {
      name: subject.teamName,
      photo: subject.avatar,
      value: w.margin,
      detail: `W${w.week} · vs ${loss ? w.team.displayName : w.oppName} · ${(loss ? w.oppPts : w.pts).toFixed(2)}–${(loss ? w.pts : w.oppPts).toFixed(2)}`,
    };
  };

  const player = (p: (typeof highlights.players)[number]): Entry => ({
    name: p.name,
    detail: `${teamFor(p.owner)?.teamName || 'Team'} · Week ${p.week}`,
    photo: p.photo,
    value: p.value,
  });

  const pickups = waivers
    .filter((c) => c.best !== null)
    .map((c) => ({ ...c.best!, owner: c.owner }))
    .sort((a, b) => b.total - a.total || a.bid - b.bid);
  const misses = waivers
    .filter((c) => c.worst !== null)
    .map((c) => ({ ...c.worst!, owner: c.owner }))
    .sort((a, b) => a.total - b.total || b.bid - a.bid);
  const pickup = (p: (typeof pickups)[number]): Entry => ({
    name: p.name,
    photo: p.photo,
    value: p.total,
    detail: `${teamFor(p.owner)?.teamName || 'Team'}${capabilities.hasFaab ? ` · $${p.bid}` : ''} · ${p.starts.length} ${p.starts.length === 1 ? 'start' : 'starts'}`,
  });

  const slides: StorySlideConfig[] = [];

  if (highest.length) {
    slides.push(
      recordSlide(
        {
          id: 'highest-week',
          category: 'Highest week',
          accent: mint,
          unit: 'points',
          entries: highest.slice(0, 4).map(lineup),
          story: recordStories.highestWeek,
        },
        dataset
      )
    );
    slides.push(
      recordSlide(
        {
          id: 'lowest-week',
          category: 'Lowest week',
          accent: pink,
          unit: 'points',
          entries: highest.slice(-4).reverse().map(lineup),
          story: recordStories.lowestWeek,
        },
        dataset
      )
    );
  }

  if (games.length) {
    slides.push(
      recordSlide(
        {
          id: 'closest-game',
          category: 'Narrowest win',
          accent: gold,
          unit: 'margin',
          entries: games.slice(0, 4).map((w) => result(w)),
          story: recordStories.closestGame,
        },
        dataset
      )
    );
    slides.push(
      recordSlide(
        {
          id: 'blowout',
          category: 'Biggest loss',
          accent: pink,
          unit: 'margin',
          entries: games.slice(-4).reverse().map((w) => result(w, true)),
          story: recordStories.blowout,
        },
        dataset
      )
    );
  }

  if (highlights.players.length) {
    slides.push(
      recordSlide(
        {
          id: 'player-game',
          category: 'Top player game',
          accent: sky,
          unit: 'points',
          entries: highlights.players.map(player),
          story: recordStories.playerGame,
        },
        dataset
      )
    );
  }

  if (capabilities.hasFaab && highlights.bids.length) {
    slides.push(
      recordSlide(
        {
          id: 'highest-bid',
          category: 'Highest FAAB bid',
          accent: gold,
          unit: 'FAAB',
          bid: true,
          entries: highlights.bids.map((p) => ({
            ...player(p),
            detail: `${teamFor(p.owner)?.teamName || 'Team'} · ${Math.round((p.value / Math.max(1, faabBudget)) * 100)}% of budget`,
          })),
          story: recordStories.highestBid,
        },
        dataset
      )
    );
  }

  if (pickups.length) {
    slides.push(
      recordSlide(
        {
          id: 'best-waiver',
          category: 'Best waiver pickup',
          accent: mint,
          unit: 'starter pts',
          entries: pickups.slice(0, 4).map(pickup),
          story: recordStories.bestWaiver,
        },
        dataset
      )
    );
  }

  if (misses.length) {
    slides.push(
      recordSlide(
        {
          id: 'worst-waiver',
          category: 'Worst waiver pickup',
          accent: pink,
          unit: 'starter pts',
          entries: misses.slice(0, 4).map(pickup),
          story: recordStories.worstWaiver,
        },
        dataset
      )
    );
  }

  return slides;
}

export function seasonSlides(bundle: WrappedBundle): StorySlideConfig[] {
  const { dataset, injuries, draft, recordStories } = bundle;
  const teams = dataset.managers;
  const byRecord = [...teams].sort(
    (a, b) => b.wins + b.ties * 0.5 - (a.wins + a.ties * 0.5) || b.pfOfficial - a.pfOfficial
  );
  const period = 'Final standings';
  const club = (id: number) => teams.find((m) => m.rosterId === id)!;
  const finish = (m: ManagerData): Entry => ({
    name: m.teamName,
    detail: `@${m.displayName} · ${m.pfOfficial.toFixed(2)} pts`,
    photo: m.avatar,
    value: formatRecord(m.wins, m.losses, m.ties),
  });

  const slides: StorySlideConfig[] = [];

  if (dataset.league.capabilities.hasInjuries && injuries.some((r) => r.points > 0)) {
    slides.push(
      recordSlide(
        {
          id: 'injuries',
          category: 'Most painful injuries',
          period: 'Injury replay',
          accent: pink,
          unit: 'est. pts lost',
          entries: injuries
            .filter((r) => r.points > 0)
            .slice(0, 4)
            .map((row) => ({
              name: club(row.owner).teamName,
              photo: club(row.owner).avatar,
              detail: `${row.events.length} weeks affected · ${row.wins} potential ${row.wins === 1 ? 'win' : 'wins'}`,
              value: row.points,
            })),
          story: recordStories.injuries,
        },
        dataset
      )
    );
  }

  if (dataset.league.capabilities.hasDraftReplay && draft.length >= 2) {
    const draftTeam = (d: (typeof draft)[number]): Entry => ({
      name: club(d.owner).teamName,
      photo: club(d.owner).avatar,
      detail: `Draft slot ${d.slot} · ${d.record} in the draft replay`,
      value: d.points,
    });
    const lateFloor = Math.max(6, draft[0].rounds - 4);
    const late = draft
      .flatMap((d) => d.picks.filter((p) => p.round >= lateFloor).map((p) => ({ ...p, owner: d.owner })))
      .sort((a, b) => b.counted - a.counted)
      .slice(0, 4);

    if (late.length) {
      slides.push(
        recordSlide(
          {
            id: 'late-round',
            category: 'Late-round MVP',
            unit: 'draft pts',
            accent: lilac,
            period: `Rounds ${lateFloor}–${draft[0].rounds}`,
            entries: late.map((p) => ({
              name: p.name,
              photo: p.photo,
              detail: `${club(p.owner).teamName} · Round ${p.round}`,
              value: p.counted,
            })),
            story: recordStories.lateRound,
          },
          dataset
        )
      );
    }

    slides.push(
      recordSlide(
        {
          id: 'worst-draft',
          category: 'Worst drafted team',
          accent: pink,
          period,
          unit: 'draft pts',
          entries: draft.slice(-4).reverse().map(draftTeam),
          story: recordStories.worstDraft,
        },
        dataset
      )
    );
    slides.push(
      recordSlide(
        {
          id: 'best-draft',
          category: 'Best drafted team',
          accent: gold,
          period,
          unit: 'draft pts',
          entries: draft.slice(0, 4).map(draftTeam),
          story: recordStories.bestDraft,
        },
        dataset
      )
    );
  }

  slides.push(
    recordSlide(
      {
        id: 'worst-team',
        category: 'Worst regular-season team',
        accent: pink,
        period,
        unit: 'record',
        entries: byRecord.slice(-4).reverse().map(finish),
        story: recordStories.worstTeam,
      },
      dataset
    )
  );
  slides.push(
    recordSlide(
      {
        id: 'best-team',
        category: 'Best regular-season team',
        accent: gold,
        period,
        unit: 'record',
        entries: byRecord.slice(0, 4).map(finish),
        story: recordStories.bestTeam,
      },
      dataset
    )
  );

  return slides;
}
