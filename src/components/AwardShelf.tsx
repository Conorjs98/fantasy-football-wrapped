import { motion } from 'framer-motion';
import { ChevronRight, ClipboardList, Play, Trophy } from 'lucide-react';
import type { WrappedBundle } from '../types';
import { Avatar } from './Avatar';
import type { StorySlideConfig } from './StoryEngine';

export function AwardShelf({
  bundle,
  awards,
  onWatchAward,
  onOpenDraft,
}: {
  bundle: WrappedBundle;
  awards: StorySlideConfig[];
  onWatchAward: (slideId: string) => void;
  onOpenDraft: () => void;
}) {
  const { dataset, injuries, draft } = bundle;
  const { league } = dataset;
  const totalPicks = draft.reduce((s, t) => s + t.picks.length, 0);

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-tr from-[#242040] via-[#333458] to-[#634929] p-5 ring-1 ring-amber-200/25">
        <motion.img
          className="absolute right-1 top-[5%] h-[90%] w-[35%] object-contain drop-shadow-xl"
          src="/img/cup.webp"
          alt=""
          initial={{ rotate: 12, scale: 0.6 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring' }}
        />
        <div className="relative w-[68%]">
          <div className="story-kicker text-amber-200">
            {league.season} · {league.weeksCovered}
          </div>
          <h1 className="mt-2 font-display text-4xl font-black tracking-tight">League Honors</h1>
          {awards.length > 0 && (
            <button
              type="button"
              onClick={() => onWatchAward(awards[0].id)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#ffda84] px-3 py-3 font-display text-sm font-extrabold text-[#211b2c]"
            >
              <Play size={14} fill="currentColor" />
              Play {awards.length} awards
            </button>
          )}
        </div>
      </div>

      {league.capabilities.hasDraftReplay && (
        <button
          type="button"
          onClick={onOpenDraft}
          className="flex w-full items-center gap-3 rounded-2xl border border-sky-200/20 bg-[#1a2c47] px-4 py-3 text-left"
        >
          <ClipboardList className="text-sky-300" size={24} />
          <div className="flex-1">
            <b className="font-display">Replay draft night</b>
            <p className="mt-1 text-xs text-slate-300">All {totalPicks} picks, round by round</p>
          </div>
          <ChevronRight size={17} />
        </button>
      )}

      {league.capabilities.hasInjuries && injuries.length > 0 && (
        <details className="rounded-2xl bg-white/5 p-3.5 text-sm">
          <summary className="cursor-pointer font-display font-bold">How we scored injury impact</summary>
          <p className="mt-2 leading-relaxed text-slate-300">
            We compared each week&apos;s best legal lineup with one that restored rostered players ruled Out or on
            injured reserve at their median score from at least three games played. A deep bench reduces the loss.
          </p>
          <p className="mt-2 leading-relaxed text-slate-300">
            We ranked estimated optimal lineup points lost across {league.numWeeks} weeks. A potential win means the
            restored lineup beats the opponent&apos;s actual score when the original best lineup fell short.
          </p>
          <div className="my-4 text-sm">
            {injuries.map((item, i) => (
              <details key={item.owner} className="border-t border-white/10">
                <summary className="cursor-pointer py-2">
                  #{i + 1} {item.team} · <b className="text-rose-300">{item.points.toFixed(2)} pts</b>
                </summary>
                {item.events.length === 0 && <p className="fine pb-2">No qualifying lineup points lost.</p>}
                {item.events.map((row) => (
                  <div key={row.week} className="mb-2 rounded-xl bg-black/20 p-3">
                    <b>
                      Week {row.week} · {row.gain.toFixed(2)} estimated points
                    </b>
                    <div className="my-1">{row.players.map((p) => p.name).join(', ')}</div>
                    <div className="fine">
                      Best lineup {row.before.toFixed(2)} to {row.after.toFixed(2)} with returns · opponent{' '}
                      {row.against.toFixed(2)}
                    </div>
                    {row.flip && <b className="text-teal-300">Potential win</b>}
                  </div>
                ))}
              </details>
            ))}
          </div>
        </details>
      )}

      <div className="story-kicker mt-3 text-amber-200">Watch an award</div>
      <div className="grid gap-2">
        {awards.map((slide, i) => {
          const award = slide.award!;
          return (
            <button
              type="button"
              key={slide.id}
              onClick={() => onWatchAward(slide.id)}
              className="sleeper-card-solid flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left hover:border-amber-300/50"
            >
              <div className="relative shrink-0">
                <Avatar src={award.photo} alt={award.recipient} size="sm" ringColor="#edc576" />
                <Trophy
                  className="absolute -bottom-1 -right-1 rounded-full bg-amber-200 p-1 text-amber-950"
                  size={20}
                />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display font-bold leading-tight">{award.category}</h2>
                <p className="mt-1 truncate text-xs text-slate-300">{award.recipient}</p>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-display text-base font-bold" style={{ color: slide.ambientColor }}>
                  {award.stat}
                </div>
                <div className="font-mono-stat text-[10px] uppercase text-slate-400">{award.unit}</div>
              </div>
              <span className="sr-only">Watch award {i + 1}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
