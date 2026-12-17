export interface PlayerStat {
  id: string;
  name: string;
  pos: string;
  team: string;
  photo: string | null;
  points?: number;
  games?: number;
  ppg?: number;
  sharePct?: number;
  week?: number;
  bid?: number;
  type?: string;
  starterPts?: number;
  starts?: number;
  adds?: number;
  teamWon?: boolean;
}

export interface WeekEntry {
  week: number;
  pts: number;
  oppPts: number;
  oppRosterId: number | null;
  oppName: string;
  oppTeam: string;
  won: boolean;
  tied: boolean;
  isBye: boolean;
  cumWins: number;
  optPts: number;
  benchLeft: number;
}

export interface RivalSummary {
  rosterId: number;
  displayName: string;
  teamName: string;
  avatar: string | null;
  record: string;
  margin: number;
}

export interface ManagerCopy {
  accent: string;
  archetype: string;
  archetypeBadge: string;
  archetypeDesc: string;
  traits: string[];
  openerHook: string;
  journeyTagline: string;
  luckVerdict: string;
  coachingNote: string;
  frontOfficeHeadline: string;
  frontOfficeRoast: string;
  rivalNote: string;
  finaleStakes: string;
  posterQuote: string;
  waiverLine: string;
}

export interface PrevSeasonSummary {
  season: string;
  wins: number;
  losses: number;
  ties: number;
  pf: number;
  rank: number;
  wasChampion: boolean;
  wasRunnerUp: boolean;
}

export interface ManagerData {
  rosterId: number;
  slug: string;
  displayName: string;
  coOwners: string[];
  teamName: string;
  division: string | null;
  divisionId: number | null;
  wins: number;
  losses: number;
  ties: number;
  h2hWins: number;
  h2hLosses: number;
  h2hTies: number;
  pfOfficial: number;
  paOfficial: number;
  maxPfOfficial: number;
  faabUsed: number;
  faabRemaining: number;
  recordString: string;
  streak: string;
  avatar: string | null;
  fallbackAvatar: string | null;
  prevSeason: PrevSeasonSummary | null;
  seed: number;
  inPlayoffs: boolean;
  hasBye: boolean;
  pfRank: number;
  paRank: number;
  ptDiff: number;
  allPlayWins: number;
  allPlayLosses: number;
  allPlayTies: number;
  allPlayTotal: number;
  expectedWins: number;
  luckDelta: number;
  optPf: number;
  benchLeft: number;
  coachingEff: number;
  coachingRank: number;
  moves: number;
  trades: number;
  failedWaivers: number;
  longestWinStreak: number;
  longestLossStreak: number;
  weeks: WeekEntry[];
  bestWeek: WeekEntry;
  worstWeek: WeekEntry;
  mvp: PlayerStat;
  supportingCast: PlayerStat[];
  bestPlayerGame: PlayerStat;
  worstStarter: PlayerStat;
  worstSwap: {
    gain: number;
    week: number;
    started: PlayerStat;
    benched: PlayerStat;
    costWin: boolean;
    lossMargin: number;
  } | null;
  bestBenchGame: PlayerStat | null;
  waiverGem: PlayerStat | null;
  biggestBid: PlayerStat | null;
  toxicEx: PlayerStat | null;
  nemesis: RivalSummary | null;
  victim: RivalSummary | null;
  lastWeekOpponent: {
    rosterId: number;
    displayName: string;
    teamName: string;
    record: string;
    avatar: string | null;
  } | null;
  copy: ManagerCopy;
}

export interface SuperlativeItem {
  id: string;
  eyebrow: string;
  title: string;
  winner: string;
  teamName: string;
  rosterId: number;
  avatar: string | null;
  stat: string;
  substat: string;
  blurb: string;
  color: string;
}

export interface DivisionSummary {
  id: number;
  name: string;
  wins: number;
  losses: number;
  ties: number;
  record: string;
  above500Count: number;
  teamCount: number;
  winnerRosterId: number;
}

export interface PlayoffMatchup {
  round: number;
  matchId: number;
  t1: number | null;
  t2: number | null;
  winner: number | null;
  loser: number | null;
}

export interface LeagueCapabilities {
  hasDivisions: boolean;
  hasFaab: boolean;
  isBestBall: boolean;
  hasLeagueMedian: boolean;
  hasTrades: boolean;
  hasTradeReplays: boolean;
  hasWaivers: boolean;
  hasDraftReplay: boolean;
  hasInjuries: boolean;
  hasPriorSeason: boolean;
}

export interface LeagueDataset {
  league: {
    id: string;
    name: string;
    season: string;
    numWeeks: number;
    weeksCovered: string;
    asOfLabel: string;
    avatar: string | null;
    numTeams: number;
    playoffTeams: number;
    playoffByes: number;
    playoffWeekStart: number;
    playoffPhase: 'none' | 'upcoming' | 'in_progress' | 'complete';
    waiverType: 'faab' | 'rolling' | 'reverse';
    faabBudget: number;
    starterSlots: string[];
    divisions: DivisionSummary[];
    bracket: PlayoffMatchup[];
    defendingChamp: string | null;
    capabilities: LeagueCapabilities;
    totals: {
      totalPoints: number;
      totalTrades: number;
      totalMoves: number;
      totalFailedWaivers: number;
      totalFaabSpent: number;
      totalBenchLeft: number;
    };
    records: {
      closestGame: {
        week: number;
        winner: string;
        loser: string;
        winnerPts: number;
        loserPts: number;
        margin: number;
      } | null;
      biggestBlowout: {
        week: number;
        winner: string;
        loser: string;
        winnerPts: number;
        loserPts: number;
        margin: number;
      } | null;
      unluckiestLoss: {
        week: number;
        winner: string;
        loser: string;
        winnerPts: number;
        loserPts: number;
      } | null;
      ugliestWin: {
        week: number;
        winner: string;
        loser: string;
        winnerPts: number;
        loserPts: number;
      } | null;
      topPlayerGame: {
        points: number;
        week: number;
        manager: string;
        player: string;
      } | null;
    };
    superlatives: SuperlativeItem[];
  };
  managers: ManagerData[];
}

export interface WaiverGame {
  week: number;
  started: boolean;
  pts: number;
  margin: number;
}

export interface WaiverClaimRecord {
  owner: number;
  id: string;
  name: string;
  pos: string;
  photo: string | null;
  bid: number;
  from: number;
  until: number | null;
  out?: string;
  total: number;
  starts: WaiverGame[];
  games: WaiverGame[];
}

export interface ManagerWaiverSummary {
  owner: number;
  best: WaiverClaimRecord | null;
  peak: WaiverGame | null;
  worst: WaiverClaimRecord | null;
  rank: number;
  field: number;
}

export interface TradeReplayWeek {
  week: number;
  after: number;
  before: number;
  delta: number;
  opp: number;
  flip: number;
  added: { player: string; points: number }[];
  lost: { player: string; points: number }[];
}

export interface TradeSide {
  id: number;
  cash: number;
  picks: string[];
  received: { id: string; name: string; photo: string | null }[];
  rows: TradeReplayWeek[];
  net: number;
  wins: number;
  reason: string;
  note: string;
}

export interface TradeRecord {
  n: number;
  week: number;
  date: string;
  reversed: boolean;
  sides: TradeSide[];
}

export interface DraftPickSummary {
  id: string;
  name: string;
  pos: string;
  photo: string | null;
  round: number;
  points: number;
  counted: number;
  starts: number;
}

export interface DraftTeamSummary {
  owner: number;
  slot: number;
  points: number;
  record: string;
  rank: number;
  rounds: number;
  picks: DraftPickSummary[];
}

export interface InjuryEvent {
  week: number;
  before: number;
  after: number;
  against: number;
  gain: number;
  flip: boolean;
  players: { id: string; name: string; value: number; reason: string }[];
  replaced: string[];
}

export interface InjuryTeamSummary {
  owner: number;
  team: string;
  points: number;
  wins: number;
  events: InjuryEvent[];
}

export interface HighlightsData {
  players: { id: string; name: string; photo: string | null; week: number; owner: number; value: number }[];
  bids: { id: string; name: string; photo: string | null; value: number; week: number; owner: number; next: number }[];
  changes: Record<number, { week: number; out: string; incoming: string; gain: number; score: number; flip: boolean }[]>;
}

export interface RecordStories {
  highestWeek: string;
  lowestWeek: string;
  closestGame: string;
  blowout: string;
  playerGame: string;
  highestBid: string;
  bestWaiver: string;
  worstWaiver: string;
  injuries: string;
  lateRound: string;
  worstDraft: string;
  bestDraft: string;
  worstTeam: string;
  bestTeam: string;
  bestTrade: string;
  worstTrade: string;
}

export interface WrappedBundle {
  dataset: LeagueDataset;
  waivers: ManagerWaiverSummary[];
  trades: TradeRecord[];
  draft: DraftTeamSummary[];
  injuries: InjuryTeamSummary[];
  highlights: HighlightsData;
  recordStories: RecordStories;
  customCopyApplied: boolean;
}

export type HubTab = 'awards' | 'standings' | 'power' | 'trades';
