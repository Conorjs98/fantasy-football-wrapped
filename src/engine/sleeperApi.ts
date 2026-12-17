export interface SleeperUser {
  user_id: string;
  username?: string;
  display_name: string;
  avatar: string | null;
  metadata?: {
    team_name?: string;
    avatar?: string;
  };
}

export interface SleeperLeague {
  league_id: string;
  name: string;
  season: string;
  status: string;
  sport: string;
  avatar: string | null;
  total_rosters: number;
  draft_id: string | null;
  previous_league_id: string | null;
  roster_positions: string[];
  scoring_settings: Record<string, number>;
  metadata?: Record<string, string | null>;
  settings: {
    num_teams?: number;
    divisions?: number;
    playoff_teams?: number;
    playoff_week_start?: number;
    last_scored_leg?: number;
    leg?: number;
    waiver_type?: number; // 0=rolling, 1=reverse, 2=FAAB
    waiver_budget?: number;
    best_ball?: number;
    league_average_match?: number;
    type?: number; // 0=redraft, 1=keeper, 2=dynasty, 3=guillotine
    start_week?: number;
  };
}

export interface SleeperRoster {
  roster_id: number;
  owner_id: string | null;
  co_owners?: string[] | null;
  players?: string[] | null;
  metadata?: {
    record?: string;
    streak?: string;
  };
  settings: {
    wins?: number;
    losses?: number;
    ties?: number;
    fpts?: number;
    fpts_decimal?: number;
    fpts_against?: number;
    fpts_against_decimal?: number;
    ppts?: number;
    ppts_decimal?: number;
    waiver_budget_used?: number;
    division?: number;
  };
}

export interface SleeperMatchup {
  roster_id: number;
  matchup_id: number | null;
  points: number | null;
  starters?: string[] | null;
  starters_points?: number[] | null;
  players?: string[] | null;
  players_points?: Record<string, number> | null;
}

export interface SleeperTransaction {
  transaction_id: string;
  type: 'waiver' | 'free_agent' | 'trade' | 'commissioner';
  status: 'complete' | 'failed';
  leg: number;
  status_updated: number;
  roster_ids: number[];
  adds: Record<string, number> | null;
  drops: Record<string, number> | null;
  draft_picks?: {
    season: string;
    round: number;
    roster_id: number;
    previous_owner_id: number;
    owner_id: number;
  }[];
  waiver_budget?: {
    sender: number;
    receiver: number;
    amount: number;
  }[];
  settings?: {
    waiver_bid?: number;
  };
}

export interface SleeperBracketGame {
  r: number;
  m: number;
  t1: number | null;
  t2: number | null;
  w: number | null;
  l: number | null;
}

export interface SleeperDraft {
  draft_id: string;
  type: string;
  status: string;
  season: string;
  settings?: {
    rounds?: number;
    teams?: number;
  };
  slot_to_roster_id?: Record<string, number>;
}

export interface SleeperDraftPick {
  round: number;
  pick_no: number;
  draft_slot: number;
  roster_id: number;
  player_id: string;
  metadata?: {
    first_name?: string;
    last_name?: string;
    position?: string;
    team?: string;
  };
}

export type PlayersMap = Record<string, [string, string, string]>; // [name, positionsSlash, team]
export type WeeklyStatsMap = Record<string, Record<string, Record<string, number>>>; // { week: { pid: stats } }
export type WeeklyInjuriesMap = Record<string, Record<string, 'I' | 'O'>>;

export interface RawLeaguePayload {
  league: SleeperLeague;
  users: SleeperUser[];
  rosters: SleeperRoster[];
  bracket: SleeperBracketGame[];
  matchupsByWeek: SleeperMatchup[][];
  transactionsByWeek: SleeperTransaction[][];
  draft: SleeperDraft | null;
  draftPicks: SleeperDraftPick[];
  prevLeague: {
    season: string;
    rosters: SleeperRoster[];
    bracket: SleeperBracketGame[];
  } | null;
  players: PlayersMap;
  weeklyStats: WeeklyStatsMap | null;
  weeklyInjuries: WeeklyInjuriesMap | null;
  regWeeks: number;
  weekNums: number[];
}

const API = 'https://api.sleeper.app/v1';
const SESSION_CACHE_PREFIX = 'ffw_sleeper_v2:';
const SESSION_CACHE_TTL_MS = 5 * 60 * 1000;

interface CachedEntry<T> {
  ts: number;
  data: T;
}

type CachedSleeperLeague = Omit<RawLeaguePayload, 'players' | 'weeklyStats' | 'weeklyInjuries'>;

function readSessionCache<T>(key: string): T | null {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedEntry<T>;
    if (!parsed || typeof parsed.ts !== 'number' || Date.now() - parsed.ts > SESSION_CACHE_TTL_MS) {
      window.sessionStorage.removeItem(SESSION_CACHE_PREFIX + key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeSessionCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  const fullKey = SESSION_CACHE_PREFIX + key;
  const serialized = JSON.stringify({ ts: Date.now(), data } satisfies CachedEntry<T>);
  try {
    window.sessionStorage.setItem(fullKey, serialized);
  } catch {
    // Evict older ffw_sleeper_v2 entries and retry once if sessionStorage is near quota
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const k = window.sessionStorage.key(i);
        if (k && k.startsWith(SESSION_CACHE_PREFIX) && k !== fullKey) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => window.sessionStorage.removeItem(k));
      window.sessionStorage.setItem(fullKey, serialized);
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Sleeper API error (${res.status})`);
  }
  return res.json() as Promise<T>;
}

async function getOptionalJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function extractLeagueId(input: string): string | null {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/leagues\/(\d{10,22})/);
  if (urlMatch) return urlMatch[1];
  if (/^\d{10,22}$/.test(trimmed)) return trimmed;
  return null;
}

export async function getNflState(): Promise<{ season: string; week: number; season_type: string }> {
  return getJson(`${API}/state/nfl`);
}

export async function lookupUser(username: string): Promise<SleeperUser | null> {
  const clean = username.trim().replace(/^@/, '');
  if (!clean) return null;
  const cacheKey = `user:${clean.toLowerCase()}`;
  const cached = readSessionCache<SleeperUser>(cacheKey);
  if (cached) return cached;
  const data = await getOptionalJson<SleeperUser | null>(`${API}/user/${encodeURIComponent(clean)}`);
  if (!data || !data.user_id) return null;
  writeSessionCache(cacheKey, data);
  return data;
}

export async function getUserLeagues(userId: string, season: string): Promise<SleeperLeague[]> {
  const cacheKey = `leagues:${userId}:${season}`;
  const cached = readSessionCache<SleeperLeague[]>(cacheKey);
  if (cached) return cached;
  const leagues = await getOptionalJson<SleeperLeague[]>(`${API}/user/${userId}/leagues/nfl/${season}`);
  const list = Array.isArray(leagues) ? leagues : [];
  if (list.length > 0) writeSessionCache(cacheKey, list);
  return list;
}

export interface MetaRef {
  currentSeason: string;
  currentWeek: number;
  seasons: string[];
}

let playersPromise: Promise<PlayersMap> | null = null;
let metaPromise: Promise<MetaRef | null> | null = null;
const statsCache = new Map<string, Promise<WeeklyStatsMap | null>>();
const injuryCache = new Map<string, Promise<WeeklyInjuriesMap | null>>();

export function loadMetaRef(): Promise<MetaRef | null> {
  if (!metaPromise) {
    metaPromise = getOptionalJson<MetaRef>('/data/meta.json');
  }
  return metaPromise;
}

export function loadPlayersRef(): Promise<PlayersMap> {
  if (!playersPromise) {
    playersPromise = getJson<PlayersMap>('/data/players.min.json');
  }
  return playersPromise;
}

export function loadWeeklyStatsRef(season: string): Promise<WeeklyStatsMap | null> {
  if (!statsCache.has(season)) {
    statsCache.set(season, getOptionalJson<WeeklyStatsMap>(`/data/stats-${season}.min.json`));
  }
  return statsCache.get(season)!;
}

export function loadWeeklyInjuriesRef(season: string): Promise<WeeklyInjuriesMap | null> {
  if (!injuryCache.has(season)) {
    injuryCache.set(season, getOptionalJson<WeeklyInjuriesMap>(`/data/injuries-${season}.min.json`));
  }
  return injuryCache.get(season)!;
}

export function playerAvatarUrl(playerId: string, pos: string): string {
  if (pos === 'DEF' || /^[A-Z]{2,3}$/.test(playerId)) {
    return `https://sleepercdn.com/images/team_logos/nfl/${playerId.toLowerCase()}.png`;
  }
  return `https://sleepercdn.com/content/nfl/players/thumb/${playerId}.jpg`;
}

export function sleeperAvatarUrl(avatarHash: string | null | undefined, full = false): string | null {
  if (!avatarHash) return null;
  if (avatarHash.startsWith('http://') || avatarHash.startsWith('https://')) return avatarHash;
  return `https://sleepercdn.com/avatars/${full ? '' : 'thumbs/'}${avatarHash}`;
}

async function runBatched<T, R>(items: T[], concurrency: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      out[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return out;
}

export function resolveRegularSeasonWeeks(league: SleeperLeague): number[] {
  const startWeek = Math.max(1, league.settings?.start_week || 1);
  const lastScored = league.settings?.last_scored_leg || league.settings?.leg || 0;
  const playoffStart = league.settings?.playoff_week_start ?? 15;
  let endWeek: number;
  if (playoffStart === 0) {
    endWeek = Math.min(lastScored, 18);
  } else if (playoffStart > startWeek) {
    endWeek = Math.min(lastScored, playoffStart - 1);
  } else {
    endWeek = Math.min(lastScored, 17);
  }
  return endWeek >= startWeek
    ? Array.from({ length: endWeek - startWeek + 1 }, (_, i) => startWeek + i)
    : [];
}

export function validateFetchedLeagueData(
  rosters: SleeperRoster[],
  matchupsByWeek: SleeperMatchup[][]
): string | null {
  if (!Array.isArray(rosters) || rosters.length < 2) {
    return 'This league needs at least two teams to generate a Wrapped.';
  }
  const knownRosterIds = new Set(rosters.map((r) => r.roster_id));
  let h2hWeeks = 0;
  for (const weekMatchups of matchupsByWeek || []) {
    const countsByMid = new Map<number, number>();
    for (const m of weekMatchups || []) {
      if (m.matchup_id == null || !knownRosterIds.has(m.roster_id)) continue;
      countsByMid.set(m.matchup_id, (countsByMid.get(m.matchup_id) || 0) + 1);
    }
    if ([...countsByMid.values()].some((count) => count === 2)) {
      h2hWeeks++;
    }
  }
  if (h2hWeeks < 2) {
    return 'Points-only and non-head-to-head leagues are not supported yet.';
  }
  return null;
}

export function checkLeagueSupported(league: SleeperLeague): string | null {
  if (league.sport && league.sport !== 'nfl') {
    return `Only NFL Sleeper leagues are supported right now (found ${league.sport.toUpperCase()}).`;
  }
  if (league.status === 'pre_draft' || league.status === 'drafting') {
    return 'This league has not played regular-season games yet.';
  }
  if (league.settings?.type === 3) {
    return 'Guillotine leagues are not supported yet because they do not use head-to-head matchups.';
  }
  const weekNums = resolveRegularSeasonWeeks(league);
  if (weekNums.length < 2) {
    return 'This league needs at least two scored regular-season weeks to generate a Wrapped.';
  }
  return null;
}

export async function fetchFullLeague(
  leagueId: string,
  onProgress?: (step: string) => void
): Promise<RawLeaguePayload> {
  const cacheKey = `league:${leagueId}`;
  const cachedLeague = readSessionCache<CachedSleeperLeague>(cacheKey);
  if (cachedLeague) {
    onProgress?.('Loading cached league data...');
    const [players, weeklyStats, weeklyInjuries] = await Promise.all([
      loadPlayersRef(),
      loadWeeklyStatsRef(cachedLeague.league.season),
      loadWeeklyInjuriesRef(cachedLeague.league.season),
    ]);
    return {
      ...cachedLeague,
      players,
      weeklyStats,
      weeklyInjuries,
    };
  }

  onProgress?.('Loading league settings and rosters...');
  const [league, users, rosters, bracket, drafts, players] = await Promise.all([
    getJson<SleeperLeague>(`${API}/league/${leagueId}`),
    getJson<SleeperUser[]>(`${API}/league/${leagueId}/users`),
    getJson<SleeperRoster[]>(`${API}/league/${leagueId}/rosters`),
    getOptionalJson<SleeperBracketGame[]>(`${API}/league/${leagueId}/winners_bracket`),
    getOptionalJson<SleeperDraft[]>(`${API}/league/${leagueId}/drafts`),
    loadPlayersRef(),
  ]);

  if (!league || !league.league_id) {
    throw new Error('League not found on Sleeper. Check the league ID and try again.');
  }
  const unsupported = checkLeagueSupported(league);
  if (unsupported) throw new Error(unsupported);

  const safeRosters = Array.isArray(rosters) ? rosters : [];
  const weekNums = resolveRegularSeasonWeeks(league);
  const regWeeks = weekNums.length;
  if (regWeeks < 2) {
    throw new Error('This league needs at least two scored regular-season weeks to generate a Wrapped.');
  }

  onProgress?.(`Fetching ${regWeeks} weeks of matchups and transactions...`);

  const [matchupsByWeek, transactionsByWeek, weeklyStats, weeklyInjuries] = await Promise.all([
    runBatched(weekNums, 10, (w) => getJson<SleeperMatchup[]>(`${API}/league/${leagueId}/matchups/${w}`)),
    runBatched(weekNums, 10, (w) => getJson<SleeperTransaction[]>(`${API}/league/${leagueId}/transactions/${w}`)),
    loadWeeklyStatsRef(league.season),
    loadWeeklyInjuriesRef(league.season),
  ]);

  const dataError = validateFetchedLeagueData(safeRosters, matchupsByWeek);
  if (dataError) throw new Error(dataError);

  onProgress?.('Loading draft picks and prior season history...');
  const mainDraft = Array.isArray(drafts) && drafts.length ? drafts[0] : null;
  const [draftPicks, prevLeague] = await Promise.all([
    mainDraft?.draft_id
      ? getOptionalJson<SleeperDraftPick[]>(`${API}/draft/${mainDraft.draft_id}/picks`).then((r) => r || [])
      : Promise.resolve([]),
    league.previous_league_id
      ? Promise.all([
          getOptionalJson<SleeperLeague>(`${API}/league/${league.previous_league_id}`),
          getOptionalJson<SleeperRoster[]>(`${API}/league/${league.previous_league_id}/rosters`),
          getOptionalJson<SleeperBracketGame[]>(`${API}/league/${league.previous_league_id}/winners_bracket`),
        ]).then(([pl, pr, pb]) =>
          pl && Array.isArray(pr) && pr.length
            ? { season: pl.season, rosters: pr, bracket: Array.isArray(pb) ? pb : [] }
            : null
        )
      : Promise.resolve(null),
  ]);

  const sleeperPayload: CachedSleeperLeague = {
    league,
    users: Array.isArray(users) ? users : [],
    rosters: safeRosters,
    bracket: Array.isArray(bracket) ? bracket : [],
    matchupsByWeek,
    transactionsByWeek,
    draft: mainDraft,
    draftPicks,
    prevLeague,
    regWeeks,
    weekNums,
  };
  writeSessionCache(cacheKey, sleeperPayload);

  return {
    ...sleeperPayload,
    players,
    weeklyStats,
    weeklyInjuries,
  };
}
