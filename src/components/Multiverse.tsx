import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowLeftRight, ArrowRight, CalendarDays, ChevronDown, Shuffle, Users } from 'lucide-react';
import type { ManagerData as Team, WrappedBundle } from '../types';
import type { StorySlideConfig } from './StoryEngine';
import { personalRanking } from './TradeDesk';
import { Avatar } from './Avatar';
import { KineticBackground } from './KineticBackground';
import { formatRecord } from '../utils/leagueMedian';

type Game = { week: number; score: number; opponent: number; rival: string; isBye?: boolean };
type Mode = 'Schedule' | 'Lineup' | 'Undo trade';
type Scenario = { kept?: string; label: string; description: string; original: Game[]; alternate: Game[]; note: string };

const result = (game: Game) =>
  game.isBye ? 0 : Math.sign(Math.round(game.score * 100) - Math.round(game.opponent * 100));
const played = (games: Game[]) => games.filter((g) => !g.isBye);
const wins = (games: Game[]) => played(games).filter((g) => result(g) > 0).length;
const difference = (s: Scenario) => wins(s.alternate) - wins(s.original);

function record(games: Game[]) {
  const active = played(games);
  const w = wins(active);
  const ties = active.filter((g) => result(g) === 0).length;
  return formatRecord(w, active.length - w - ties, ties);
}

export function scenarios(team: Team, bundle: WrappedBundle): Record<Mode, Scenario[]> {
  const teams = bundle.dataset.managers;
  const original: Game[] = team.weeks.map((w) => ({
    week: w.week,
    score: w.pts,
    opponent: w.oppPts,
    rival: w.oppTeam,
    isBye: w.isBye,
  }));
  const schedules = teams
    .filter((m) => m !== team)
    .map((other) => {
      const alternate = team.weeks.map((tw, i) => {
        const ow = other.weeks.find((w) => w.week === tw.week) ?? other.weeks[i];
        if (!ow || ow.oppRosterId === team.rosterId) return original[i];
        if (ow.isBye) {
          return { week: tw.week, score: original[i].score, opponent: 0, rival: 'Bye week', isBye: true };
        }
        return { week: tw.week, score: original[i].score, opponent: ow.oppPts, rival: ow.oppTeam, isBye: false };
      });
      return {
        label: other.teamName,
        original,
        alternate,
        description: `Borrow ${other.teamName}'s schedule.`,
        note: 'Same scores. New opponents. When you played each other, that matchup stays put.',
      };
    })
    .sort((a, b) => difference(b) - difference(a));

  const lineups: Scenario[] = [];
  if (!bundle.dataset.league.capabilities.isBestBall) {
    const teamChanges = bundle.highlights.changes[team.rosterId] || [];
    for (const change of teamChanges) {
      const idx = team.weeks.findIndex((w) => w.week === change.week);
      if (idx === -1) continue;
      const alternate = original.map((g, i) => (i === idx ? { ...g, score: change.score } : g));
      const margin = change.score - original[idx].opponent;
      lineups.push({
        label: `Week ${change.week} · ${change.incoming}`,
        original,
        alternate,
        description: `Start ${change.incoming} over ${change.out}.`,
        note: change.flip
          ? `One switch adds ${(change.gain / 100).toFixed(2)} points and turns a loss into ${margin === 0 ? 'a tie.' : `a win by ${margin.toFixed(2)}.`}`
          : `Even with ${(change.gain / 100).toFixed(2)} extra points, the winner stays the same. Nothing else changes.`,
      });
    }
    lineups.push({
      label: 'Every week · Perfect lineup',
      description: 'Make every start and sit decision perfectly.',
      original,
      alternate: team.weeks.map((w, i) => ({ ...original[i], score: w.optPts })),
      note: 'Full hindsight. We pick the best legal lineup each week from the players on your roster. Your opponent keeps the score they actually posted.',
    });
  }

  const undone = personalRanking(bundle.trades, team.rosterId)
    .filter((t) => {
      const side = t.sides.find((s) => s.id === team.rosterId);
      return Boolean(side && side.rows.length > 0 && t.sides.some((s) => s !== side));
    })
    .map((t) => {
      const side = t.sides.find((s) => s.id === team.rosterId)!;
      const other = t.sides.find((s) => s !== side)!;
      const games = (key: 'before' | 'after') =>
        original.map((game) => {
          const replay = side.rows.find((r) => r.week === game.week);
          return replay ? { ...game, score: replay[key] } : game;
        });
      return {
        kept: other.received.map((p) => p.name).join(' + '),
        label: `${t.date} · ${teams.find((m) => m.rosterId === other.id)?.teamName || 'Partner'}`,
        description: `Keep ${other.received.map((p) => p.name).join(' + ')} instead of ${side.received.map((p) => p.name).join(' + ')}.`,
        original: games('after'),
        alternate: games('before'),
        note: `Both records use your best lineup in Weeks ${side.rows[0].week}–${side.rows.at(-1)!.week}. Other weeks stay as played.`,
      };
    })
    .sort((a, b) => Math.abs(difference(b)) - Math.abs(difference(a)) || difference(b) - difference(a));

  return { Schedule: schedules, Lineup: lineups, 'Undo trade': undone };
}

function focusWeek(s: Scenario) {
  const gap = (i: number) => {
    const a = s.original[i];
    const b = s.alternate[i];
    if (a.isBye && b.isBye) return -1;
    if (a.isBye !== b.isBye) return 1000 + (result(b) > 0 ? 500 : 0);
    const flip = result(b) - result(a);
    return Math.abs(flip) * 1000 + (flip > 0 ? 500 : 0) + Math.abs(b.score - b.opponent - (a.score - a.opponent));
  };
  return s.alternate.reduce((best, _, i) => (gap(i) > gap(best) ? i : best), 0);
}

function Simulator({
  options,
  hasLeagueMedian,
}: {
  options: Record<Mode, Scenario[]>;
  hasLeagueMedian: boolean;
}) {
  const [mode, setMode] = useState<Mode>('Schedule');
  const [index, pick] = useState(0);
  const [week, selectWeek] = useState<number>();
  const list = options[mode];
  const scenario = list[index] || list[0];
  if (!scenario) return null;
  const { original, alternate, description, note } = scenario;
  const changed = difference(scenario);
  const focus = week ?? focusWeek(scenario);
  const trade = mode === 'Undo trade';
  const schedules = mode === 'Schedule';
  const color = changed > 0 ? '#42edd2' : changed < 0 ? '#ff90aa' : '#91cbff';
  const choices = (Object.keys(options) as Mode[]).filter((k) => options[k].length > 0);
  const before = trade ? 'With trade' : hasLeagueMedian ? 'Actual (H2H)' : 'Actual';
  const after = trade ? 'No trade' : 'What if';

  function choose(i: number) {
    pick(i);
    selectWeek(undefined);
  }

  return (
    <div className="grid gap-4" data-simulator="">
      <div className="grid gap-2">
        <div className="flex rounded-2xl bg-[#08162b]/80 p-1">
          {choices.map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={mode === k}
              onClick={() => {
                setMode(k);
                choose(0);
              }}
              className="flex-1 rounded-xl py-2.5 font-display text-[13px] font-bold aria-pressed:bg-[#45e4d0] aria-pressed:text-[#0b1c30]"
            >
              {k}
            </button>
          ))}
        </div>
        <div className="relative">
          <select
            aria-label={`Choose ${mode.toLowerCase()}`}
            className="block w-full appearance-none rounded-xl border border-sky-300/40 bg-[#1a3151] py-3 pl-3 pr-9 font-display text-[16px] font-semibold"
            value={index}
            onChange={(e) => choose(Number(e.target.value))}
          >
            {list.map((s, i) => (
              <option key={i} value={i}>
                {s.label} · {record(s.alternate)}
              </option>
            ))}
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute right-3 top-3.5" />
        </div>
        {schedules && list.length > 1 && (
          <div className="flex gap-2">
            {[0, list.length - 1].map((i) => (
              <button
                key={i}
                aria-pressed={index === i}
                className="flex-1 rounded-xl bg-white/10 py-2 text-xs font-bold aria-pressed:bg-sky-300/30"
                onClick={() => choose(i)}
              >
                {i ? 'Worst' : 'Best'} draw · {record(list[i].alternate)}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="sleeper-card rounded-[22px] p-4">
        <p className="font-display text-[17px] font-bold leading-tight" aria-live="polite">
          {description}
        </p>
        <div className="relative flex items-center justify-around gap-3 py-3">
          {([original, alternate] as Game[][]).map((games, i) => (
            <div key={i} className="flex-1 text-center">
              <div className="story-kicker text-slate-300">{i ? after : before}</div>
              <motion.div
                key={mode + index}
                initial={{ y: 5, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="font-display text-[36px] font-black leading-tight"
                style={{ color: i ? color : 'white' }}
              >
                {record(games)}
              </motion.div>
            </div>
          ))}
          <ArrowRight className="absolute text-slate-400" size={20} />
        </div>
        <div className="flex items-center justify-between gap-1 text-[11px] text-slate-300">
          <span>Tap a week to compare</span>
          <b style={{ color }}>
            {changed === 0 ? 'Same win total' : `${changed > 0 ? '+' : ''}${changed} ${Math.abs(changed) === 1 ? 'win' : 'wins'}`}
          </b>
        </div>
        <div className="my-3 grid grid-cols-7 gap-1">
          {alternate.map((g, i) => (
            <button
              key={g.week}
              aria-label={`Compare week ${g.week}`}
              aria-pressed={i === focus}
              onClick={() => selectWeek(i)}
              className="flex h-10 items-center justify-center gap-0.5 rounded-lg text-[12px] font-black ring-white aria-pressed:ring-2"
              style={{
                backgroundColor: g.isBye ? '#475569' : result(g) === 0 ? '#d1d8ed' : result(g) > 0 ? '#43e6c8' : '#ff849d',
                color: g.isBye ? '#e2e8f0' : '#102036',
                opacity:
                  i === focus || original[i].isBye !== g.isBye || (!g.isBye && result(original[i]) !== result(g))
                    ? 1
                    : 0.6,
              }}
            >
              <span className="text-[10px] font-medium">{g.week}</span>
              {g.isBye ? <span className="text-[9px] font-extrabold">BYE</span> : ['L', 'T', 'W'][1 + result(g)]}
            </button>
          ))}
        </div>
        <div className="mb-1 font-mono-stat text-[10px] uppercase text-sky-200">
          Week {alternate[focus].week} • You vs. opponent
        </div>
        {[original[focus], alternate[focus]].map((g, i) => (
          <div key={i} className="flex items-center gap-2 border-t border-white/10 py-1.5 text-xs">
            <b className="w-24 shrink-0">{i ? after : before}</b>
            <span className="min-w-0 flex-1 leading-tight text-slate-300">{g.isBye ? 'Bye week' : g.rival}</span>
            <b className="font-mono-stat text-[11px]">
              {g.isBye ? `${g.score.toFixed(2)} · BYE` : `${g.score.toFixed(2)} – ${g.opponent.toFixed(2)}`}
            </b>
          </div>
        ))}
      </div>
      <p className="text-[13px] leading-relaxed text-slate-200">{note}</p>
    </div>
  );
}

export function Multiverse({
  bundle,
  activeId,
  onHome,
  onPick,
}: {
  bundle: WrappedBundle;
  activeId: number | null;
  onHome: () => void;
  onPick: (id: number) => void;
}) {
  const teams = bundle.dataset.managers;
  const team = teams.find((m) => m.rosterId === activeId);
  const hasLeagueMedian = bundle.dataset.league.capabilities.hasLeagueMedian;
  return (
    <div className="relative min-h-[100dvh] bg-[#0b172b] text-white">
      <div className="pointer-events-none fixed inset-0">
        <KineticBackground variant="cobalt" />
      </div>
      <main className="pt-safe pb-safe relative mx-auto max-w-lg px-4">
        <div className="mb-5 flex items-center justify-between">
          <button onClick={onHome} className="flex items-center gap-2 rounded-full bg-black/25 px-3 py-2 text-sm font-bold">
            <ArrowLeft size={16} />
            Home
          </button>
          <div className="story-kicker flex items-center gap-2 text-sky-200">
            <Shuffle size={15} />
            The Multiverse
          </div>
        </div>
        <h1 className={`headline ${hasLeagueMedian ? 'mb-1.5' : 'mb-4'}`}>
          {team ? 'Run it back.' : 'Whose season would you change?'}
        </h1>
        {hasLeagueMedian && (
          <p className="mb-4 text-xs leading-snug text-slate-300">
            Replays weekly head-to-head matchups only (excludes weekly median games).
          </p>
        )}
        {team ? (
          <>
            <label className="sleeper-card relative mb-4 flex items-center gap-3 rounded-2xl px-4 py-3 focus-within:ring-2 focus-within:ring-sky-200">
              <Avatar src={team.avatar} alt={team.teamName} size="sm" ringColor={team.copy.accent} />
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-bold leading-tight">{team.teamName}</span>
                <span className="text-xs text-slate-300">
                  Actual H2H {formatRecord(team.h2hWins, team.h2hLosses, team.h2hTies)} · Switch team
                </span>
              </span>
              <ChevronDown size={18} />
              <select
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                aria-label="Switch team"
                value={team.rosterId}
                onChange={(event) => onPick(Number(event.target.value))}
              >
                {teams.map((m) => (
                  <option key={m.rosterId} value={m.rosterId}>
                    {m.teamName}
                  </option>
                ))}
              </select>
            </label>
            <Simulator key={team.slug} options={scenarios(team, bundle)} hasLeagueMedian={hasLeagueMedian} />
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {teams.map((m) => (
              <button
                type="button"
                key={m.slug}
                onClick={() => onPick(m.rosterId)}
                className="sleeper-card flex flex-col items-start rounded-2xl p-3 text-left hover:border-teal-300"
              >
                <Avatar src={m.avatar} alt={m.teamName} size="sm" ringColor={m.copy.accent} />
                <span className="mt-3 font-display text-sm font-bold">{m.teamName}</span>
                <span className="mt-1 text-xs text-slate-300">@{m.displayName}</span>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

type Moment = { type: Mode; scenario: Scenario; title: string; story: string };

function scheduleMoment(scenario: Scenario): Moment {
  const { original, alternate } = scenario;
  const direction = Math.sign(difference(scenario));
  const changed = alternate.map((_, i) => i).filter((i) => direction * (result(alternate[i]) - result(original[i])) > 0);
  const swing =
    changed.sort(
      (a, b) => Math.abs(original[b].opponent - alternate[b].opponent) - Math.abs(original[a].opponent - alternate[a].opponent)
    )[0] ?? 0;
  const outcome = (g: Game) => (g.isBye ? 'a bye' : result(g) > 0 ? 'a win' : result(g) < 0 ? 'a loss' : 'a tie');
  let story = `Your ${original[swing].score.toFixed(2)} in Week ${original[swing].week} goes from ${outcome(original[swing])} to ${outcome(alternate[swing])}.`;
  let run = 0;
  let longest = 0;
  let end = 0;
  for (const [i, g] of alternate.entries()) {
    run = !g.isBye && result(g) === direction ? run + 1 : 0;
    if (run > longest) {
      longest = run;
      end = i;
    }
  }
  const start = end - longest + 1;
  if (longest >= 4 && changed.some((i) => i >= start && i <= end)) {
    const verb = direction > 0 ? 'win' : 'lose';
    story =
      start === 0
        ? `Same scores, but you ${verb} your first ${longest} games.`
        : `You ${verb} ${longest} straight in Weeks ${alternate[start].week}–${alternate[end].week}.`;
  }
  const owner = scenario.label;
  const suffix = owner.endsWith('s') ? "'" : "'s";
  return { type: 'Schedule', scenario, title: `Play ${owner}${suffix} schedule`, story };
}

function highlights(team: Team, bundle: WrappedBundle): Moment[] {
  const options = scenarios(team, bundle);
  const actual = options.Schedule[0]?.original;
  if (!actual) return [];
  const [biggest, other] = [options.Schedule[0], options.Schedule.at(-1)!]
    .filter((s) => s && difference(s) !== 0)
    .sort((a, b) => Math.abs(difference(b)) - Math.abs(difference(a)));
  const picks: Moment[] = [];
  if (biggest) picks.push(scheduleMoment(biggest));

  const newEnding = (s: Scenario) =>
    record(s.alternate) !== record(actual) && !picks.some((p) => record(p.scenario.alternate) === record(s.alternate));

  const perfectLineup = options.Lineup.at(-1);
  if (perfectLineup) {
    const lineup =
      difference(perfectLineup) >= 3 && newEnding(perfectLineup)
        ? perfectLineup
        : options.Lineup.find((s) => difference(s) > 0 && newEnding(s));
    if (lineup) {
      const i = focusWeek(lineup);
      const perfect = lineup === perfectLineup;
      const g = lineup.alternate[i];
      const swing = difference(lineup);
      picks.push({
        type: 'Lineup',
        scenario: lineup,
        title: perfect ? 'Pick every starter perfectly' : lineup.description.replace(/\.$/, ''),
        story: perfect
          ? `With hindsight, the bench rescues ${swing === 1 ? 'one loss' : `${swing} losses`}.`
          : `Week ${g.week} flips from a ${(g.opponent - actual[i].score).toFixed(2)} loss to a ${(g.score - g.opponent).toFixed(2)} win.`,
      });
    }
  }

  const trade = options['Undo trade'].find(
    (s) =>
      difference(s) !== 0 &&
      s.original.every((game, i) => Boolean(game.isBye) === Boolean(actual[i].isBye) && result(game) === result(actual[i])) &&
      newEnding(s)
  );
  if (trade) {
    const i = focusWeek(trade);
    picks.push({
      type: 'Undo trade',
      scenario: trade,
      title: `Keep ${trade.kept}`,
      story: `With optimal lineups, Week ${trade.original[i].week} against ${trade.original[i].rival} becomes a ${result(trade.alternate[i]) > 0 ? 'win' : 'loss'}.`,
    });
  } else if (other && newEnding(other)) {
    picks.push(scheduleMoment(other));
  }
  if (picks.length < 2) {
    const extra = options.Schedule.find(newEnding);
    if (extra) picks.push(scheduleMoment(extra));
  }
  return picks;
}

export function scheduleScene(team: Team, bundle: WrappedBundle): StorySlideConfig | null {
  const moments = highlights(team, bundle);
  if (!moments.length) return null;
  const actual = formatRecord(team.h2hWins, team.h2hLosses, team.h2hTies);
  const { league } = bundle.dataset;
  return {
    id: 'schedule',
    label: 'MULTIVERSE',
    durationMs: moments.length === 3 ? 20000 : 16500,
    ambientColor: '#7183ff',
    shareCard: {
      kind: 'stat',
      filename: `sleeper-wrapped-${team.slug}-multiverse.png`,
      accent: '#7183ff',
      kicker: 'THE MULTIVERSE',
      title: `You went ${actual}. What if...`,
      subtitle: team.teamName,
      avatar: team.avatar,
      fallbackAvatar: team.fallbackAvatar,
      rows: moments.map((m) => ({
        label: m.title,
        sub: m.type,
        value: record(m.scenario.alternate),
      })),
      leagueName: league.name,
      seasonLabel: `FANTASY WRAPPED ${league.season} • ${league.weeksCovered}`,
    },
    render: () => (
      <div className="relative flex h-full flex-col justify-between px-5">
        <KineticBackground variant="cobalt" />
        <div className="relative">
          <div className="story-kicker flex items-center gap-2 text-sky-200">
            <Shuffle size={15} /> The Multiverse
          </div>
          <h2 className="headline">
            You went {actual}.<br />
            <span className="text-[#50e9ce]">What if...</span>
          </h2>
          {league.capabilities.hasLeagueMedian && (
            <p className="mt-1.5 text-xs leading-snug text-slate-300">
              Replays weekly head-to-head matchups only (excludes weekly median games).
            </p>
          )}
        </div>
        <div className="relative grid gap-3">
          {moments.map(({ type, scenario, title, story }, i) => {
            const color = difference(scenario) > 0 ? '#43e6c8' : '#ff90aa';
            const Icon = type === 'Schedule' ? CalendarDays : type === 'Lineup' ? Users : ArrowLeftRight;
            return (
              <motion.div
                key={i}
                data-moment={type}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.25 }}
                className="sleeper-card rounded-[22px] px-4 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="story-kicker flex items-center gap-1.5" style={{ color }}>
                      <Icon size={13} />
                      {type}
                    </div>
                    <h3 className="mt-1 font-display text-[17px] font-bold leading-tight">{title}</h3>
                  </div>
                  <strong className="font-display text-[33px] font-black tracking-tight" style={{ color }}>
                    {record(scenario.alternate)}
                  </strong>
                </div>
                <p className="mt-1.5 text-[13px] leading-snug text-slate-200">{story}</p>
              </motion.div>
            );
          })}
        </div>
        <p className="relative text-[13px] leading-snug text-sky-100">
          Each replay changes one thing at a time. Try your own in <b>Multiverse</b> on Home.
        </p>
      </div>
    ),
  };
}
