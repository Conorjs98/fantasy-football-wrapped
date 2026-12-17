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
      document.fonts.load('700 34px "Plus Jakarta Sans"'),
    ]);
  } catch {
    // ignore font load errors
  }
}

const POS_COLOR: Record<string, string> = {
  QB: '#FF7597',
  RB: '#00CEB8',
  WR: '#38BDF8',
  TE: '#FBBF24',
  K: '#A78BFA',
  DEF: '#F97316',
  DL: '#FB7185',
  LB: '#34D399',
  DB: '#60A5FA',
};

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) {
    s = s.slice(0, -1);
  }
  return `${s.trimEnd()}…`;
}

function drawGridBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: StudioTheme,
  style: StudioCardStyle,
  accent: string
) {
  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, W, H);

  const light = isLightHex(t.bg) || style === 'poster';
  ctx.save();
  ctx.strokeStyle = light ? 'rgba(11, 18, 33, 0.055)' : 'rgba(255, 255, 255, 0.036)';
  ctx.lineWidth = 1.5;
  for (let x = 36; x <= W - 36; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 36);
    ctx.lineTo(x, H - 36);
    ctx.stroke();
  }
  for (let y = 36; y <= H - 36; y += 48) {
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(W - 36, y);
    ctx.stroke();
  }
  ctx.restore();

  // Outer frame stroke
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 34);
  ctx.lineWidth = 5;
  ctx.strokeStyle = style === 'poster' ? '#0B1221' : t.border || '#26395E';
  ctx.stroke();

  // Bottom editorial accent trim clipped to frame
  ctx.save();
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 34);
  ctx.clip();
  ctx.fillStyle = style === 'poster' ? '#0B1221' : accent;
  ctx.fillRect(36, H - 46, W - 72, 10);
  ctx.restore();
}

function drawUnifiedMvpQuoteCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  manager: ManagerData,
  mvpImg: HTMLImageElement | null,
  surfaceBg: string,
  borderColor: string,
  fgColor: string,
  kickerColor: string,
  ptsColor: string,
  shadowColor: string,
  includeQuote = true
) {
  drawRoundedRect(ctx, x + 8, y + 8, w, h, 28);
  ctx.fillStyle = shadowColor;
  ctx.fill();

  drawRoundedRect(ctx, x, y, w, h, 28);
  ctx.fillStyle = surfaceBg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  // Top MVP section
  const mvpSectionH = includeQuote ? 166 : h;
  const crestS = 96;
  const crestX = x + 32;
  const crestY = y + Math.round((mvpSectionH - crestS) / 2);
  const posColor = POS_COLOR[manager.mvp.pos] || ptsColor;

  ctx.save();
  ctx.beginPath();
  ctx.arc(crestX + crestS / 2, crestY + crestS / 2, crestS / 2 + 4, 0, Math.PI * 2);
  ctx.fillStyle = posColor;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(crestX + crestS / 2, crestY + crestS / 2, crestS / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#0D1E2E';
  ctx.fillRect(crestX, crestY, crestS, crestS);
  if (mvpImg) {
    ctx.drawImage(mvpImg, crestX, crestY, crestS, crestS);
  } else {
    ctx.fillStyle = posColor;
    ctx.font = '900 34px "Archivo", "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(manager.mvp.pos || 'MVP', crestX + crestS / 2, crestY + crestS / 2 + 12);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  // Right-aligned MVP points block
  const ptsStr = `${manager.mvp.points ?? 0}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = ptsColor;
  ctx.font = '900 34px "Archivo", "Outfit", sans-serif';
  const ptsBlockW = Math.max(128, ctx.measureText(ptsStr).width + 16);
  ctx.fillText(ptsStr, x + w - 34, y + Math.round(mvpSectionH / 2) + 14);
  ctx.fillStyle = fgColor;
  ctx.globalAlpha = 0.6;
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText('STARTER PTS', x + w - 34, y + Math.round(mvpSectionH / 2) + 40);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  // Left-aligned MVP kicker + player name
  const tx = crestX + crestS + 28;
  const maxNameW = w - (tx - x) - ptsBlockW - 48;

  ctx.fillStyle = kickerColor;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  const shareLabel = manager.mvp.sharePct ? ` · ${manager.mvp.sharePct}% OF OFFENSE` : '';
  ctx.fillText(fitText(ctx, `TEAM MVP${shareLabel}`, maxNameW), tx, y + Math.round(mvpSectionH / 2) - 18);

  ctx.fillStyle = fgColor;
  ctx.font = '900 42px "Archivo", "Outfit", sans-serif';
  ctx.fillText(fitText(ctx, manager.mvp.name, maxNameW), tx, y + Math.round(mvpSectionH / 2) + 34);

  if (!includeQuote) return;

  // Hairline divider
  ctx.fillStyle = borderColor;
  ctx.fillRect(x + 32, y + mvpSectionH, w - 64, 2);

  // Bottom editorial quote section
  const quoteTop = y + mvpSectionH + 30;
  const quoteAvailH = h - mvpSectionH - 60;
  const quoteMaxW = w - 110;
  const quoteText = `"${manager.copy.posterQuote}"`;

  let qFontSize = 40;
  ctx.font = `700 ${qFontSize}px "Plus Jakarta Sans", sans-serif`;
  let qLines = wrapText(ctx, quoteText, quoteMaxW);
  if (qLines.length > 2) {
    qFontSize = 33;
    ctx.font = `700 ${qFontSize}px "Plus Jakarta Sans", sans-serif`;
    qLines = wrapText(ctx, quoteText, quoteMaxW).slice(0, 3);
  }
  const lineStep = qFontSize === 40 ? 52 : 43;
  const textBlockH = qLines.length * lineStep;
  const barH = Math.max(96, Math.min(quoteAvailH, textBlockH + 22));
  const barY = quoteTop + Math.round((quoteAvailH - barH) / 2);

  drawRoundedRect(ctx, x + 32, barY, 8, barH, 4);
  ctx.fillStyle = kickerColor;
  ctx.fill();

  ctx.fillStyle = fgColor;
  const firstLineY = barY + Math.round((barH - (qLines.length - 1) * lineStep) / 2) + Math.round(qFontSize * 0.34);
  qLines.forEach((ln, idx) => {
    ctx.fillText(ln, x + 62, firstLineY + idx * lineStep);
  });
}

function summarizeSeasonSplit(weeks: ManagerData['weeks']): {
  label: string;
  splitIdx: number | null;
  earlyWinRate: number;
  lateWinRate: number;
} {
  const n = weeks.length;
  if (n < 6) {
    const w = weeks.filter((wk) => wk.won).length;
    const l = weeks.filter((wk) => !wk.won && !wk.tied).length;
    const t = weeks.filter((wk) => wk.tied).length;
    return {
      label: t ? `${w}-${l}-${t} OVERALL` : `${w}-${l} OVERALL`,
      splitIdx: null,
      earlyWinRate: 0.5,
      lateWinRate: 0.5,
    };
  }

  // Pick the most informative narrative split (prefer 4-week start if stark contrast, else midpoint)
  const candidates = n >= 10 ? [4, Math.floor(n / 2)] : [Math.floor(n / 2)];
  let bestSplit = candidates[candidates.length - 1];
  let bestDiff = -1;

  for (const idx of candidates) {
    const a = weeks.slice(0, idx);
    const b = weeks.slice(idx);
    const ra = a.filter((wk) => wk.won).length / Math.max(1, a.length);
    const rb = b.filter((wk) => wk.won).length / Math.max(1, b.length);
    const diff = Math.abs(rb - ra);
    if (diff > bestDiff + 0.08) {
      bestDiff = diff;
      bestSplit = idx;
    }
  }

  const early = weeks.slice(0, bestSplit);
  const late = weeks.slice(bestSplit);
  const fmt = (arr: ManagerData['weeks']) => {
    const w = arr.filter((wk) => wk.won).length;
    const l = arr.filter((wk) => !wk.won && !wk.tied).length;
    const t = arr.filter((wk) => wk.tied).length;
    return t ? `${w}-${l}-${t}` : `${w}-${l}`;
  };
  const earlyRate = early.filter((wk) => wk.won).length / Math.max(1, early.length);
  const lateRate = late.filter((wk) => wk.won).length / Math.max(1, late.length);

  return {
    label: `${fmt(early)} START  ·  ${fmt(late)} FINISH`,
    splitIdx: bestSplit,
    earlyWinRate: earlyRate,
    lateWinRate: lateRate,
  };
}

function drawStoryWeeklyStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  headerY: number,
  w: number,
  manager: ManagerData,
  league: LeagueDataset['league'],
  t: StudioTheme,
  style: StudioCardStyle,
  accent: string
) {
  const weeks = manager.weeks;
  const numWks = Math.max(1, weeks.length);
  const split = summarizeSeasonSplit(weeks);

  // Header row
  ctx.fillStyle = t.fg;
  ctx.globalAlpha = 0.72;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(`WEEKLY RECEIPTS (${league.weeksCovered.toUpperCase()})`, x, headerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = style === 'poster' ? '#0B1221' : accent;
  ctx.globalAlpha = style === 'poster' ? 0.85 : 0.95;
  ctx.fillText(split.label, x + w, headerY);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;

  // Oversized W/L capsules
  const stripY = headerY + 28;
  const cellGap = numWks > 15 ? 6 : 10;
  const cellW = (w - cellGap * (numWks - 1)) / numWks;
  const cellH = 92;
  const shadowColor = isLightHex(t.bg) && style !== 'poster' ? 'rgba(11,18,33,0.14)' : '#040812';
  const compactWkLabel = numWks > 14;

  weeks.forEach((wk, idx) => {
    const cx = x + idx * (cellW + cellGap);
    if (style !== 'poster') {
      drawRoundedRect(ctx, cx + 3, stripY + 4, cellW, cellH, 14);
      ctx.fillStyle = shadowColor;
      ctx.fill();
    }
    drawRoundedRect(ctx, cx, stripY, cellW, cellH, 14);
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
    ctx.font = `900 ${numWks > 15 ? 22 : 26}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(wk.tied ? 'T' : wk.won ? 'W' : 'L', cx + cellW / 2, stripY + 55);

    ctx.fillStyle = t.fg;
    ctx.globalAlpha = 0.55;
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText(compactWkLabel ? `${wk.week}` : `W${wk.week}`, cx + cellW / 2, stripY + cellH + 30);
    ctx.globalAlpha = 1;
  });
  ctx.textAlign = 'left';

  // Phase underlines beneath the week labels
  if (split.splitIdx && split.splitIdx > 0 && split.splitIdx < numWks) {
    const brY = stripY + cellH + 52;
    const earlyEnd = x + split.splitIdx * cellW + (split.splitIdx - 1) * cellGap;
    const lateStart = x + split.splitIdx * (cellW + cellGap);
    const lateEnd = x + w;

    const earlyCol =
      style === 'poster'
        ? split.earlyWinRate >= 0.5
          ? 'rgba(11,18,33,0.72)'
          : 'rgba(11,18,33,0.25)'
        : split.earlyWinRate >= 0.5
          ? 'rgba(0, 206, 184, 0.58)'
          : 'rgba(255, 90, 121, 0.58)';
    const lateCol =
      style === 'poster'
        ? split.lateWinRate >= 0.5
          ? 'rgba(11,18,33,0.72)'
          : 'rgba(11,18,33,0.25)'
        : split.lateWinRate >= 0.5
          ? 'rgba(0, 206, 184, 0.58)'
          : 'rgba(255, 90, 121, 0.58)';

    drawRoundedRect(ctx, x, brY, earlyEnd - x, 6, 3);
    ctx.fillStyle = earlyCol;
    ctx.fill();

    drawRoundedRect(ctx, lateStart, brY, lateEnd - lateStart, 6, 3);
    ctx.fillStyle = lateCol;
    ctx.fill();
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

  const [teamImg, mvpImg] = await Promise.all([
    loadImage(manager.avatar, manager.fallbackAvatar),
    loadImage(manager.mvp.photo),
  ]);

  const rec = formatRec(manager);
  const luckStr = `${manager.luckDelta >= 0 ? '+' : ''}${manager.luckDelta.toFixed(1)}W`;
  const apRec = manager.allPlayTies
    ? `${manager.allPlayWins}-${manager.allPlayLosses}-${manager.allPlayTies}`
    : `${manager.allPlayWins}-${manager.allPlayLosses}`;
  const apPct =
    manager.allPlayTotal > 0
      ? ` (${(((manager.allPlayWins + manager.allPlayTies * 0.5) / manager.allPlayTotal) * 100).toFixed(1)}%)`
      : '';
  const seedBadge = manager.inPlayoffs
    ? manager.hasBye
      ? `#${manager.seed} SEED · BYE`
      : `#${manager.seed} SEED · PLAYOFFS`
    : `#${manager.seed} SEED · OUT`;
  const ppg = (manager.pfOfficial / Math.max(1, manager.weeks.length)).toFixed(1);

  const primaryAccent = t.t1 || t.hi || t.accent || '#00CEB8';
  const secondaryAccent = t.t2 || t.hi || t.accent || '#00CEB8';
  const lightTheme = isLightHex(t.bg) && style !== 'poster';
  const cardSurface = lightTheme ? '#FFFFFF' : t.card || t.boxBg || '#181C36';
  const cardBorder = t.border || '#26395E';
  const hardShadow = lightTheme ? 'rgba(11,18,33,0.16)' : '#040812';

  // Backdrop grid + crisp frame + single bottom accent trim
  drawGridBackdrop(ctx, W, H, t, style, primaryAccent);

  // Header: Avatar + Exact Sleeper Team Name + Handle + Seed Badge
  const avX = 80;
  const avY = 74;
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

  // Seed Badge Top Right
  const badgeW = 268;
  const badgeX = W - 80 - badgeW;
  const badgeBg = style === 'poster' ? '#0B1221' : primaryAccent;
  const badgeInk = style === 'poster' ? t.bg : '#0B1221';
  if (style !== 'poster') {
    drawRoundedRect(ctx, badgeX + 4, 90, badgeW, 52, 26);
    ctx.fillStyle = hardShadow;
    ctx.fill();
  }
  drawRoundedRect(ctx, badgeX, 86, badgeW, 52, 26);
  ctx.fillStyle = badgeBg;
  ctx.fill();
  ctx.fillStyle = badgeInk;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(seedBadge, badgeX + badgeW / 2, 119);
  ctx.textAlign = 'left';

  const headerTextX = avX + avS + 24;
  const headerMaxW = badgeX - headerTextX - 24;

  ctx.fillStyle = t.fg;
  ctx.font = '900 39px "Archivo", "Outfit", sans-serif';
  ctx.fillText(fitText(ctx, manager.teamName, headerMaxW), headerTextX, avY + 38);

  const metaLine = `@${manager.displayName} · ${league.name.toUpperCase()} · ${league.season}`;
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.globalAlpha = 0.72;
  ctx.fillText(fitText(ctx, metaLine, headerMaxW), headerTextX, avY + 72);
  ctx.globalAlpha = 1;

  // Body by Card Style
  if (style === 'bento') {
    const fourthLabel = league.capabilities.isBestBall ? 'POINTS AGAINST' : 'COACHING IQ';
    const fourthVal = league.capabilities.isBestBall
      ? manager.paOfficial.toFixed(1)
      : `${manager.coachingEff.toFixed(1)}%`;
    const tiles = [
      { k: 'POINTS FOR', v: manager.pfOfficial.toFixed(1), sub: `#${manager.pfRank} of ${league.numTeams} · ${ppg} PPG`, bg: t.t1 || '#00CEB8' },
      { k: 'RECORD', v: rec, sub: `All-Play ${apRec}${apPct}`, bg: t.t2 || '#38BDF8' },
      { k: 'SCHEDULE LUCK', v: luckStr, sub: `Expected ${manager.expectedWins.toFixed(1)}W`, bg: t.t3 || '#A78BFA' },
      { k: fourthLabel, v: fourthVal, sub: league.capabilities.isBestBall ? `#${manager.paRank} toughest` : `#${manager.coachingRank} coach in league`, bg: t.t4 || '#FFD166' },
    ];
    const pad = 80;
    const gap = 24;
    const bw = (W - pad * 2 - gap) / 2;
    const bh = aspect === 'story' ? 356 : 215;
    const startY = aspect === 'story' ? 206 : 205;

    const baseSize = aspect === 'story' ? 94 : 76;
    ctx.font = `900 ${baseSize}px "Archivo", "Outfit", sans-serif`;
    const maxTileTextW = Math.max(...tiles.map((tile) => ctx.measureText(tile.v).width));
    const uniformSize = maxTileTextW > bw - 56 ? Math.floor(baseSize * ((bw - 56) / maxTileTextW)) : baseSize;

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

      ctx.font = `900 ${uniformSize}px "Archivo", "Outfit", sans-serif`;
      ctx.fillText(tile.v, x + 28, y + bh - 62);

      ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
      ctx.globalAlpha = 0.84;
      ctx.fillText(fitText(ctx, tile.sub, bw - 56), x + 28, y + bh - 24);
      ctx.globalAlpha = 1;
    });

    if (aspect === 'story') {
      const cardY = startY + bh * 2 + gap + 34;
      drawUnifiedMvpQuoteCard(
        ctx,
        pad,
        cardY,
        W - pad * 2,
        382,
        manager,
        mvpImg,
        cardSurface,
        cardBorder,
        t.fg,
        primaryAccent,
        secondaryAccent,
        hardShadow,
        true
      );
    }
  } else if (style === 'poster') {
    const startY = aspect === 'story' ? 246 : 210;
    ctx.fillStyle = t.sub || '#05473F';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText('TOTAL REGULAR-SEASON POINTS', 80, startY);

    ctx.fillStyle = '#0B1221';
    ctx.font = `900 ${aspect === 'wide' ? 196 : 178}px "Archivo", "Outfit", sans-serif`;
    ctx.fillText(manager.pfOfficial.toFixed(1), 76, startY + (aspect === 'wide' ? 175 : 158));

    ctx.fillStyle = '#0B1221';
    ctx.fillRect(80, startY + 212, W - 160, 5);

    // 2 columns: Top Starters | Season Receipts
    const colY = startY + 260;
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
      ctx.fillText(fitText(ctx, `${i + 1}. ${p.name}`, (W - 180) * 0.56), 80, colY + 60 + i * 58);
    });

    const stats = [
      `RECORD ${rec}`,
      `LUCK ${luckStr}`,
      `PEAK WK ${manager.bestWeek.pts.toFixed(1)}`,
      league.capabilities.isBestBall ? `PA ${manager.paOfficial.toFixed(1)}` : `COACH IQ ${manager.coachingEff.toFixed(1)}%`,
      ...(aspect === 'story' ? [`ALL-PLAY ${apRec}`] : []),
    ];
    ctx.textAlign = 'right';
    stats.forEach((s, i) => {
      ctx.fillStyle = '#0B1221';
      ctx.font = '900 34px "Archivo", "Outfit", sans-serif';
      ctx.fillText(s, W - 80, colY + 60 + i * 58);
    });
    ctx.textAlign = 'left';

    if (aspect === 'story') {
      drawUnifiedMvpQuoteCard(
        ctx,
        80,
        966,
        W - 160,
        406,
        manager,
        mvpImg,
        '#0B1221',
        'rgba(244,247,252,0.18)',
        '#F4F7FC',
        t.bg,
        t.bg,
        'rgba(11,18,33,0.28)',
        true
      );
    }
  } else if (style === 'headline') {
    const startY = aspect === 'story' ? 286 : 250;
    ctx.fillStyle = t.fg;
    ctx.font = `900 ${aspect === 'wide' ? 84 : 76}px "Archivo", "Outfit", sans-serif`;
    ctx.fillText(`This season I scored`, 80, startY);
    ctx.fillStyle = t.hi || '#00CEB8';
    ctx.fillText(`${manager.pfOfficial.toFixed(1)} pts`, 80, startY + 94);
    ctx.fillStyle = t.fg;
    ctx.fillText(`and finished ${rec}.`, 80, startY + 188);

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
    const bh = aspect === 'story' ? 168 : 122;
    const gridY = startY + (aspect === 'story' ? 256 : 225);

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
      ctx.fillText(k, x + 22, y + 42);
      ctx.globalAlpha = 1;

      ctx.fillStyle = i === 1 ? t.hi || t.fg : t.fg;
      ctx.font = '900 46px "Archivo", "Outfit", sans-serif';
      ctx.fillText(v, x + 22, y + bh - 28);
    });

    if (aspect === 'story') {
      const cardY = gridY + bh * 2 + gap + 42;
      drawUnifiedMvpQuoteCard(
        ctx,
        pad,
        cardY,
        W - pad * 2,
        406,
        manager,
        mvpImg,
        cardSurface,
        cardBorder,
        t.fg,
        primaryAccent,
        primaryAccent,
        hardShadow,
        true
      );
    }
  } else {
    // OG Broadcast Bento
    const pad = 80;
    const startY = aspect === 'story' ? 252 : 215;

    ctx.fillStyle = t.accent || '#00CEB8';
    ctx.font = '900 54px "Archivo", "Outfit", sans-serif';
    ctx.fillText(fitText(ctx, manager.copy.archetype.toUpperCase(), W - pad * 2), pad, startY);

    ctx.fillStyle = t.fg;
    ctx.globalAlpha = 0.8;
    ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
    const quoteLines = wrapText(ctx, `"${manager.copy.posterQuote}"`, W - pad * 2).slice(0, 2);
    quoteLines.forEach((ln, i) => ctx.fillText(ln, pad, startY + 56 + i * 42));
    ctx.globalAlpha = 1;

    const cols = aspect === 'wide' ? 4 : 2;
    const gap = 22;
    const bw = (W - pad * 2 - gap * (cols - 1)) / cols;
    const bh = aspect === 'story' ? 276 : 175;
    const gY = startY + (aspect === 'story' ? 168 : 150);
    const ogTiles = [
      ['RECORD', rec, `All-Play ${apRec}${apPct}`],
      ['POINTS FOR', manager.pfOfficial.toFixed(1), `#${manager.pfRank} of ${league.numTeams} · ${ppg} PPG`],
      ['LUCK INDEX', luckStr, `Expected ${manager.expectedWins.toFixed(1)}W`],
      [
        league.capabilities.isBestBall ? 'POINTS AGAINST' : 'COACHING IQ',
        league.capabilities.isBestBall ? manager.paOfficial.toFixed(1) : `${manager.coachingEff.toFixed(1)}%`,
        league.capabilities.isBestBall ? `#${manager.paRank} toughest` : `#${manager.coachingRank} coach in league`,
      ],
    ];
    ogTiles.forEach(([k, v, sub], i) => {
      const x = pad + (i % cols) * (bw + gap);
      const y = gY + Math.floor(i / cols) * (bh + gap);
      drawRoundedRect(ctx, x + 6, y + 6, bw, bh, 24);
      ctx.fillStyle = hardShadow;
      ctx.fill();
      drawRoundedRect(ctx, x, y, bw, bh, 24);
      ctx.fillStyle = t.card || '#18243E';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = t.border || '#283C63';
      ctx.stroke();

      ctx.fillStyle = t.fg;
      ctx.globalAlpha = 0.65;
      ctx.font = '700 19px "JetBrains Mono", monospace';
      ctx.fillText(k, x + 26, y + 46);
      ctx.globalAlpha = 1;

      ctx.fillStyle = i === 2 ? t.accent || '#00CEB8' : t.fg;
      ctx.font = `900 ${aspect === 'wide' ? 54 : aspect === 'story' ? 78 : 62}px "Archivo", "Outfit", sans-serif`;
      ctx.fillText(v, x + 26, y + bh - (aspect === 'story' ? 62 : 34));

      if (aspect === 'story') {
        ctx.fillStyle = t.fg;
        ctx.globalAlpha = 0.7;
        ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(fitText(ctx, sub, bw - 52), x + 26, y + bh - 24);
        ctx.globalAlpha = 1;
      }
    });

    if (aspect === 'story') {
      const mvpY = gY + bh * 2 + gap + 36;
      drawUnifiedMvpQuoteCard(
        ctx,
        pad,
        mvpY,
        W - pad * 2,
        244,
        manager,
        mvpImg,
        cardSurface,
        cardBorder,
        t.fg,
        primaryAccent,
        primaryAccent,
        hardShadow,
        false
      );
    }
  }

  // Bottom Weekly Strip (Oversized W/L capsules + phase underlines on Story 9:16; crisp W/L strip on Square/Wide)
  if (aspect === 'story') {
    drawStoryWeeklyStrip(ctx, 80, 1480, W - 160, manager, league, t, style, secondaryAccent);
  } else {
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
  }

  // Footer Divider + Signature
  ctx.fillStyle = style === 'poster' ? 'rgba(11,18,33,0.22)' : t.border || '#26395E';
  ctx.fillRect(80, H - 150, W - 160, 2);

  ctx.fillStyle = t.fg;
  ctx.font = '900 28px "Archivo", "Outfit", sans-serif';
  ctx.fillText(fitText(ctx, manager.copy.archetype.toUpperCase(), W - 520), 80, H - 94);
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.globalAlpha = 0.72;
  ctx.textAlign = 'right';
  ctx.fillText(`SLEEPER WRAPPED ${league.season}`, W - 80, H - 96);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode studio PNG'));
    }, 'image/png');
  });
}
