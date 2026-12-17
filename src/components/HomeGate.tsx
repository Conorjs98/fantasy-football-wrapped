import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronRight, Hash, Loader2, Search, User } from 'lucide-react';
import {
  checkLeagueSupported,
  extractLeagueId,
  getUserLeagues,
  lookupUser,
  sleeperAvatarUrl,
  type SleeperLeague,
  type SleeperUser,
} from '../engine/sleeperApi';
import { Avatar } from './Avatar';
import { SleeperWrappedMark } from './PositionBadge';

interface HomeGateProps {
  loadingStep: string | null;
  error: string | null;
  onSelectLeague: (leagueId: string) => void;
}

const SEASONS = ['2026', '2025'];

function leagueFormatTags(lg: SleeperLeague): string[] {
  const tags: string[] = [];
  tags.push(`${lg.total_rosters}-team`);
  if (lg.settings?.best_ball === 1) tags.push('Best Ball');
  else if (lg.settings?.type === 2) tags.push('Dynasty');
  else if (lg.settings?.type === 1) tags.push('Keeper');
  else if (lg.settings?.type === 3) tags.push('Guillotine');
  else tags.push('Redraft');
  if (lg.roster_positions?.includes('SUPER_FLEX')) tags.push('Superflex');
  if (lg.settings?.league_average_match === 1) tags.push('Median');
  if (lg.settings?.waiver_type === 2) tags.push('FAAB');
  return tags;
}

export function HomeGate({ loadingStep, error, onSelectLeague }: HomeGateProps) {
  const [query, setQuery] = useState('');
  const [season, setSeason] = useState(SEASONS[0]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [foundUser, setFoundUser] = useState<SleeperUser | null>(null);
  const [leagues, setLeagues] = useState<SleeperLeague[]>([]);

  async function runSearch(nextSeason = season) {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchError(null);

    const directId = extractLeagueId(trimmed);
    if (directId) {
      onSelectLeague(directId);
      return;
    }

    setSearching(true);
    try {
      const user = await lookupUser(trimmed);
      if (!user) {
        setFoundUser(null);
        setLeagues([]);
        setSearchError(`No Sleeper account found for "${trimmed}". Try your exact username or paste a League ID.`);
        return;
      }
      setFoundUser(user);
      const list = await getUserLeagues(user.user_id, nextSeason);
      setLeagues(list);
      if (!list.length) {
        setSearchError(`No ${nextSeason} NFL leagues found for @${user.display_name}. Try switching seasons.`);
      }
    } catch {
      setSearchError('Could not reach Sleeper right now. Check your connection and try again.');
    } finally {
      setSearching(false);
    }
  }

  async function handleSeasonSwitch(nextSeason: string) {
    setSeason(nextSeason);
    if (foundUser) {
      setSearching(true);
      setSearchError(null);
      try {
        const list = await getUserLeagues(foundUser.user_id, nextSeason);
        setLeagues(list);
        if (!list.length) {
          setSearchError(`No ${nextSeason} NFL leagues found for @${foundUser.display_name}.`);
        }
      } finally {
        setSearching(false);
      }
    }
  }

  const isLeagueIdInput = Boolean(extractLeagueId(query));

  return (
    <div className="pb-safe relative min-h-[100dvh] w-full overflow-x-hidden bg-[#101829] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -right-24 -top-24 h-[430px] w-[430px] rounded-full opacity-22 blur-3xl"
          style={{ backgroundColor: '#00CEB8' }}
        />
        <div
          className="absolute -left-24 top-1/3 h-[360px] w-[360px] rounded-full opacity-18 blur-3xl"
          style={{ backgroundColor: '#38BDF8' }}
        />
        <div className="grain-overlay" />
      </div>

      <div className="pt-safe relative z-10 mx-auto max-w-lg px-4 pb-12">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 flex items-center justify-between"
        >
          <div className="sleeper-card inline-flex items-center gap-2 rounded-full px-3 py-1.5">
            <SleeperWrappedMark className="h-4 w-4" />
            <span className="font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#00CEB8]">
              SLEEPER WRAPPED
            </span>
          </div>
          <div className="flex rounded-full border border-[#94B3FD]/20 bg-[#182238] p-0.5">
            {SEASONS.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => handleSeasonSwitch(yr)}
                aria-pressed={season === yr}
                className="rounded-full px-3 py-1 font-mono-stat text-[11px] font-bold text-slate-300 transition aria-pressed:bg-[#00CEB8] aria-pressed:text-[#0B1120]"
              >
                {yr}
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.5 }}
          className="mt-8"
        >
          <div className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.2em] text-[#00CEB8]">
            ANY SLEEPER LEAGUE • ZERO SIGN-IN
          </div>
          <h1 className="mt-2 font-display text-[clamp(36px,11vw,54px)] font-black leading-[0.95] tracking-tight text-white">
            Your fantasy season,
            <br />
            <span className="bg-gradient-to-r from-[#00CEB8] via-[#38BDF8] to-[#00CEB8] bg-clip-text text-transparent">
              exposed.
            </span>
          </h1>
          <p className="mt-3 text-[14.5px] leading-relaxed text-slate-300/85">
            Enter your Sleeper username to pick a league, or paste a League ID directly. Schedule luck, coaching IQ,
            waiver receipts, trade replays, and shareable posters.
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16 }}
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="mt-6 flex flex-col gap-2.5"
        >
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
              {isLeagueIdInput ? <Hash size={18} /> : <User size={18} />}
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Sleeper username or League ID"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={Boolean(loadingStep)}
              className="w-full rounded-2xl border border-[#94B3FD]/25 bg-[#182238] py-4 pl-10 pr-4 font-display text-base font-bold text-white placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:border-[#00CEB8] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={!query.trim() || searching || Boolean(loadingStep)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#00CEB8] to-[#1DD3D3] py-4 font-display text-base font-extrabold text-[#0B1120] shadow-[0_14px_38px_rgba(0,206,184,0.28)] transition hover:brightness-105 active:scale-[0.985] disabled:opacity-50"
          >
            {searching || loadingStep ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                {loadingStep || 'Finding your leagues...'}
              </>
            ) : isLeagueIdInput ? (
              <>
                Load league Wrapped
                <ArrowRight className="h-5 w-5" />
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Find my {season} leagues
              </>
            )}
          </button>
        </motion.form>

        {(error || searchError) && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-[#FF5A79]/35 bg-[#FF5A79]/12 px-4 py-3 text-sm leading-snug text-rose-100"
          >
            {error || searchError}
          </div>
        )}

        {foundUser && leagues.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6"
          >
            <div className="mb-3 flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2">
                <Avatar src={sleeperAvatarUrl(foundUser.avatar)} alt={foundUser.display_name} size="xs" />
                <span className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
                  @{foundUser.display_name} • {season}
                </span>
              </div>
              <span className="font-mono-stat text-[10px] text-[#00CEB8]">{leagues.length} LEAGUES</span>
            </div>

            <div className="flex flex-col gap-2">
              {leagues.map((lg) => {
                const blockedReason = checkLeagueSupported(lg);
                const tags = leagueFormatTags(lg);
                return (
                  <button
                    key={lg.league_id}
                    type="button"
                    disabled={Boolean(blockedReason) || Boolean(loadingStep)}
                    onClick={() => onSelectLeague(lg.league_id)}
                    className={`sleeper-card-solid flex w-full items-center gap-3 rounded-2xl p-3.5 text-left transition ${
                      blockedReason
                        ? 'cursor-not-allowed opacity-55'
                        : 'hover:border-[#00CEB8]/50 hover:bg-[#1E2A44] active:scale-[0.99]'
                    }`}
                  >
                    <Avatar src={sleeperAvatarUrl(lg.avatar)} alt={lg.name} size="sm" ringColor={blockedReason ? undefined : '#00CEB8'} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-base font-extrabold text-white">{lg.name}</div>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-white/8 px-1.5 py-0.5 font-mono-stat text-[9.5px] font-semibold text-slate-300"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                      {blockedReason && <div className="mt-1 text-[11px] text-rose-300">{blockedReason}</div>}
                    </div>
                    {!blockedReason && <ChevronRight className="h-5 w-5 shrink-0 text-[#00CEB8]" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        <div className="mt-10 grid grid-cols-3 gap-2">
          {[
            ['100% Client-Side', 'Fetched straight from Sleeper in your browser'],
            ['Shareable Links', 'Drop one URL in your league group chat'],
            ['1080×1920 Cards', 'Instant poster and slide image exports'],
          ].map(([head, sub]) => (
            <div key={head} className="sleeper-card rounded-2xl p-3">
              <div className="font-display text-xs font-extrabold text-[#00CEB8]">{head}</div>
              <div className="mt-1 text-[11px] leading-snug text-slate-400">{sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
