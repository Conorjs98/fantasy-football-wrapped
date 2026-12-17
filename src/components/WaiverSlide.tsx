import { motion } from 'framer-motion';
import type { LeagueDataset, ManagerData, WaiverClaimRecord, WrappedBundle } from '../types';
import type { StorySlideConfig } from './StoryEngine';
import { Avatar } from './Avatar';
import { KineticBackground } from './KineticBackground';
import { AnimatedNumber } from './AnimatedNumber';
import { PositionBadge } from './PositionBadge';

function ClaimCard({
  claim,
  best,
  hasFaab,
  faabBudget,
  rank,
  field,
}: {
  claim: WaiverClaimRecord;
  best: boolean;
  hasFaab: boolean;
  faabBudget: number;
  rank?: number;
  field?: number;
}) {
  const color = best ? '#2ce6c3' : '#ff839a';
  const peak = Math.max(1, ...claim.games.map((g) => g.pts));
  const pctBudget = faabBudget > 0 ? Math.round((claim.bid / faabBudget) * 100) : 0;

  return (
    <motion.div
      className="sleeper-card relative rounded-[22px] p-4"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: best ? 0.12 : 0.36 }}
    >
      <div className="flex items-center justify-between font-mono-stat text-[11px] font-bold uppercase">
        <span style={{ color }}>{best ? 'Best waiver claim' : 'Worst waiver claim'}</span>
        <span className="text-slate-300">{hasFaab ? `$${claim.bid} FAAB` : `Week ${claim.from} add`}</span>
      </div>
      <div className="my-3 flex items-center gap-3">
        <Avatar size="md" src={claim.photo} alt={claim.name} ringColor={color} />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[19px] font-bold leading-tight">{claim.name}</h3>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-300">
            <PositionBadge pos={claim.pos} />
            {claim.starts.length} {claim.starts.length === 1 ? 'start' : 'starts'}
          </div>
        </div>
        <div className="text-right">
          <AnimatedNumber
            className="font-display text-[28px] font-extrabold leading-none"
            value={claim.total}
            decimals={claim.total % 1 === 0 ? 0 : (claim.total * 10) % 1 === 0 ? 1 : 2}
          />
          <div className="text-[10px] text-slate-400">starter pts</div>
        </div>
      </div>
      <div className="flex items-end gap-1.5" aria-label="Weekly scores">
        {claim.games.map((game, i) => (
          <div
            key={game.week}
            className="min-w-0 flex-1 text-center"
            title={`Week ${game.week} • ${game.pts}${game.started ? ' started' : ' benched'}`}
          >
            <motion.div
              className="origin-bottom rounded-md"
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: 0.4 + i * 0.05 }}
              style={{
                background: game.started ? color : '#526682',
                height: 5 + (Math.max(0, game.pts) / peak) * 29,
              }}
            />
            <div className="mt-1 font-mono-stat text-[9px] text-slate-400">W{game.week}</div>
          </div>
        ))}
      </div>
      <div className="mt-2.5 text-xs text-slate-300">
        {best ? (
          <>
            #{rank} of {field} waiver pickups that earned a start
          </>
        ) : (
          <>
            You spent {pctBudget}% of your budget for {claim.total} lineup points.
          </>
        )}
      </div>
    </motion.div>
  );
}

export function waiverSlide(manager: ManagerData, bundle: WrappedBundle, dataset: LeagueDataset): StorySlideConfig | null {
  const row = bundle.waivers.find((r) => r.owner === manager.rosterId);
  if (!row?.best) return null;
  const { best, worst, peak, rank, field } = row;
  const { hasFaab, faabBudget, name: leagueName, season, weeksCovered } = {
    hasFaab: dataset.league.capabilities.hasFaab,
    faabBudget: dataset.league.faabBudget,
    name: dataset.league.name,
    season: dataset.league.season,
    weeksCovered: dataset.league.weeksCovered,
  };
  const bustFloor = Math.max(10, Math.round(faabBudget * 0.25));

  return {
    id: `waivers-${manager.rosterId}`,
    label: 'WAIVER WIRE',
    durationMs: 18500,
    ambientColor: '#00CEB8',
    shareCard: {
      kind: 'stat',
      filename: `sleeper-wrapped-${manager.slug}-waiver.png`,
      accent: '#00CEB8',
      kicker: 'WAIVER WIRE',
      title: best.name,
      subtitle: `${manager.teamName} • ${hasFaab ? `$${best.bid} FAAB • ` : ''}${best.starts.length} starts`,
      heroValue: `${best.total.toFixed(1)}`,
      heroLabel: `STARTER PTS (#${rank} OF ${field})`,
      quote: manager.copy.waiverLine,
      avatar: best.photo,
      leagueName,
      seasonLabel: `FANTASY WRAPPED ${season} • ${weeksCovered}`,
    },
    render: () => (
      <div className="relative flex h-full flex-col justify-between px-5 pb-6 pt-22">
        <KineticBackground variant="waves" accent="#00ceb8" />
        <div className="relative">
          <div className="story-kicker text-[#2ce6c3]">Waiver wire • Gray = bench</div>
          <h2 className="headline">{worst ? 'Keep the receipt.' : rank === 1 ? 'Claim of the year.' : 'Your best pickup.'}</h2>
        </div>
        <ClaimCard claim={best} best hasFaab={hasFaab} faabBudget={faabBudget} rank={rank} field={field} />
        {worst ? (
          <ClaimCard claim={worst} best={false} hasFaab={hasFaab} faabBudget={faabBudget} />
        ) : peak ? (
          <div className="relative">
            <div className="story-kicker text-sky-300">Best start • Week {peak.week}</div>
            <div className="font-display text-5xl font-black tracking-tight">{peak.pts} pts</div>
          </div>
        ) : null}
        <div className="relative">
          <p className="text-[15px] font-semibold leading-snug">{manager.copy.waiverLine}</p>
          {worst && (
            <p className="fine mt-2">
              Only flagging bids of ${bustFloor}+ with fewer than 15 starter points across at least three roster weeks.
            </p>
          )}
        </div>
      </div>
    ),
  };
}
