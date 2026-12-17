import type { LeagueDataset } from '../types';

export type MetricEventName =
  | 'league_loaded'
  | 'league_error'
  | 'view_opened'
  | 'card_exported'
  | 'ai_copy_applied';

export type LeagueEntrySource = 'url' | 'username' | 'league_id';

export interface MetricPayload {
  event: MetricEventName;
  leagueId?: string;
  season?: string;
  detail?: string;
  format?: string;
  flags?: string;
  teamCount?: number;
  weeks?: number;
}

const TRACK_ENDPOINT = '/api/track';

export function trackEvent(payload: MetricPayload): void {
  if (typeof window === 'undefined') return;
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(TRACK_ENDPOINT, blob)) return;
    }
    void fetch(TRACK_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {
      // ignore telemetry network errors
    });
  } catch {
    // ignore telemetry errors
  }
}

export function trackLeagueLoaded(dataset: LeagueDataset, source: LeagueEntrySource): void {
  const { league } = dataset;
  const flags: string[] = [];
  if (league.starterSlots.includes('SUPER_FLEX')) flags.push('superflex');
  if (league.capabilities.hasLeagueMedian) flags.push('median');
  if (league.capabilities.hasFaab) flags.push('faab');
  if (league.capabilities.hasDivisions) flags.push('divisions');

  trackEvent({
    event: 'league_loaded',
    leagueId: league.id,
    season: league.season,
    detail: source,
    format: league.capabilities.isBestBall ? 'best_ball' : 'standard',
    flags: flags.join(','),
    teamCount: league.numTeams,
    weeks: league.numWeeks,
  });
}

export function trackLeagueError(leagueId: string, message: string): void {
  const lower = message.toLowerCase();
  let detail = 'unknown';
  if (lower.includes('not found') || lower.includes('404')) detail = 'not_found';
  else if (lower.includes('completed week') || lower.includes('no matchups') || lower.includes('not started')) detail = 'no_weeks';
  else if (lower.includes('network') || lower.includes('fetch') || lower.includes('reach')) detail = 'network';
  else if (lower.includes('unsupported') || lower.includes('sport') || lower.includes('nfl')) detail = 'unsupported';

  trackEvent({
    event: 'league_error',
    leagueId,
    detail,
  });
}
