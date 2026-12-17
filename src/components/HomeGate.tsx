import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronRight, Hash, Loader2, Search, User } from 'lucide-react';
import {
  checkLeagueSupported,
  extractLeagueId,
  getUserLeagues,
  loadMetaRef,
  lookupUser,
  sleeperAvatarUrl,
  type SleeperLeague,
  type SleeperUser,
} from '../engine/sleeperApi';
import { Avatar } from './Avatar';
import { WrappedBrandMark } from './PositionBadge';
import type { LeagueEntrySource } from '../utils/metrics';

interface HomeGateProps {
  loadingStep: string | null;
  error: string | null;
  onSelectLeague: (leagueId: string, source: LeagueEntrySource) => void;
}

const DEFAULT_SEASONS = ['2026', '2025'];
const DEFAULT_SEASON = '2026';

const SAMPLE_WEEKS = [
  { w: 1, won: true, big: false },
  { w: 2, won: true, big: false },
  { w: 3, won: true, big: false },
  { w: 4, won: false, big: false },
  { w: 5, won: true, big: false },
  { w: 6, won: true, big: false },
  { w: 7, won: false, big: false },
  { w: 8, won: true, big: false },
  { w: 9, won: true, big: true },
  { w: 10, won: false, big: false },
  { w: 11, won: true, big: false },
  { w: 12, won: true, big: false },
  { w: 13, won: false, big: false },
  { w: 14, won: true, big: false },
];

const MARQUEE_TAGS: [string, string, string][] = [
  ['SCHEDULE LUCK', '#00CEB8', '#0B1221'],
  ['COACHING IQ', '#0B1221', '#00CEB8'],
  ['BENCH RECEIPTS', '#38BDF8', '#0B1221'],
  ['TRADE REPLAYS', '#FF5A79', '#0B1221'],
  ['WAIVER ROI', '#A78BFA', '#0B1221'],
  ['DRAFT GRADES', '#FFD166', '#0B1221'],
  ['4-STYLE CARD STUDIO', '#00CEB8', '#0B1221'],
];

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

function SleeperStoryLoader({ step, query, season }: { step: string; query: string; season: string }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 220);
    return () => window.clearInterval(id);
  }, []);

  const pct = Math.min(96, 18 + tick * 6);

  return (
    <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#070C17] p-4 text-[#F4F7FC]">
      <div className="flex h-[min(700px,92dvh)] w-[min(365px,94vw)] flex-col justify-between rounded-[30px] border-2 border-[#26395E] bg-[#0B1221] p-6 shadow-[8px_8px_0_#040812]">
        <div className="flex items-center justify-between font-mono-stat text-[10px] font-bold uppercase tracking-[0.14em] text-[#8FA5CA]">
          <span>SLEEPER API SYNC</span>
          <span>SEASON {season}</span>
        </div>

        <div className="my-auto">
          <div className="mx-auto mb-10 grid max-w-[232px] grid-cols-7 gap-2">
            {Array.from({ length: 28 }, (_, i) => {
              if (i === 17) {
                return (
                  <motion.div
                    key={i}
                    animate={{ rotate: [-8, 5, -8], scale: [1, 1.1, 1] }}
                    transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                    className="aspect-square rounded-[9px] bg-[#00CEB8]"
                    style={{ boxShadow: '3px 3px 0 #EEF4FB' }}
                  />
                );
              }
              const active = (i * 7 + tick) % 5 === 0 || i < Math.floor(pct / 4);
              return (
                <div
                  key={i}
                  className="aspect-square rounded-[8px] transition-colors duration-200"
                  style={{
                    backgroundColor: active ? (i % 3 === 0 ? '#00CEB8' : '#15575B') : '#16223A',
                  }}
                />
              );
            })}
          </div>

          <div className="mb-2 flex items-center justify-between font-mono-stat text-[11px] font-bold uppercase tracking-wider">
            <span className="flex items-center gap-1.5 text-[#00CEB8]">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#00CEB8]" />
              FETCHING {season} · {pct}%
            </span>
            {query.trim() && <span className="max-w-[120px] truncate text-[#8FA5CA]">{query.trim()}</span>}
          </div>

          <h2 className="font-display-wide text-[30px] text-white">{step}</h2>
          <p className="mt-2.5 text-sm font-medium text-[#8FA5CA]">
            Pulling rosters, weekly matchups, waivers, and trades directly from Sleeper.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-[#1E2E4D] pt-3 font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#8FA5CA]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-[4px] bg-[#00CEB8]" />
            SLEEPER WRAPPED
          </span>
          <span>ZERO SIGN-IN</span>
        </div>
      </div>
    </div>
  );
}

export function HomeGate({ loadingStep, error, onSelectLeague }: HomeGateProps) {
  const [seasons, setSeasons] = useState<string[]>(DEFAULT_SEASONS);
  const [season, setSeason] = useState<string>(DEFAULT_SEASON);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [foundUser, setFoundUser] = useState<SleeperUser | null>(null);
  const [leagues, setLeagues] = useState<SleeperLeague[]>([]);
  const userPickedSeasonRef = useRef(false);
  const searchReqRef = useRef(0);

  useEffect(() => {
    let active = true;
    loadMetaRef().then((meta) => {
      if (!active || !meta) return;
      const nextSeasons =
        Array.isArray(meta.seasons) && meta.seasons.length > 0 ? meta.seasons : DEFAULT_SEASONS;
      setSeasons(nextSeasons);
      if (!userPickedSeasonRef.current) {
        const preferred = meta.currentSeason || DEFAULT_SEASON;
        setSeason(nextSeasons.includes(preferred) ? preferred : nextSeasons[0] || DEFAULT_SEASON);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function fetchLeaguesForUser(user: SleeperUser, targetSeason: string, reqId: number) {
    try {
      const list = await getUserLeagues(user.user_id, targetSeason);
      if (reqId !== searchReqRef.current) return;
      setLeagues(list);
      if (!list.length) {
        setSearchError(`No ${targetSeason} NFL leagues found for @${user.display_name}.`);
      }
    } catch {
      if (reqId !== searchReqRef.current) return;
      setLeagues([]);
      setSearchError('Could not reach Sleeper right now. Check your connection and try again.');
    } finally {
      if (reqId === searchReqRef.current) {
        setSearching(false);
      }
    }
  }

  function handleSeasonChange(nextSeason: string) {
    if (nextSeason === season) return;
    userPickedSeasonRef.current = true;
    setSeason(nextSeason);
    if (foundUser) {
      const reqId = ++searchReqRef.current;
      setSearchError(null);
      setSearching(true);
      void fetchLeaguesForUser(foundUser, nextSeason, reqId);
    }
  }

  async function runSearch() {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchError(null);

    const directId = extractLeagueId(trimmed);
    if (directId) {
      onSelectLeague(directId, 'league_id');
      return;
    }

    const reqId = ++searchReqRef.current;
    setSearching(true);
    try {
      const user = await lookupUser(trimmed);
      if (reqId !== searchReqRef.current) return;
      if (!user) {
        setFoundUser(null);
        setLeagues([]);
        setSearchError(`No Sleeper account found for "${trimmed}". Try your exact username or paste a League ID.`);
        setSearching(false);
        return;
      }
      setFoundUser(user);
      await fetchLeaguesForUser(user, season, reqId);
    } catch {
      if (reqId !== searchReqRef.current) return;
      setSearchError('Could not reach Sleeper right now. Check your connection and try again.');
      setSearching(false);
    }
  }

  if (loadingStep) {
    return <SleeperStoryLoader step={loadingStep} query={query} season={season} />;
  }

  const isLeagueIdInput = Boolean(extractLeagueId(query));
  const otherSeasons = seasons.filter((yr) => yr !== season);

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#0B1221] text-[#F4F7FC]">
      {/* Top Status Bar */}
      <div className="border-b border-[#1E2E4D] bg-[#060B15] px-4 py-2 text-center font-mono-stat text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#9EB3D6]">
        <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-[#00CEB8] align-middle" />
        BUILT FOR SLEEPER LEAGUES · ZERO SIGN-IN · X-READY STAT CARDS
      </div>

      {/* Top Nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 pt-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#0B1221] bg-[#00CEB8] text-[#0B1221]">
            <WrappedBrandMark className="h-4 w-4" />
          </span>
          <span className="truncate font-display-wide text-sm uppercase tracking-tight text-white">FANTASY WRAPPED</span>
        </div>
        <div
          role="group"
          aria-label="Select Sleeper season"
          className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[#26395E] bg-[#141F35] p-1"
        >
          <span className="hidden pl-2 pr-1 font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#8FA5CA] sm:inline">
            SEASON
          </span>
          {seasons.map((yr) => {
            const active = yr === season;
            return (
              <button
                key={yr}
                type="button"
                aria-pressed={active}
                onClick={() => handleSeasonChange(yr)}
                className={`rounded-full px-2.5 py-1 font-mono-stat text-[10px] font-bold uppercase tracking-wider transition ${
                  active ? 'bg-[#00CEB8] text-[#0B1221]' : 'text-[#8FA5CA] hover:text-white'
                }`}
              >
                {yr}
              </button>
            );
          })}
        </div>
      </header>

      {/* 2-Column Sleeper Editorial Hero */}
      <section className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-12 lg:items-center lg:pt-14">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-7"
        >
          <div className="font-mono-stat text-[11px] font-bold uppercase tracking-[0.18em] text-[#00CEB8]">
            ANY SLEEPER LEAGUE · 10 SECONDS
          </div>
          <h1 className="font-display-wide mt-3 text-[clamp(42px,10.5vw,74px)] text-white">
            Your Sleeper
            <br />
            season, <span className="text-[#00CEB8]">exposed.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[15.5px] font-medium leading-relaxed text-[#B5C6E0] sm:text-lg">
            Enter your Sleeper username to pick a league, or paste a League ID directly. Schedule luck, coaching IQ,
            waiver receipts, trade replays, and shareable X cards.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch();
            }}
            className="mt-7 flex max-w-xl flex-col gap-2.5 sm:flex-row"
          >
            <div
              className="flex h-14 min-h-[56px] flex-1 items-center rounded-full border-2 border-[#2A4069] bg-[#141F35] px-5 transition focus-within:border-[#00CEB8]"
              style={{ boxShadow: '3px 3px 0 #040812' }}
            >
              <span className="mr-2.5 text-[#00CEB8]">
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
                className="h-full w-full bg-transparent text-sm font-bold text-white outline-none placeholder:font-medium placeholder:text-[#7D94BA]"
              />
            </div>

            <button
              type="submit"
              disabled={!query.trim() || searching}
              className="flex h-14 min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-full border-2 border-[#0B1221] bg-[#00CEB8] px-7 font-display text-sm font-black uppercase tracking-tight text-[#0B1221] transition hover:brightness-105 active:scale-[0.985] disabled:opacity-50"
              style={{ boxShadow: '3px 3px 0 #040812' }}
            >
              {searching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching...
                </>
              ) : isLeagueIdInput ? (
                <>
                  Unwrap
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Find leagues
                </>
              )}
            </button>
          </form>

          {(error || searchError) && (
            <div
              role="alert"
              className="mt-4 flex max-w-xl flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-[#FF5A79] bg-[#241020] px-4 py-3 text-sm font-semibold leading-snug text-[#FFD5DF]"
              style={{ boxShadow: '3px 3px 0 #040812' }}
            >
              <span>{error || searchError}</span>
              {!error && foundUser && !searching && leagues.length === 0 && otherSeasons.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {otherSeasons.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => handleSeasonChange(yr)}
                      className="rounded-full border border-[#00CEB8] bg-[#00CEB8]/15 px-3 py-1 font-mono-stat text-[10.5px] font-bold uppercase tracking-wider text-[#00CEB8] transition hover:bg-[#00CEB8] hover:text-[#0B1221]"
                    >
                      Check {yr}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {foundUser && (searching || leagues.length > 0) && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-7 max-w-xl"
            >
              <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
                <div className="flex min-w-0 items-center gap-2">
                  <Avatar src={sleeperAvatarUrl(foundUser.avatar)} alt={foundUser.display_name} size="xs" />
                  <span className="truncate font-mono-stat text-[11px] font-bold uppercase tracking-[0.14em] text-[#C9D8F0]">
                    @{foundUser.display_name} · {season}
                  </span>
                </div>
                {searching ? (
                  <span className="flex shrink-0 items-center gap-1.5 font-mono-stat text-[10px] font-bold text-[#00CEB8]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    LOADING {season}
                  </span>
                ) : (
                  <span className="shrink-0 font-mono-stat text-[10px] font-bold text-[#00CEB8]">
                    {leagues.length} {leagues.length === 1 ? 'LEAGUE' : 'LEAGUES'}
                  </span>
                )}
              </div>

              {searching ? (
                <div className="flex flex-col gap-2.5">
                  {[0, 1].map((idx) => (
                    <div
                      key={idx}
                      className="sleeper-card-solid flex h-[74px] w-full animate-pulse items-center gap-3.5 rounded-[18px] p-3.5"
                    >
                      <div className="h-10 w-10 shrink-0 rounded-full bg-[#1E2E4D]" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-2/5 rounded bg-[#1E2E4D]" />
                        <div className="h-2.5 w-3/5 rounded bg-[#1A2844]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {leagues.map((lg) => {
                    const blockedReason = checkLeagueSupported(lg);
                    const tags = leagueFormatTags(lg);
                    return (
                      <button
                        key={lg.league_id}
                        type="button"
                        disabled={Boolean(blockedReason)}
                        onClick={() => onSelectLeague(lg.league_id, 'username')}
                        className={`sleeper-card-solid flex w-full items-center gap-3.5 rounded-[18px] p-3.5 text-left transition ${
                          blockedReason
                            ? 'cursor-not-allowed opacity-55'
                            : 'hover:-translate-y-0.5 hover:border-[#00CEB8] active:scale-[0.99]'
                        }`}
                      >
                        <Avatar
                          src={sleeperAvatarUrl(lg.avatar)}
                          alt={lg.name}
                          size="sm"
                          ringColor={blockedReason ? undefined : '#00CEB8'}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-display text-base font-black text-white">{lg.name}</div>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {tags.map((t) => (
                              <span
                                key={t}
                                className="rounded-md border border-[#26395E] bg-[#0B1221] px-1.5 py-0.5 font-mono-stat text-[9.5px] font-bold text-[#B5C6E0]"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                          {blockedReason && <div className="mt-1 text-[11px] text-[#FF7597]">{blockedReason}</div>}
                        </div>
                        {!blockedReason && <ChevronRight className="h-5 w-5 shrink-0 text-[#00CEB8]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </motion.div>

        {/* Right Editorial Artwork: Broadcast Scorebug + Weekly Receipt Matrix */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="relative mt-2 lg:col-span-5 lg:mt-0"
        >
          <div className="sleeper-card overflow-hidden rounded-[22px]">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#26395E] bg-[#080E1A] px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 rounded bg-[#00CEB8] px-2 py-0.5 font-mono-stat text-[10px] font-extrabold uppercase text-[#0B1221]">
                  {season} FINAL
                </span>
                <span className="truncate font-mono-stat text-[10.5px] font-bold uppercase tracking-wider text-white">
                  WEEKLY RECEIPT MATRIX
                </span>
              </div>
              <span className="shrink-0 font-mono-stat text-[10px] font-bold uppercase text-[#00CEB8]">W1-W14</span>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-7 gap-2">
                {SAMPLE_WEEKS.map((wk) => (
                  <div
                    key={wk.w}
                    className="flex aspect-square flex-col items-center justify-center rounded-[10px] border-2 border-[#0B1221]"
                    style={{
                      backgroundColor: wk.won ? (wk.big ? '#00CEB8' : '#18A999') : '#233454',
                      color: wk.won ? '#0B1221' : '#9EB3D6',
                    }}
                  >
                    <span className="font-mono-stat text-[9px] font-bold opacity-80">W{wk.w}</span>
                    <span className="font-display text-xs font-black">{wk.won ? 'W' : 'L'}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 border-t-2 border-[#243556] pt-3 text-xs font-bold text-[#B5C6E0]">
                <span className="truncate">All-Play · Schedule Luck · Coaching IQ</span>
                <span className="shrink-0 whitespace-nowrap rounded bg-[#00CEB8] px-2 py-0.5 font-mono-stat text-[10px] font-extrabold text-[#0B1221]">
                  4 CARD STYLES
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Lower Sleeper Ice Contrast Band */}
      <section className="border-t-4 border-[#00CEB8] bg-[#EEF4FB] py-12 text-[#0B1221]">
        <div className="mb-10 overflow-hidden py-1">
          <div className="animate-marquee-left gap-3">
            {[...MARQUEE_TAGS, ...MARQUEE_TAGS].map(([txt, bg, ink], idx) => (
              <span
                key={`${txt}-${idx}`}
                className="whitespace-nowrap rounded-full border-2 border-[#0B1221] px-4 py-1.5 font-mono-stat text-[11px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: bg, color: ink }}
              >
                {txt}
              </span>
            ))}
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              [
                '01 · ZERO SIGN-IN',
                'Reads straight from Sleeper',
                'No passwords, accounts, or personal data stored. Enter your Sleeper username or paste a League ID.',
                '#00CEB8',
              ],
              [
                '02 · FULL LEAGUE TOOLS',
                'Beyond the story',
                'Every team gets a profile page with shareable cards, plus Draft Room grades, Trade replays, and the Schedule Multiverse.',
                '#FFD166',
              ],
            ].map(([kicker, title, desc, color]) => (
              <div key={title} className="sleeper-ink-card rounded-[20px] bg-white p-5">
                <span
                  className="inline-block rounded-full border border-[#0B1221] px-2.5 py-0.5 font-mono-stat text-[10px] font-bold uppercase tracking-wider text-[#0B1221]"
                  style={{ backgroundColor: color }}
                >
                  {kicker}
                </span>
                <h2 className="font-display-wide mt-3 text-xl text-[#0B1221]">{title}</h2>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#0B1221]/75">{desc}</p>
              </div>
            ))}
          </div>

          <footer className="mt-10 border-t-2 border-[#0B1221]/12 pt-5 text-center font-mono-stat text-[11px] font-bold uppercase tracking-wider text-[#0B1221]/55">
            <p>Unofficial fan project. Not affiliated with Sleeper or the NFL.</p>
            <p className="mt-1.5 text-[10px] font-semibold tracking-normal normal-case text-[#0B1221]/45">
              Uses cookie-less, anonymous usage analytics. No accounts, cookies, or personal data stored.
            </p>
          </footer>
        </div>
      </section>
    </div>
  );
}
