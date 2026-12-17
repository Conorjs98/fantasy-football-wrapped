import type { LeagueDataset, ManagerData } from '../types';

export interface ShareCardSpec {
  kind: 'poster' | 'stat' | 'award';
  filename: string;
  accent: string;
  kicker: string;
  title: string;
  subtitle?: string;
  heroValue?: string;
  heroLabel?: string;
  quote?: string;
  avatar?: string | null;
  fallbackAvatar?: string | null;
  leagueName: string;
  seasonLabel: string;
  rows?: { label: string; value: string; sub?: string }[];
  manager?: ManagerData;
  dataset?: LeagueDataset;
}

function loadImage(src: string | null | undefined, fallback?: string | null): Promise<HTMLImageElement | null> {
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

function drawBackdrop(ctx: CanvasRenderingContext2D, W: number, H: number, accent: string) {
  ctx.fillStyle = '#0B1221';
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural stadium grid (zero blurry radial orbs)
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 206, 184, 0.06)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp outer editorial print frame + bottom accent strip
  drawRoundedRect(ctx, 40, 40, W - 80, H - 80, 40);
  ctx.strokeStyle = '#26395E';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = accent || '#00CEB8';
  ctx.fillRect(40, H - 52, W - 80, 12);
}

function drawFooter(ctx: CanvasRenderingContext2D, W: number, H: number, leagueName: string, seasonLabel: string) {
  ctx.fillStyle = '#26395E';
  ctx.fillRect(90, H - 186, W - 180, 3);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 30px "Archivo", "Outfit", system-ui, sans-serif';
  const nameText = leagueName.length > 26 ? leagueName.slice(0, 25) + '…' : leagueName;
  ctx.fillText(nameText.toUpperCase(), 94, H - 122);

  ctx.fillStyle = '#00CEB8';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(seasonLabel.toUpperCase(), W - 94, H - 124);
  ctx.textAlign = 'left';
}

async function ensureFonts() {
  try {
    await Promise.all([
      document.fonts.load('900 56px Archivo'),
      document.fonts.load('800 54px Outfit'),
      document.fonts.load('700 22px "JetBrains Mono"'),
      document.fonts.load('italic 700 34px "Plus Jakarta Sans"'),
    ]);
  } catch {
    // ignore font load errors
  }
}

export async function renderWrappedPosterBlob(
  manager: ManagerData,
  dataset: LeagueDataset
): Promise<Blob> {
  await ensureFonts();
  const { league } = dataset;
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const mint = '#00CEB8';
  const accent = manager.copy.accent || mint;

  drawBackdrop(ctx, W, H, accent);

  // Top Header Pill
  drawRoundedRect(ctx, 90, 100, 440, 56, 28);
  ctx.fillStyle = mint;
  ctx.fill();
  ctx.fillStyle = '#0B1120';
  ctx.font = '800 24px "Outfit", system-ui, sans-serif';
  ctx.fillText(`FANTASY WRAPPED • ${league.season}`, 124, 137);

  ctx.fillStyle = 'rgba(203,213,225,0.72)';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  const seedBadge = manager.inPlayoffs
    ? manager.hasBye
      ? 'FIRST-ROUND BYE'
      : 'PLAYOFFS'
    : 'OUT';
  ctx.fillText(`${seedBadge} • #${manager.seed}`, W - 96, 137);
  ctx.textAlign = 'left';

  const [teamImg, mvpImg] = await Promise.all([
    loadImage(manager.avatar, manager.fallbackAvatar),
    loadImage(manager.mvp.photo),
  ]);

  const avX = 94;
  const avY = 216;
  const avSize = 156;
  ctx.save();
  ctx.beginPath();
  ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2 + 5, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2, 0, Math.PI * 2);
  ctx.clip();
  if (teamImg) {
    ctx.drawImage(teamImg, avX, avY, avSize, avSize);
  } else {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(avX, avY, avSize, avSize);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 56px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(manager.teamName.slice(0, 2).toUpperCase(), avX + avSize / 2, avY + avSize / 2 + 20);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px "Outfit", system-ui, sans-serif';
  const teamLines = wrapText(ctx, manager.teamName, 680).slice(0, 2);
  teamLines.forEach((line, idx) => {
    ctx.fillText(line, avX + avSize + 36, avY + 64 + idx * 58);
  });

  ctx.fillStyle = 'rgba(148,163,184,0.92)';
  ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
  const handle =
    manager.coOwners.length > 0
      ? `@${manager.displayName} + ${manager.coOwners.join(', ')}`
      : `@${manager.displayName}`;
  ctx.fillText(handle, avX + avSize + 36, avY + 64 + teamLines.length * 58 + 10);

  // Weekly W/L bar
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  const step = 900 / Math.max(1, manager.weeks.length);
  manager.weeks.forEach((w, i) => {
    const x = 90 + step * i;
    drawRoundedRect(ctx, x, 385, Math.max(16, step - 6), 37, 8);
    ctx.fillStyle = w.tied ? '#CBD5E1' : w.won ? '#49e9cf' : '#ff859f';
    ctx.fill();
    ctx.fillStyle = '#0b1829';
    ctx.fillText(w.tied ? 'T' : w.won ? 'W' : 'L', x + (step - 6) / 2, 411);
  });
  ctx.textAlign = 'left';

  // Archetype Hero Card
  const heroY = 442;
  drawRoundedRect(ctx, 90, heroY, W - 180, 342, 34);
  ctx.fillStyle = '#182238';
  ctx.fill();
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`${league.season} SEASON ARCHETYPE`, 134, heroY + 66);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 68px "Outfit", system-ui, sans-serif';
  const archLines = wrapText(ctx, manager.copy.archetype, W - 268).slice(0, 2);
  archLines.forEach((line, i) => {
    ctx.fillText(line, 134, heroY + 150 + i * 74);
  });

  // Trait pills
  let pillX = 134;
  const pillY = heroY + 268;
  ctx.font = '700 21px "Plus Jakarta Sans", system-ui, sans-serif';
  manager.copy.traits.slice(0, 3).forEach((trait) => {
    const tw = ctx.measureText(trait).width + 36;
    if (pillX + tw > W - 118) return;
    drawRoundedRect(ctx, pillX, pillY, tw, 44, 22);
    ctx.fillStyle = 'rgba(148,179,253,0.14)';
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(trait, pillX + 18, pillY + 29);
    pillX += tw + 14;
  });

  // 2x2 Key Stat Grid
  const gridY = 824;
  const cardW = (W - 180 - 24) / 2;
  const cardH = 196;
  const rec = manager.ties ? `${manager.wins}–${manager.losses}–${manager.ties}` : `${manager.wins}–${manager.losses}`;
  const apRec = manager.allPlayTies
    ? `${manager.allPlayWins}–${manager.allPlayLosses}–${manager.allPlayTies}`
    : `${manager.allPlayWins}–${manager.allPlayLosses}`;

  const stats = [
    {
      label: `RECORD (${league.weeksCovered.toUpperCase()})`,
      value: rec,
      sub: `All-play ${apRec}`,
    },
    {
      label: 'POINTS FOR',
      value: manager.pfOfficial.toFixed(2),
      sub: `#${manager.pfRank} of ${league.numTeams}`,
    },
    {
      label: 'SCHEDULE LUCK',
      value: `${manager.luckDelta >= 0 ? '+' : ''}${manager.luckDelta.toFixed(2)}W`,
      sub:
        manager.luckDelta <= -0.8
          ? 'Tough schedule'
          : manager.luckDelta >= 0.8
            ? 'Lucky schedule'
            : 'Earned wins',
    },
    league.capabilities.isBestBall
      ? {
          label: 'POINTS AGAINST',
          value: manager.paOfficial.toFixed(1),
          sub: `#${manager.paRank} toughest`,
        }
      : {
          label: 'COACHING IQ',
          value: `${manager.coachingEff.toFixed(1)}%`,
          sub: `#${manager.coachingRank} • ${manager.benchLeft.toFixed(0)} bench pts`,
        },
  ];

  stats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 90 + col * (cardW + 24);
    const y = gridY + row * (cardH + 24);
    drawRoundedRect(ctx, x, y, cardW, cardH, 30);
    ctx.fillStyle = '#182238';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,179,253,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = 'rgba(148,163,184,0.85)';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(st.label, x + 32, y + 52);

    ctx.fillStyle = idx === 2 ? accent : '#FFFFFF';
    ctx.font = '800 60px "Outfit", system-ui, sans-serif';
    ctx.fillText(st.value, x + 32, y + 126);

    ctx.fillStyle = 'rgba(203,213,225,0.8)';
    ctx.font = '600 23px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(st.sub, x + 32, y + 168);
  });

  // MVP Strip
  const mvpY = 1272;
  drawRoundedRect(ctx, 90, mvpY, W - 180, 212, 32);
  ctx.fillStyle = '#182238';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 206, 184, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const mpX = 124;
  const mpY = mvpY + 33;
  const mpS = 146;
  ctx.save();
  ctx.beginPath();
  ctx.arc(mpX + mpS / 2, mpY + mpS / 2, mpS / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(mpX, mpY, mpS, mpS);
  if (mvpImg) ctx.drawImage(mvpImg, mpX, mpY, mpS, mpS);
  ctx.restore();

  const posColor = POS_COLOR[manager.mvp.pos] || mint;
  drawRoundedRect(ctx, mpX + mpS + 32, mvpY + 42, 78, 36, 10);
  ctx.fillStyle = `${posColor}33`;
  ctx.fill();
  ctx.fillStyle = posColor;
  ctx.font = '800 20px "JetBrains Mono", monospace';
  ctx.fillText(manager.mvp.pos, mpX + mpS + 48, mvpY + 67);

  ctx.fillStyle = mint;
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.fillText('TEAM MVP', mpX + mpS + 124, mvpY + 67);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px "Outfit", system-ui, sans-serif';
  ctx.fillText(manager.mvp.name, mpX + mpS + 32, mvpY + 126);

  ctx.fillStyle = 'rgba(203,213,225,0.8)';
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${manager.mvp.points} starter pts in ${manager.mvp.games} starts (${manager.mvp.sharePct}%)`,
    mpX + mpS + 32,
    mvpY + 172
  );

  // Pull Quote Box
  const quoteY = 1528;
  ctx.fillStyle = mint;
  ctx.fillRect(94, quoteY + 10, 8, 126);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'italic 700 34px "Plus Jakarta Sans", system-ui, sans-serif';
  const qLines = wrapText(ctx, `"${manager.copy.posterQuote}"`, W - 236).slice(0, 3);
  qLines.forEach((line, i) => {
    ctx.fillText(line, 126, quoteY + 50 + i * 48);
  });

  drawFooter(ctx, W, H, league.name, `FANTASY WRAPPED • ${league.weeksCovered}`);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode poster PNG'));
    }, 'image/png');
  });
}

export async function renderSlideCardBlob(spec: ShareCardSpec): Promise<Blob> {
  if (spec.kind === 'poster' && spec.manager && spec.dataset) {
    return renderWrappedPosterBlob(spec.manager, spec.dataset);
  }

  await ensureFonts();
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const accent = spec.accent || '#00CEB8';
  drawBackdrop(ctx, W, H, accent);

  // Top Pill
  drawRoundedRect(ctx, 90, 100, 440, 56, 28);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = '#0B1120';
  ctx.font = '800 22px "JetBrains Mono", monospace';
  ctx.fillText(spec.kicker.slice(0, 28).toUpperCase(), 120, 136);

  // Avatar (optional)
  const img = await loadImage(spec.avatar, spec.fallbackAvatar);
  let cursorY = 230;
  if (img) {
    const s = 184;
    const x = W / 2 - s / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + s / 2, cursorY + s / 2, s / 2 + 6, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + s / 2, cursorY + s / 2, s / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, x, cursorY, s, s);
    ctx.restore();
    cursorY += s + 54;
  } else {
    cursorY += 40;
  }

  // Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 70px "Archivo", "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const titleLines = wrapText(ctx, spec.title, W - 180).slice(0, 3);
  titleLines.forEach((line) => {
    ctx.fillText(line, W / 2, cursorY);
    cursorY += 78;
  });

  if (spec.subtitle) {
    ctx.fillStyle = '#B5C6E0';
    ctx.font = '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
    const subLines = wrapText(ctx, spec.subtitle, W - 200).slice(0, 2);
    subLines.forEach((line) => {
      ctx.fillText(line, W / 2, cursorY);
      cursorY += 44;
    });
  }

  // Hero stat box (crisp solid surface + hard offset shadow)
  if (spec.heroValue) {
    cursorY += 36;
    drawRoundedRect(ctx, 118, cursorY + 8, W - 220, 250, 30);
    ctx.fillStyle = '#040812';
    ctx.fill();
    drawRoundedRect(ctx, 110, cursorY, W - 220, 250, 30);
    ctx.fillStyle = '#141F35';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = '900 112px "Archivo", "Outfit", system-ui, sans-serif';
    ctx.fillText(spec.heroValue, W / 2, cursorY + 148);

    if (spec.heroLabel) {
      ctx.fillStyle = '#9EB3D6';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText(spec.heroLabel.toUpperCase(), W / 2, cursorY + 206);
    }
    cursorY += 290;
  }

  // Optional rows
  ctx.textAlign = 'left';
  if (spec.rows && spec.rows.length) {
    cursorY += 16;
    const rows = spec.rows.slice(0, 4);
    const boxH = rows.length * 106 + 36;
    drawRoundedRect(ctx, 98, cursorY + 8, W - 180, boxH, 28);
    ctx.fillStyle = '#040812';
    ctx.fill();
    drawRoundedRect(ctx, 90, cursorY, W - 180, boxH, 28);
    ctx.fillStyle = '#141F35';
    ctx.fill();
    ctx.strokeStyle = '#26395E';
    ctx.lineWidth = 3;
    ctx.stroke();

    rows.forEach((r, idx) => {
      const ry = cursorY + 62 + idx * 106;
      if (idx > 0) {
        ctx.fillStyle = '#26395E';
        ctx.fillRect(126, ry - 44, W - 252, 2);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 32px "Archivo", "Outfit", system-ui, sans-serif';
      ctx.fillText(r.label.slice(0, 28), 126, ry);
      if (r.sub) {
        ctx.fillStyle = '#9EB3D6';
        ctx.font = '600 23px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(r.sub.slice(0, 40), 126, ry + 34);
      }
      ctx.fillStyle = accent;
      ctx.font = '800 34px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(r.value, W - 126, ry + 8);
      ctx.textAlign = 'left';
    });
    cursorY += boxH + 36;
  }

  // Quote / caption
  if (spec.quote) {
    const qY = Math.min(cursorY + 24, H - 360);
    ctx.fillStyle = accent;
    ctx.fillRect(94, qY, 8, 136);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
    const qLines = wrapText(ctx, spec.quote, W - 236).slice(0, 4);
    qLines.forEach((line, i) => {
      ctx.fillText(line, 126, qY + 38 + i * 46);
    });
  }

  drawFooter(ctx, W, H, spec.leagueName, spec.seasonLabel);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode card PNG'));
    }, 'image/png');
  });
}
