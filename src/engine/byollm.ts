import type { ManagerCopy, WrappedBundle } from '../types';

export interface CustomCopyPayload {
  managers?: Record<string, Partial<ManagerCopy>>;
  superlatives?: { id: string; title?: string; blurb?: string }[];
}

const STORAGE_PREFIX = 'ffw_custom_copy_v1_';

export function buildFactSheetPrompt(bundle: WrappedBundle): string {
  const { dataset, waivers, trades, draft, injuries } = bundle;
  const { league, managers } = dataset;

  const factSheet = {
    league: {
      name: league.name,
      season: league.season,
      weeks: league.numWeeks,
      numTeams: league.numTeams,
      format: {
        isBestBall: league.capabilities.isBestBall,
        hasLeagueMedian: league.capabilities.hasLeagueMedian,
        hasFaab: league.capabilities.hasFaab,
        hasDivisions: league.capabilities.hasDivisions,
        hasTrades: league.capabilities.hasTrades,
      },
      totals: league.totals,
      records: league.records,
      divisions: league.divisions.map((d) => ({ name: d.name, record: d.record })),
    },
    managers: managers.map((m) => {
      const w = waivers.find((x) => x.owner === m.rosterId);
      const d = draft.find((x) => x.owner === m.rosterId);
      const inj = injuries.find((x) => x.owner === m.rosterId);
      const topTrade = trades
        .filter((t) => t.sides.some((s) => s.id === m.rosterId && !s.reason))
        .map((t) => {
          const s = t.sides.find((x) => x.id === m.rosterId)!;
          const o = t.sides.find((x) => x.id !== m.rosterId);
          return {
            wk: t.week,
            got: s.received.map((p) => p.name),
            sent: o ? o.received.map((p) => p.name) : [],
            netW: s.wins,
            netPts: s.net,
          };
        })
        .sort((a, b) => Math.abs(b.netW) - Math.abs(a.netW) || Math.abs(b.netPts) - Math.abs(a.netPts))[0] || null;

      return {
        id: m.rosterId,
        user: m.displayName,
        team: m.teamName,
        div: m.division,
        rec: m.ties ? `${m.wins}-${m.losses}-${m.ties}` : `${m.wins}-${m.losses}`,
        seed: m.seed,
        playoffs: m.inPlayoffs,
        bye: m.hasBye,
        pf: m.pfOfficial,
        pfRank: m.pfRank,
        pa: m.paOfficial,
        paRank: m.paRank,
        ap: `${m.allPlayWins}-${m.allPlayLosses}`,
        luck: m.luckDelta,
        iq: m.coachingEff,
        iqRank: m.coachingRank,
        bench: m.benchLeft,
        moves: m.moves,
        trades: m.trades,
        fails: m.failedWaivers,
        faabLeft: m.faabRemaining,
        seq: m.recordString,
        bestWk: { wk: m.bestWeek.week, pts: m.bestWeek.pts, opp: m.bestWeek.oppName },
        worstWk: { wk: m.worstWeek.week, pts: m.worstWeek.pts, opp: m.worstWeek.oppName },
        mvp: { name: m.mvp.name, pts: m.mvp.points, share: m.mvp.sharePct },
        bestGame: { name: m.bestPlayerGame.name, pts: m.bestPlayerGame.points, wk: m.bestPlayerGame.week },
        worstSwap: m.worstSwap
          ? {
              wk: m.worstSwap.week,
              start: m.worstSwap.started.name,
              bench: m.worstSwap.benched.name,
              gain: m.worstSwap.gain,
              costWin: m.worstSwap.costWin,
            }
          : null,
        waiverBest: w?.best ? { name: w.best.name, bid: w.best.bid, pts: w.best.total, starts: w.best.starts.length } : null,
        waiverBust: w?.worst ? { name: w.worst.name, bid: w.worst.bid, pts: w.worst.total } : null,
        toxicEx: m.toxicEx ? { name: m.toxicEx.name, adds: m.toxicEx.adds } : null,
        nemesis: m.nemesis ? { user: m.nemesis.displayName, rec: m.nemesis.record, margin: m.nemesis.margin } : null,
        victim: m.victim ? { user: m.victim.displayName, rec: m.victim.record, margin: m.victim.margin } : null,
        draftRank: d?.rank ?? null,
        injPts: inj?.points ?? null,
        topTrade,
      };
    }),
  };

  return `You write sharp, dry, funny fantasy football roast copy for a Sleeper league Wrapped.

RULES:
1. Use ONLY numbers, names, and facts from the JSON fact sheet below. Never invent scores, records, players, or weeks.
2. Roast-forward, punchy, and factual. No AI cliches, no em dashes, no exclamation mark spam, no filler.
3. Give every manager a unique 2-4 word archetype title. Feel free to riff on their Sleeper team names.
4. Respect league.format: skip bench points and lineup IQ when isBestBall is true, do not cite FAAB when hasFaab is false, and note that hasLeagueMedian leagues play two games per week.
5. Return ONLY raw valid JSON matching this exact shape (no markdown code fence required, though tolerated):
{
  "managers": {
    "<rosterId>": {
      "archetype": "2-4 words, unique",
      "archetypeBadge": "ALL CAPS, <=38 chars",
      "archetypeDesc": "1-2 sentences, <=160 chars",
      "traits": ["<=24 chars", "<=24 chars", "<=24 chars"],
      "openerHook": "1 punchy roast sentence, <=115 chars",
      "journeyTagline": "1-2 sentences, <=140 chars",
      "frontOfficeHeadline": "<=75 chars",
      "frontOfficeRoast": "1-2 sentences, <=180 chars",
      "finaleStakes": "1-2 sentences, <=150 chars",
      "posterQuote": "1 sharp quotable line, <=80 chars"
    }
  },
  "superlatives": [
    { "id": "cursed", "title": "<=50 chars", "blurb": "<=160 chars" }
  ]
}

FACT SHEET JSON:
${JSON.stringify(factSheet)}`;
}

function collectAllowedNumbers(obj: unknown, out: Set<string>) {
  if (obj == null) return;
  if (typeof obj === 'number' && Number.isFinite(obj)) {
    const abs = Math.abs(obj);
    out.add(String(abs));
    out.add(abs.toFixed(2));
    out.add(abs.toFixed(1));
    out.add(String(Math.round(abs)));
    out.add(String(Math.floor(abs)));
  } else if (typeof obj === 'string') {
    for (const m of obj.matchAll(/\d+(?:\.\d+)?/g)) out.add(m[0]);
  } else if (Array.isArray(obj)) {
    obj.forEach((x) => collectAllowedNumbers(x, out));
  } else if (typeof obj === 'object') {
    Object.values(obj as Record<string, unknown>).forEach((v) => collectAllowedNumbers(v, out));
  }
}

function hasUngroundedNumber(text: string, allowed: Set<string>): boolean {
  for (const match of text.matchAll(/\d{1,3}(?:,\d{3})*(?:\.\d+)?/g)) {
    const clean = match[0].replace(/,/g, '');
    if (allowed.has(clean)) continue;
    const asNum = Number(clean);
    if (Number.isInteger(asNum) && asNum >= 0 && asNum <= 20) continue;
    if (clean === '2024' || clean === '2025' || clean === '2026' || clean === '2027') continue;
    return true;
  }
  return false;
}

export function parseCustomCopyJson(rawInput: string): CustomCopyPayload {
  const trimmed = rawInput.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new Error('Could not find a JSON object in the pasted response.');
  }
  const parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as CustomCopyPayload;
  if (!parsed || typeof parsed !== 'object' || (!parsed.managers && !parsed.superlatives)) {
    throw new Error('JSON must include a "managers" or "superlatives" object.');
  }
  return parsed;
}

export function applyCustomCopy(
  bundle: WrappedBundle,
  payload: CustomCopyPayload
): { bundle: WrappedBundle; appliedFields: number; rejectedFields: number } {
  const next: WrappedBundle = structuredClone(bundle);
  let appliedFields = 0;
  let rejectedFields = 0;

  const leagueAllowed = new Set<string>();
  collectAllowedNumbers(next.dataset.league.totals, leagueAllowed);
  collectAllowedNumbers(next.dataset.league.records, leagueAllowed);
  collectAllowedNumbers(next.dataset.league.divisions, leagueAllowed);

  const textFields: (keyof ManagerCopy)[] = [
    'archetype',
    'archetypeBadge',
    'archetypeDesc',
    'openerHook',
    'journeyTagline',
    'luckVerdict',
    'coachingNote',
    'frontOfficeHeadline',
    'frontOfficeRoast',
    'rivalNote',
    'finaleStakes',
    'posterQuote',
    'waiverLine',
  ];

  if (payload.managers) {
    for (const m of next.dataset.managers) {
      const override = payload.managers[String(m.rosterId)];
      if (!override || typeof override !== 'object') continue;
      const allowed = new Set<string>(leagueAllowed);
      collectAllowedNumbers(m, allowed);
      const w = next.waivers.find((x) => x.owner === m.rosterId);
      const d = next.draft.find((x) => x.owner === m.rosterId);
      const inj = next.injuries.find((x) => x.owner === m.rosterId);
      collectAllowedNumbers(w, allowed);
      collectAllowedNumbers(d, allowed);
      collectAllowedNumbers(inj, allowed);

      for (const field of textFields) {
        const val = override[field];
        if (typeof val !== 'string' || !val.trim()) continue;
        if (hasUngroundedNumber(val, allowed)) {
          rejectedFields++;
          continue;
        }
        (m.copy[field] as string) = val.trim();
        appliedFields++;
      }

      if (Array.isArray(override.traits) && override.traits.length) {
        const cleanTraits = override.traits
          .filter((t): t is string => typeof t === 'string' && Boolean(t.trim()) && !hasUngroundedNumber(t, allowed))
          .slice(0, 3);
        if (cleanTraits.length) {
          m.copy.traits = cleanTraits;
          appliedFields++;
        }
      }
    }
  }

  if (Array.isArray(payload.superlatives)) {
    for (const item of payload.superlatives) {
      const target = next.dataset.league.superlatives.find((s) => s.id === item.id);
      if (!target) continue;
      const mgr = next.dataset.managers.find((m) => m.rosterId === target.rosterId);
      const allowed = new Set<string>(leagueAllowed);
      if (mgr) collectAllowedNumbers(mgr, allowed);
      if (typeof item.title === 'string' && item.title.trim() && !hasUngroundedNumber(item.title, allowed)) {
        target.title = item.title.trim();
        appliedFields++;
      }
      if (typeof item.blurb === 'string' && item.blurb.trim() && !hasUngroundedNumber(item.blurb, allowed)) {
        target.blurb = item.blurb.trim();
        appliedFields++;
      }
    }
  }

  next.customCopyApplied = appliedFields > 0;
  return { bundle: next, appliedFields, rejectedFields };
}

export function saveCustomCopy(leagueId: string, payload: CustomCopyPayload | null): void {
  try {
    const key = STORAGE_PREFIX + leagueId;
    if (!payload) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedCustomCopy(leagueId: string): CustomCopyPayload | null {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + leagueId);
    if (!raw) return null;
    return JSON.parse(raw) as CustomCopyPayload;
  } catch {
    return null;
  }
}
