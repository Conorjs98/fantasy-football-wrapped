import type { LeagueDataset, ManagerData } from '../types';

export type StudioCardStyle = 'bento' | 'poster' | 'headline' | 'og';
export type StudioCardAspect = 'story' | 'square' | 'wide';

export interface StudioTheme {
  name: string;
  bg: string;
  fg: string;
  swatch: string;
  t1?: string;
  t2?: string;
  t3?: string;
  t4?: string;
  sub?: string;
  hi?: string;
  boxBg?: string;
  border?: string;
  card?: string;
  accent?: string;
}

export const STUDIO_THEMES: Record<StudioCardStyle, StudioTheme[]> = {
  bento: [
    {
      name: 'Sleeper Midnight',
      bg: '#0B1221',
      fg: '#F4F7FC',
      swatch: '#00CEB8',
      t1: '#00CEB8',
      t2: '#38BDF8',
      t3: '#A78BFA',
      t4: '#FFD166',
      border: '#26395E',
    },
    {
      name: 'Sleeper Ice',
      bg: '#EEF4FB',
      fg: '#0B1221',
      swatch: '#EEF4FB',
      t1: '#00CEB8',
      t2: '#38BDF8',
      t3: '#FF5A79',
      t4: '#FFD166',
      border: '#0B1221',
    },
    {
      name: 'Red-Zone Navy',
      bg: '#12152A',
      fg: '#F4F7FC',
      swatch: '#FF5A79',
      t1: '#FF5A79',
      t2: '#00CEB8',
      t3: '#FFD166',
      t4: '#38BDF8',
      border: '#31294D',
    },
    {
      name: 'Turf Slate',
      bg: '#0C1E26',
      fg: '#F4F7FC',
      swatch: '#2CE6C3',
      t1: '#2CE6C3',
      t2: '#FFD166',
      t3: '#38BDF8',
      t4: '#A78BFA',
      border: '#1D424F',
    },
    {
      name: 'Royal Playbook',
      bg: '#0F1E46',
      fg: '#F4F7FC',
      swatch: '#38BDF8',
      t1: '#38BDF8',
      t2: '#00CEB8',
      t3: '#FF5A79',
      t4: '#EEF4FB',
      border: '#28458A',
    },
  ],
  poster: [
    { name: 'Sleeper Mint', bg: '#00CEB8', fg: '#0B1221', swatch: '#00CEB8', sub: '#05473F' },
    { name: 'Electric Sky', bg: '#38BDF8', fg: '#0B1221', swatch: '#38BDF8', sub: '#0B3A57' },
    { name: 'Red-Zone Coral', bg: '#FF5A79', fg: '#0B1221', swatch: '#FF5A79', sub: '#570A1B' },
    { name: 'Stadium Violet', bg: '#A78BFA', fg: '#0B1221', swatch: '#A78BFA', sub: '#2E1A69' },
    { name: 'Trophy Gold', bg: '#FFD166', fg: '#0B1221', swatch: '#FFD166', sub: '#573B00' },
  ],
  headline: [
    {
      name: 'Midnight x Mint',
      bg: '#0B1221',
      fg: '#F4F7FC',
      swatch: '#00CEB8',
      hi: '#00CEB8',
      boxBg: '#141F35',
      border: '#26395E',
    },
    {
      name: 'Ice x Navy',
      bg: '#EEF4FB',
      fg: '#0B1221',
      swatch: '#EEF4FB',
      hi: '#009988',
      boxBg: '#FFFFFF',
      border: '#0B1221',
    },
    {
      name: 'Royal x Mint',
      bg: '#1D4ED8',
      fg: '#FFFFFF',
      swatch: '#1D4ED8',
      hi: '#00CEB8',
      boxBg: '#163CB0',
      border: 'rgba(255,255,255,0.25)',
    },
    {
      name: 'Coral x Navy',
      bg: '#FF5A79',
      fg: '#0B1221',
      swatch: '#FF5A79',
      hi: '#FFFFFF',
      boxBg: 'rgba(11,18,33,0.12)',
      border: '#0B1221',
    },
    {
      name: 'Slate x Gold',
      bg: '#141F35',
      fg: '#F4F7FC',
      swatch: '#FFD166',
      hi: '#FFD166',
      boxBg: '#0B1221',
      border: '#2B416B',
    },
  ],
  og: [
    {
      name: 'Sleeper Dark',
      bg: '#0E1628',
      fg: '#F4F7FC',
      swatch: '#00CEB8',
      card: '#18243E',
      accent: '#00CEB8',
      border: '#283C63',
    },
    {
      name: 'Ice Clean',
      bg: '#EEF4FB',
      fg: '#0B1221',
      swatch: '#EEF4FB',
      card: '#FFFFFF',
      accent: '#00A896',
      border: '#0B1221',
    },
    {
      name: 'Deep Sky',
      bg: '#0C1A33',
      fg: '#F4F7FC',
      swatch: '#38BDF8',
      card: '#14294D',
      accent: '#38BDF8',
      border: '#26477D',
    },
    {
      name: 'Primetime',
      bg: '#141229',
      fg: '#F4F7FC',
      swatch: '#A78BFA',
      card: '#201D40',
      accent: '#A78BFA',
      border: '#3B346E',
    },
    {
      name: 'Championship',
      bg: '#17141E',
      fg: '#F4F7FC',
      swatch: '#FFD166',
      card: '#252030',
      accent: '#FFD166',
      border: '#473D5C',
    },
  ],
};

function formatRec(m: { wins: number; losses: number; ties?: number }) {
  return m.ties ? `${m.wins}-${m.losses}-${m.ties}` : `${m.wins}-${m.losses}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function loadImage(src: string | null | undefined, fallback?: string | null): Promise<HTMLImageElement | null> {
  const attempt = async (url: string | null | undefined): Promise<HTMLImageElement | null> => {
    if (!url) return null;
    try {
      const res = await fetch(url, { mode: 'cors', cache: 'force-cache' });
      if (!res.ok) return null;
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      return await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(objUrl);
          resolve(img);
        };
        img.onerror = () => {
          URL.revokeObjectURL(objUrl);
          resolve(null);
        };
        img.src = objUrl;
      });
    } catch {
      return null;
    }
  };
  return attempt(src).then((img) => (img ? img : fallback && fallback !== src ? attempt(fallback) : null));
}

async function ensureFonts() {
  try {
    await Promise.all([
      document.fonts.load('900 56px Archivo'),
      document.fonts.load('800 54px Outfit'),
      document.fonts.load('700 22px "JetBrains Mono"'),
    ]);
  } catch {
    // ignore font load errors
  }
}

export async function renderStudioCardBlob(
  manager: ManagerData,
  dataset: LeagueDataset,
  style: StudioCardStyle,
  themeIdx: number,
  aspect: StudioCardAspect
): Promise<Blob> {
  await ensureFonts();
  const { league } = dataset;
  const themes = STUDIO_THEMES[style];
  const t = themes[themeIdx % themes.length];

  const [W, H] = aspect === 'story' ? [1080, 1920] : aspect === 'square' ? [1080, 1080] : [1440, 1080];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const teamImg = await loadImage(manager.avatar, manager.fallbackAvatar);
  const rec = formatRec(manager);
  const luckStr = `${manager.luckDelta >= 0 ? '+' : ''}${manager.luckDelta.toFixed(1)}W`;
  const apRec = manager.allPlayTies
    ? `${manager.allPlayWins}-${manager.allPlayLosses}-${manager.allPlayTies}`
    : `${manager.allPlayWins}-${manager.allPlayLosses}`;
  const seedBadge = manager.inPlayoffs
    ? manager.hasBye
      ? `#${manager.seed} SEED · BYE`
      : `#${manager.seed} SEED · PLAYOFFS`
    : `#${manager.seed} SEED · OUT`;

  // Solid flat poster background
  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, W, H);

  // Outer frame stroke
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 34);
  ctx.lineWidth = 5;
  ctx.strokeStyle = style === 'poster' ? '#0B1221' : t.border || '#26395E';
  ctx.stroke();

  // Header: Avatar + Exact Sleeper Team Name + Handle
  const avX = 80;
  const avY = 76;
  const avS = 84;
  ctx.save();
  drawRoundedRect(ctx, avX + 5, avY + 5, avS, avS, 20);
  ctx.fillStyle = style === 'poster' ? '#0B1221' : '#040812';
  ctx.fill();
  drawRoundedRect(ctx, avX, avY, avS, avS, 20);
  ctx.clip();
  if (teamImg) {
    ctx.drawImage(teamImg, avX, avY, avS, avS);
  } else {
    ctx.fillStyle = '#00CEB8';
    ctx.fillRect(avX, avY, avS, avS);
    ctx.fillStyle = '#0B1221';
    ctx.font = '900 32px "Archivo", "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(manager.teamName.slice(0, 2).toUpperCase(), avX + avS / 2, avY + avS / 2 + 11);
    ctx.textAlign = 'left';
  }
  ctx.restore();
  drawRoundedRect(ctx, avX, avY, avS, avS, 20);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0B1221';
  ctx.stroke();

  ctx.fillStyle = t.fg;
  ctx.font = '900 38px "Archivo", "Outfit", sans-serif';
  const safeName = manager.teamName.length > 26 ? manager.teamName.slice(0, 25) + '…' : manager.teamName;
  ctx.fillText(safeName, avX + avS + 24, avY + 38);

  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.globalAlpha = 0.72;
  ctx.fillText(`@${manager.displayName} · ${league.name.toUpperCase()} · ${league.season}`, avX + avS + 24, avY + 72);
  ctx.globalAlpha = 1;

  // Seed Badge Top Right
  const badgeW = 264;
  const badgeBg = style === 'poster' ? '#0B1221' : t.t1 || t.hi || t.accent || '#00CEB8';
  const badgeInk = style === 'poster' ? t.bg : '#0B1221';
  drawRoundedRect(ctx, W - 80 - badgeW, 88, badgeW, 52, 26);
  ctx.fillStyle = badgeBg;
  ctx.fill();
  ctx.fillStyle = badgeInk;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(seedBadge, W - 80 - badgeW / 2, 121);
  ctx.textAlign = 'left';

  // Body by Card Style
  if (style === 'bento') {
    const fourthLabel = league.capabilities.isBestBall ? 'POINTS AGAINST' : 'COACHING IQ';
    const fourthVal = league.capabilities.isBestBall
      ? manager.paOfficial.toFixed(1)
      : `${manager.coachingEff.toFixed(1)}%`;
    const tiles = [
      { k: 'POINTS FOR', v: manager.pfOfficial.toFixed(1), sub: `#${manager.pfRank} of ${league.numTeams}`, bg: t.t1 || '#00CEB8' },
      { k: 'RECORD', v: rec, sub: `All-Play ${apRec}`, bg: t.t2 || '#38BDF8' },
      { k: 'SCHEDULE LUCK', v: luckStr, sub: `Expected ${manager.expectedWins.toFixed(1)}W`, bg: t.t3 || '#A78BFA' },
      { k: fourthLabel, v: fourthVal, sub: league.capabilities.isBestBall ? `#${manager.paRank} toughest` : `#${manager.coachingRank} coach`, bg: t.t4 || '#FFD166' },
    ];
    const pad = 80;
    const gap = 24;
    const bw = (W - pad * 2 - gap) / 2;
    const bh = aspect === 'story' ? 320 : 215;
    const startY = aspect === 'story' ? 230 : 205;

    tiles.forEach((tile, i) => {
      const x = pad + (i % 2) * (bw + gap);
      const y = startY + Math.floor(i / 2) * (bh + gap);
      drawRoundedRect(ctx, x + 8, y + 8, bw, bh, 26);
      ctx.fillStyle = '#040812';
      ctx.fill();
      drawRoundedRect(ctx, x, y, bw, bh, 26);
      ctx.fillStyle = tile.bg;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0B1221';
      ctx.stroke();

      ctx.fillStyle = '#0B1221';
      ctx.font = '700 21px "JetBrains Mono", monospace';
      ctx.globalAlpha = 0.78;
      ctx.fillText(tile.k, x + 28, y + 48);
      ctx.globalAlpha = 1;

      ctx.font = `900 ${aspect === 'story' ? 92 : 76}px "Archivo", "Outfit", sans-serif`;
      ctx.fillText(tile.v, x + 28, y + bh - 62);

      ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
      ctx.globalAlpha = 0.8;
      ctx.fillText(tile.sub, x + 28, y + bh - 26);
      ctx.globalAlpha = 1;
    });

    if (aspect === 'story') {
      // Extra MVP & Quote block on tall 9:16
      const boxY = startY + bh * 2 + gap * 2 + 24;
      drawRoundedRect(ctx, pad, boxY, W - pad * 2, 160, 26);
      ctx.fillStyle = t.bg === '#EEF4FB' ? '#FFFFFF' : '#141F35';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = t.border || '#26395E';
      ctx.stroke();

      ctx.fillStyle = t.t1 || '#00CEB8';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(`TEAM MVP · ${manager.mvp.pos} · ${manager.mvp.sharePct}% OF OFFENSE`, pad + 28, boxY + 48);

      ctx.fillStyle = t.fg;
      ctx.font = '900 44px "Archivo", "Outfit", sans-serif';
      ctx.fillText(`${manager.mvp.name} (${manager.mvp.points} pts)`, pad + 28, boxY + 114);

      const qY = boxY + 205;
      ctx.fillStyle = t.t1 || '#00CEB8';
      ctx.fillRect(pad, qY, 8, 125);
      ctx.fillStyle = t.fg;
      ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
      const lines = wrapText(ctx, `"${manager.copy.posterQuote}"`, W - pad * 2 - 36).slice(0, 3);
      lines.forEach((ln, idx) => ctx.fillText(ln, pad + 28, qY + 34 + idx * 42));
    }
  } else if (style === 'poster') {
    const startY = aspect === 'story' ? 270 : 210;
    ctx.fillStyle = t.sub || '#05473F';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText('TOTAL REGULAR-SEASON POINTS', 80, startY);

    ctx.fillStyle = '#0B1221';
    ctx.font = `900 ${aspect === 'wide' ? 196 : 164}px "Archivo", "Outfit", sans-serif`;
    ctx.fillText(manager.pfOfficial.toFixed(1), 76, startY + (aspect === 'wide' ? 175 : 148));

    ctx.fillStyle = '#0B1221';
    ctx.fillRect(80, startY + 215, W - 160, 4);

    // 2 columns: Top Starters | Peak Stats
    const colY = startY + 265;
    ctx.fillStyle = t.sub || '#05473F';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('TOP STARTERS', 80, colY);
    ctx.textAlign = 'right';
    ctx.fillText('SEASON RECEIPTS', W - 80, colY);
    ctx.textAlign = 'left';

    const topPlayers = [manager.mvp, ...manager.supportingCast].slice(0, aspect === 'story' ? 5 : 4);
    topPlayers.forEach((p, i) => {
      ctx.fillStyle = '#0B1221';
      ctx.font = '800 34px "Archivo", "Outfit", sans-serif';
      ctx.fillText(`${i + 1}. ${p.name}`, 80, colY + 58 + i * 56);
    });

    const stats = [
      `RECORD ${rec}`,
      `LUCK ${luckStr}`,
      `PEAK WK ${manager.bestWeek.pts.toFixed(1)}`,
      league.capabilities.isBestBall ? `PA ${manager.paOfficial.toFixed(1)}` : `COACH IQ ${manager.coachingEff.toFixed(1)}%`,
    ];
    ctx.textAlign = 'right';
    stats.forEach((s, i) => {
      ctx.fillStyle = '#0B1221';
      ctx.font = '900 34px "Archivo", "Outfit", sans-serif';
      ctx.fillText(s, W - 80, colY + 58 + i * 56);
    });
    ctx.textAlign = 'left';
  } else if (style === 'headline') {
    const startY = aspect === 'story' ? 300 : 250;
    ctx.fillStyle = t.fg;
    ctx.font = `900 ${aspect === 'wide' ? 84 : 74}px "Archivo", "Outfit", sans-serif`;
    ctx.fillText(`This season I scored`, 80, startY);
    ctx.fillStyle = t.hi || '#00CEB8';
    ctx.fillText(`${manager.pfOfficial.toFixed(1)} pts`, 80, startY + 92);
    ctx.fillStyle = t.fg;
    ctx.fillText(`and finished ${rec}.`, 80, startY + 184);

    // 6-box stat grid
    const items = [
      ['ALL-PLAY', apRec],
      ['LUCK', luckStr],
      [league.capabilities.isBestBall ? 'PA' : 'COACH IQ', league.capabilities.isBestBall ? manager.paOfficial.toFixed(0) : `${manager.coachingEff.toFixed(1)}%`],
      ['PEAK WK', manager.bestWeek.pts.toFixed(1)],
      ['BENCH', manager.benchLeft.toFixed(0)],
      ['SEED', `#${manager.seed}`],
    ];
    const pad = 80;
    const gap = 18;
    const cols = 3;
    const bw = (W - pad * 2 - gap * (cols - 1)) / cols;
    const bh = aspect === 'story' ? 165 : 122;
    const gridY = startY + (aspect === 'story' ? 270 : 225);

    items.forEach(([k, v], i) => {
      const x = pad + (i % cols) * (bw + gap);
      const y = gridY + Math.floor(i / cols) * (bh + gap);
      drawRoundedRect(ctx, x, y, bw, bh, 20);
      ctx.fillStyle = t.boxBg || '#141F35';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = t.border || '#26395E';
      ctx.stroke();

      ctx.fillStyle = t.fg;
      ctx.globalAlpha = 0.65;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(k, x + 22, y + 40);
      ctx.globalAlpha = 1;

      ctx.fillStyle = i === 1 ? t.hi || t.fg : t.fg;
      ctx.font = '900 44px "Archivo", "Outfit", sans-serif';
      ctx.fillText(v, x + 22, y + bh - 26);
    });
  } else {
    // OG Broadcast Bento
    const pad = 80;
    const startY = aspect === 'story' ? 250 : 215;

    ctx.fillStyle = t.accent || '#00CEB8';
    ctx.font = '900 52px "Archivo", "Outfit", sans-serif';
    ctx.fillText(manager.copy.archetype.toUpperCase(), pad, startY);

    ctx.fillStyle = t.fg;
    ctx.globalAlpha = 0.78;
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    const quoteLines = wrapText(ctx, manager.copy.posterQuote, W - pad * 2).slice(0, 2);
    quoteLines.forEach((ln, i) => ctx.fillText(ln, pad, startY + 54 + i * 38));
    ctx.globalAlpha = 1;

    const cols = aspect === 'wide' ? 4 : 2;
    const gap = 20;
    const bw = (W - pad * 2 - gap * (cols - 1)) / cols;
    const bh = aspect === 'story' ? 220 : 175;
    const gY = startY + 150;
    const ogTiles = [
      ['RECORD', rec],
      ['POINTS FOR', manager.pfOfficial.toFixed(1)],
      ['LUCK INDEX', luckStr],
      [league.capabilities.isBestBall ? 'POINTS AGAINST' : 'COACHING IQ', league.capabilities.isBestBall ? manager.paOfficial.toFixed(1) : `${manager.coachingEff.toFixed(1)}%`],
    ];
    ogTiles.forEach(([k, v], i) => {
      const x = pad + (i % cols) * (bw + gap);
      const y = gY + Math.floor(i / cols) * (bh + gap);
      drawRoundedRect(ctx, x, y, bw, bh, 22);
      ctx.fillStyle = t.card || '#18243E';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = t.border || '#283C63';
      ctx.stroke();

      ctx.fillStyle = t.fg;
      ctx.globalAlpha = 0.65;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(k, x + 24, y + 44);
      ctx.globalAlpha = 1;

      ctx.fillStyle = i === 2 ? t.accent || '#00CEB8' : t.fg;
      ctx.font = `900 ${aspect === 'wide' ? 54 : 62}px "Archivo", "Outfit", sans-serif`;
      ctx.fillText(v, x + 24, y + bh - 34);
    });
  }

  // 14-Week W/L Strip near bottom
  const stripY = H - 255;
  const stripW = W - 160;
  const numWks = Math.max(1, manager.weeks.length);
  const cellGap = numWks > 15 ? 6 : 10;
  const cellW = (stripW - cellGap * (numWks - 1)) / numWks;

  ctx.fillStyle = t.fg;
  ctx.globalAlpha = 0.65;
  ctx.font = '700 19px "JetBrains Mono", monospace';
  ctx.fillText(`WEEKLY RECEIPTS (${league.weeksCovered.toUpperCase()})`, 80, stripY - 18);
  ctx.globalAlpha = 1;

  manager.weeks.forEach((wk, idx) => {
    const x = 80 + idx * (cellW + cellGap);
    drawRoundedRect(ctx, x, stripY, cellW, 64, 12);
    ctx.fillStyle = wk.tied
      ? '#CBD5E1'
      : wk.won
        ? style === 'poster'
          ? '#0B1221'
          : '#00CEB8'
        : style === 'poster'
          ? 'rgba(11,18,33,0.22)'
          : '#FF5A79';
    ctx.fill();
    ctx.fillStyle = wk.won ? (style === 'poster' ? t.bg : '#0B1221') : '#0B1221';
    ctx.font = '900 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(wk.tied ? 'T' : wk.won ? 'W' : 'L', x + cellW / 2, stripY + 40);
  });
  ctx.textAlign = 'left';

  // Footer
  ctx.fillStyle = t.fg;
  ctx.font = '900 28px "Archivo", "Outfit", sans-serif';
  ctx.fillText(manager.copy.archetype.toUpperCase(), 80, H - 92);
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.globalAlpha = 0.72;
  ctx.textAlign = 'right';
  ctx.fillText(`SLEEPER WRAPPED ${league.season}`, W - 80, H - 94);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode studio PNG'));
    }, 'image/png');
  });
}
