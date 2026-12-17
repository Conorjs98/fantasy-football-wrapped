/**
 * Builds slim, immutable weekly NFL reference files into public/data/:
 *   - players.min.json         ({ [id]: [name, positionsSlashJoined, team] })
 *   - stats-<season>.min.json  ({ [week]: { [id]: { statKey: value } } })
 *   - injuries-<season>.min.json ({ [week]: { [id]: 'I' | 'O' } })
 *
 * Run locally via `npm run update-data` or weekly via GitHub Actions.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT_DIR = path.resolve('public/data');
fs.mkdirSync(OUT_DIR, { recursive: true });

const FANTASY_POS = new Set(['QB', 'RB', 'WR', 'TE', 'K', 'DEF']);
const KEEP_STAT_KEYS = new Set([
  'gp', 'gs', 'off_snp', 'def_snp', 'st_snp',
  'pass_att', 'pass_cmp', 'pass_inc', 'pass_yd', 'pass_td', 'pass_int', 'pass_2pt', 'pass_fd', 'pass_sack',
  'pass_td_40p', 'pass_td_50p', 'pass_cmp_40p', 'bonus_pass_yd_300', 'bonus_pass_yd_400', 'bonus_pass_cmp_25',
  'rush_att', 'rush_yd', 'rush_td', 'rush_2pt', 'rush_fd', 'rush_td_40p', 'rush_td_50p', 'rush_40p', 'bonus_rush_yd_100', 'bonus_rush_yd_200', 'bonus_rush_att_20',
  'rec', 'rec_tgt', 'rec_yd', 'rec_td', 'rec_2pt', 'rec_fd', 'rec_td_40p', 'rec_td_50p', 'rec_40p', 'bonus_rec_yd_100', 'bonus_rec_yd_200',
  'bonus_rec_te', 'bonus_rec_wr', 'bonus_rec_rb', 'bonus_rush_rec_yd_100', 'bonus_rush_rec_yd_200',
  'fum', 'fum_lost', 'fum_rec', 'fum_rec_td', 'st_td', 'kr_td', 'pr_td', 'kr_yd', 'pr_yd', 'st_ff', 'st_fum_rec',
  'fgm', 'fga', 'fgm_0_19', 'fgm_20_29', 'fgm_30_39', 'fgm_40_49', 'fgm_50p', 'fgm_yds', 'fgm_yds_over_30',
  'fgmiss', 'fgmiss_0_19', 'fgmiss_20_29', 'fgmiss_30_39', 'fgmiss_40_49', 'fgmiss_50p', 'xpm', 'xpa', 'xpmiss',
  'pts_allow', 'pts_allow_0', 'pts_allow_1_6', 'pts_allow_7_13', 'pts_allow_14_20', 'pts_allow_21_27', 'pts_allow_28_34', 'pts_allow_35p',
  'yds_allow', 'yds_allow_0_100', 'yds_allow_100_199', 'yds_allow_200_299', 'yds_allow_300_349', 'yds_allow_350_399', 'yds_allow_400_449', 'yds_allow_450_499', 'yds_allow_500_549', 'yds_allow_550p',
  'sack', 'int', 'ff', 'blk_kick', 'safe', 'def_td', 'def_st_td', 'def_st_ff', 'def_st_fum_rec', 'def_3_and_out', 'def_4_and_stop', 'tkl_loss',
  'pts_ppr', 'pts_half_ppr', 'pts_std',
]);

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'fantasy-football-wrapped/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

function writeMin(filename, obj) {
  const str = JSON.stringify(obj);
  const full = path.join(OUT_DIR, filename);
  fs.writeFileSync(full, str);
  const gz = zlib.gzipSync(Buffer.from(str), { level: 9 }).length;
  console.log(`Wrote ${filename}: ${(str.length / 1024).toFixed(1)} KB raw / ${(gz / 1024).toFixed(1)} KB gzip`);
}

function cleanName(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+(jr\.?|sr\.?|ii|iii|iv|v)$/, '')
    .replace(/[^a-z]/g, '');
}

async function buildPlayers() {
  console.log('Fetching Sleeper NFL players...');
  const raw = await fetchJson('https://api.sleeper.app/v1/players/nfl');
  const slim = {};
  for (const [id, p] of Object.entries(raw)) {
    const name = p.full_name || `${p.first_name || ''} ${p.last_name || ''}`.trim() || id;
    const fp = Array.isArray(p.fantasy_positions) && p.fantasy_positions.length
      ? p.fantasy_positions
      : p.position ? [p.position] : [];
    const posStr = fp.join('/');
    const team = p.team || '';
    slim[id] = [name, posStr, team];
  }
  writeMin('players.min.json', slim);
  return raw;
}

async function buildStats(season, maxWeek, playersRaw) {
  console.log(`Fetching Sleeper weekly stats for ${season} (Weeks 1-${maxWeek})...`);
  const weeks = Array.from({ length: maxWeek }, (_, i) => i + 1);
  const all = {};
  await Promise.all(
    weeks.map(async (w) => {
      const st = await fetchJson(`https://api.sleeper.app/v1/stats/nfl/regular/${season}/${w}`);
      const slimW = {};
      for (const [pid, obj] of Object.entries(st || {})) {
        const p = playersRaw[pid];
        const fp = p?.fantasy_positions?.length ? p.fantasy_positions : (p?.position ? [p.position] : []);
        if (!fp.some((pos) => FANTASY_POS.has(pos))) continue;
        const filtered = {};
        for (const [k, v] of Object.entries(obj)) {
          if (KEEP_STAT_KEYS.has(k) && v !== 0 && v != null) filtered[k] = v;
        }
        if (Object.keys(filtered).length > 0) slimW[pid] = filtered;
      }
      all[String(w)] = slimW;
    })
  );
  writeMin(`stats-${season}.min.json`, all);
}

function parseCsvLine(line) {
  const cols = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur);
  return cols;
}

async function buildInjuries(season, maxWeek, playersRaw) {
  console.log(`Attempting injury-absence build for ${season} (Weeks 1-${maxWeek})...`);
  try {
    const rosterUrl = `https://github.com/nflverse/nflverse-data/releases/download/weekly_rosters/roster_weekly_${season}.csv.gz`;
    const rRes = await fetch(rosterUrl, { headers: { 'User-Agent': 'fantasy-football-wrapped/1.0' } });
    if (!rRes.ok) {
      console.log(`Skipping live injuries for ${season}: nflverse weekly roster HTTP ${rRes.status}`);
      return false;
    }
    const csvText = zlib.gunzipSync(Buffer.from(await rRes.arrayBuffer())).toString('utf8');
    const lines = csvText.split(/\r?\n/).filter(Boolean);
    const header = parseCsvLine(lines[0]);
    const idx = (col) => header.indexOf(col);
    const iWeek = idx('week');
    const iStatus = idx('status');
    const iDesc = idx('status_description_abbr');
    const iTeam = idx('team');
    const iName = idx('full_name');
    const iSid = idx('sleeper_id');
    if (iSid < 0 || iWeek < 0) return false;

    const statuses = {};
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const st = cols[iStatus];
      if (st !== 'ACT' && st !== 'INA' && st !== 'RES') continue;
      const w = Number(cols[iWeek]);
      const sid = cols[iSid];
      if (!sid || !w || w > maxWeek) continue;
      statuses[w] ??= {};
      statuses[w][sid] = {
        status: st,
        desc: cols[iDesc] || '',
        team: cols[iTeam] || '',
        name: cols[iName] || '',
      };
    }

    const outByWeek = {};
    const clubsByWeek = {};
    await Promise.all(
      Array.from({ length: maxWeek }, (_, idxW) => idxW + 1).map(async (w) => {
        try {
          const pRes = await fetch(`https://www.nfl.com/injuries/league/${season}/reg${w}`, {
            headers: { 'User-Agent': 'Mozilla/5.0' },
          });
          if (!pRes.ok) return;
          const html = await pRes.text();
          const outSet = new Set();
          const clubSet = new Set();
          const units = html.split('<section class="nfl-o-injury-report__unit">').slice(1);
          for (const unit of units) {
            const teamMatches = [...unit.matchAll(/team-abbreviation">\s*([A-Z]+)\s*</g)].map((m) => m[1]).slice(0, 2);
            const bodies = [...unit.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].map((m) => m[1]).slice(0, 2);
            for (let j = 0; j < Math.min(teamMatches.length, bodies.length); j++) {
              const club = { LAR: 'LA', WSH: 'WAS', JAC: 'JAX' }[teamMatches[j]] || teamMatches[j];
              clubSet.add(club);
              for (const tr of bodies[j].matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
                const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) =>
                  m[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").trim()
                );
                if (tds.length >= 5) {
                  const [name, , inj, , game] = tds;
                  if (game === 'Out' && inj && !/personal|rest|suspens|coach|not injury|other/i.test(inj)) {
                    outSet.add(`${club}:${cleanName(name)}`);
                  }
                }
              }
            }
          }
          outByWeek[w] = outSet;
          clubsByWeek[w] = clubSet;
        } catch {
          // ignore individual week failure
        }
      })
    );

    const injMap = {};
    for (let w = 1; w <= maxWeek; w++) {
      const wm = {};
      const wkStatuses = statuses[w] || {};
      const clubs = clubsByWeek[w] || new Set();
      const outSet = outByWeek[w] || new Set();
      for (const [sid, r] of Object.entries(wkStatuses)) {
        const p = playersRaw[sid];
        if (!p || !FANTASY_POS.has(p.position) || !clubs.has(r.team)) continue;
        if (r.status === 'RES' && r.desc === 'R01') {
          wm[sid] = 'I';
        } else if (outSet.has(`${r.team}:${cleanName(r.name)}`) || outSet.has(`${r.team}:${cleanName(p.full_name || '')}`)) {
          wm[sid] = 'O';
        }
      }
      injMap[String(w)] = wm;
    }
    writeMin(`injuries-${season}.min.json`, injMap);
    return true;
  } catch (err) {
    console.log(`Skipping live injuries for ${season}:`, err.message);
    return false;
  }
}

async function main() {
  const state = await fetchJson('https://api.sleeper.app/v1/state/nfl');
  const currentSeason = Number(state.season) || 2026;
  const currentWeek = Math.min(18, Math.max(1, Number(state.week) || 14));
  console.log(`NFL state: season=${currentSeason}, week=${currentWeek}, season_type=${state.season_type}`);

  const playersRaw = await buildPlayers();
  await buildStats(currentSeason, currentWeek, playersRaw);
  await buildStats(currentSeason - 1, 18, playersRaw);
  await buildInjuries(currentSeason, Math.min(17, currentWeek), playersRaw);
  await buildInjuries(currentSeason - 1, 17, playersRaw);

  writeMin('meta.json', {
    updatedAt: new Date().toISOString(),
    currentSeason: String(currentSeason),
    currentWeek,
    seasons: [String(currentSeason), String(currentSeason - 1)],
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
