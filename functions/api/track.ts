interface AnalyticsEngineDataPoint {
  blobs?: string[];
  doubles?: number[];
  indexes?: string[];
}

interface AnalyticsEngineDataset {
  writeDataPoint(event?: AnalyticsEngineDataPoint): void;
}

interface Env {
  ANALYTICS?: AnalyticsEngineDataset;
}

interface PagesContext {
  request: Request & { cf?: { country?: string } };
  env: Env;
}

const ALLOWED_EVENTS = new Set([
  'league_loaded',
  'league_error',
  'view_opened',
  'card_exported',
  'ai_copy_applied',
]);

const LEAGUE_ID_RE = /^\d{10,22}$/;
const MAX_BODY_BYTES = 1024;

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanNumber(value: unknown, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(Math.round(value), max);
}

function classifyDevice(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (!ua) return 'other';
  if (/ipad|tablet|playbook|silk/.test(ua)) return 'tablet';
  if (/mobile|iphone|ipod|android/.test(ua)) return 'mobile';
  if (/mozilla|chrome|safari|firefox|edg/.test(ua)) return 'desktop';
  return 'other';
}

function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const { hostname } = new URL(origin);
    return (
      hostname === 'fantasy-football-wrapped.pages.dev' ||
      hostname.endsWith('.fantasy-football-wrapped.pages.dev') ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1'
    );
  } catch {
    return false;
  }
}

async function hashLeagueId(leagueId: string): Promise<string> {
  if (!LEAGUE_ID_RE.test(leagueId)) return '';
  const data = new TextEncoder().encode(leagueId);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest).slice(0, 8);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;

  if (!env.ANALYTICS || !isAllowedOrigin(request)) {
    return new Response(null, { status: 204 });
  }

  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return new Response(null, { status: 204 });
  }

  if (!rawBody || rawBody.length > MAX_BODY_BYTES) {
    return new Response(null, { status: 204 });
  }

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return new Response(null, { status: 204 });
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 204 });
  }

  const event = cleanString(payload.event, 32);
  if (!ALLOWED_EVENTS.has(event)) {
    return new Response(null, { status: 204 });
  }

  const rawLeagueId = cleanString(payload.leagueId, 32);
  const leagueHash = rawLeagueId ? await hashLeagueId(rawLeagueId) : '';
  const season = cleanString(payload.season, 8);
  const detail = cleanString(payload.detail, 48);
  const format = cleanString(payload.format, 32);
  const flags = cleanString(payload.flags, 64);
  const teamCount = cleanNumber(payload.teamCount, 64);
  const weeks = cleanNumber(payload.weeks, 24);
  const country = cleanString(request.cf?.country, 8) || 'XX';
  const device = classifyDevice(request.headers.get('user-agent') || '');

  try {
    env.ANALYTICS.writeDataPoint({
      indexes: [leagueHash || event],
      blobs: [
        event,       // blob1: event name
        leagueHash,  // blob2: 16-char SHA-256 hash of Sleeper league ID
        season,      // blob3: season year (e.g. 2026)
        detail,      // blob4: entry source, view name, card action, or error type
        format,      // blob5: league format or card style
        country,     // blob6: Cloudflare edge country code
        device,      // blob7: coarse device type
        flags,       // blob8: comma-separated feature flags (superflex,median,faab)
      ],
      doubles: [
        teamCount,   // double1: number of teams in league
        weeks,       // double2: regular-season weeks covered
      ],
    });
  } catch {
    // Never fail the beacon response
  }

  return new Response(null, {
    status: 204,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function onRequest(): Response {
  return new Response(null, {
    status: 405,
    headers: { Allow: 'POST' },
  });
}
