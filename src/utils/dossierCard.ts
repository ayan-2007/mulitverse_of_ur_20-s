import { CAREER_PATHS, formatPKR } from '../data/paths';
import type {
  CareerPathId,
  EndingArchetype,
  LiveStats,
} from '../types/multiverse';

export interface DossierCardParams {
  pathId: CareerPathId;
  stats: LiveStats;
  ending: EndingArchetype;
  chaosCounts: {
    chaiSips: number;
    fanOverclocks: number;
    loadSheddings: number;
  };
  canvasSnapshotDataUrl?: string | null;
}

const CARD_WIDTH = 1200;
const CARD_HEIGHT = 1500;

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) {
    return `rgba(56, 189, 248, ${alpha})`;
  }
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else if (lines.length < maxLines - 1) {
      if (current) lines.push(current);
      current = word;
    } else {
      // Last allowed line: clip cleanly with ellipsis
      let clipped = current || word;
      while (
        clipped.length > 3 &&
        ctx.measureText(`${clipped}...`).width > maxWidth
      ) {
        clipped = clipped.slice(0, -1).trimEnd();
      }
      lines.push(`${clipped}...`);
      return lines;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  return lines;
}

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';

  // Top-left
  ctx.beginPath();
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  ctx.stroke();

  // Top-right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  ctx.stroke();

  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  ctx.stroke();

  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawFallbackPortalEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  secondary: string,
  shortName: string,
  urduTag: string
): void {
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  // Deep space interior
  const bgGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  bgGrad.addColorStop(0, '#070c1c');
  bgGrad.addColorStop(0.5, '#0b1228');
  bgGrad.addColorStop(1, '#060a18');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(x, y, w, h);

  // Subtle radial glow
  const glow = ctx.createRadialGradient(cx, cy, 18, cx, cy, 240);
  glow.addColorStop(0, hexToRgba(accent, 0.45));
  glow.addColorStop(0.45, hexToRgba(secondary, 0.16));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);

  // Perspective cyber grid floor
  ctx.save();
  ctx.strokeStyle = hexToRgba(accent, 0.14);
  ctx.lineWidth = 1;
  const horizonY = y + h * 0.62;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 38, horizonY);
    ctx.lineTo(cx + i * 130, y + h);
    ctx.stroke();
  }
  for (let row = 0; row <= 5; row++) {
    const ry = horizonY + Math.pow(row / 5, 1.55) * (y + h - horizonY);
    ctx.beginPath();
    ctx.moveTo(x, ry);
    ctx.lineTo(x + w, ry);
    ctx.stroke();
  }
  ctx.restore();

  // Concentric quantum portal rings
  const rings = [
    { r: 158, dash: [14, 10], alpha: 0.25, width: 1.5, color: secondary },
    { r: 128, dash: [], alpha: 0.55, width: 2.5, color: accent },
    { r: 96, dash: [6, 8], alpha: 0.4, width: 1.5, color: '#e2e8f0' },
    { r: 66, dash: [], alpha: 0.75, width: 2, color: secondary },
  ];

  rings.forEach((ring) => {
    ctx.save();
    ctx.strokeStyle = hexToRgba(ring.color, ring.alpha);
    ctx.lineWidth = ring.width;
    ctx.setLineDash(ring.dash);
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // Orbiting telemetry dots
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 - Math.PI / 6;
    const ox = cx + Math.cos(angle) * 128;
    const oy = cy + Math.sin(angle) * 128;
    ctx.fillStyle = i % 2 === 0 ? accent : '#f8fafc';
    ctx.beginPath();
    ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center core badge
  const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56);
  coreGrad.addColorStop(0, hexToRgba('#ffffff', 0.95));
  coreGrad.addColorStop(0.28, hexToRgba(accent, 0.85));
  coreGrad.addColorStop(1, hexToRgba(accent, 0));
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 22px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(shortName.toUpperCase(), cx, cy + 94);

  ctx.fillStyle = hexToRgba('#e2e8f0', 0.75);
  ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(urduTag, cx, cy + 124);
  ctx.textAlign = 'left';
}

function renderDossierCanvas(
  params: DossierCardParams,
  snapshotImg: HTMLImageElement | null
): HTMLCanvasElement {
  const { pathId, stats, ending, chaosCounts } = params;
  const path = CAREER_PATHS[pathId];
  const accent = path.accentColor;
  const badgeColor = ending.badgeColor || path.secondaryColor;

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return canvas;
  }

  // ------------------------------------------------------------------
  // 1. DEEP MIDNIGHT BACKDROP + DUAL NEON HALOS + SUBTLE CYBER GRID
  // ------------------------------------------------------------------
  const bg = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  bg.addColorStop(0, '#040712');
  bg.addColorStop(0.45, '#080e20');
  bg.addColorStop(1, '#04060f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Top-left path accent halo
  const topHalo = ctx.createRadialGradient(240, 180, 20, 240, 180, 620);
  topHalo.addColorStop(0, hexToRgba(accent, 0.28));
  topHalo.addColorStop(0.5, hexToRgba(accent, 0.08));
  topHalo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topHalo;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Bottom-right ending badge halo
  const botHalo = ctx.createRadialGradient(980, 1260, 20, 980, 1260, 620);
  botHalo.addColorStop(0, hexToRgba(badgeColor, 0.26));
  botHalo.addColorStop(0.55, hexToRgba(badgeColor, 0.07));
  botHalo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = botHalo;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Cyber grid lines
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
  ctx.lineWidth = 1;
  const gridStep = 48;
  for (let gx = gridStep; gx < CARD_WIDTH; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, CARD_HEIGHT);
    ctx.stroke();
  }
  for (let gy = gridStep; gy < CARD_HEIGHT; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(CARD_WIDTH, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Outer sleek dark glass card border
  ctx.save();
  drawRoundedRectPath(ctx, 28, 28, CARD_WIDTH - 56, CARD_HEIGHT - 56, 30);
  const borderGrad = ctx.createLinearGradient(28, 28, CARD_WIDTH - 28, CARD_HEIGHT - 28);
  borderGrad.addColorStop(0, hexToRgba(accent, 0.55));
  borderGrad.addColorStop(0.45, 'rgba(148, 163, 184, 0.18)');
  borderGrad.addColorStop(1, hexToRgba(badgeColor, 0.55));
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  drawCornerBrackets(ctx, 44, 44, CARD_WIDTH - 88, CARD_HEIGHT - 88, 22, hexToRgba(accent, 0.6));

  // ------------------------------------------------------------------
  // 2. TOP HEADER + RARITY BADGE
  // ------------------------------------------------------------------
  const headerY = 92;

  // Live glowing status dot
  ctx.save();
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(82, headerY - 6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('MULTIVERSE OF YOUR 20s · PAKISTAN EDITION · 2036 DOSSIER', 102, headerY);

  // Rarity pill badge on top right
  const rarityLabel = `✦ ${ending.rarity}`;
  ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
  const rarityTextW = ctx.measureText(rarityLabel).width;
  const pillW = rarityTextW + 40;
  const pillH = 38;
  const pillX = CARD_WIDTH - 68 - pillW;
  const pillY = headerY - 26;

  ctx.save();
  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 19);
  ctx.fillStyle = hexToRgba(badgeColor, 0.18);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(badgeColor, 0.85);
  ctx.lineWidth = 1.6;
  ctx.shadowColor = badgeColor;
  ctx.shadowBlur = 14;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.fillText(rarityLabel, pillX + pillW / 2, pillY + 25);
  ctx.textAlign = 'left';

  // ------------------------------------------------------------------
  // 3. FRAMED LIVE 3D ROOM SNAPSHOT PREVIEW (OR STYLIZED EMBLEM)
  // ------------------------------------------------------------------
  const frameX = 68;
  const frameY = 124;
  const frameW = CARD_WIDTH - 136;
  const frameH = 392;

  ctx.save();
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 22);
  ctx.clip();

  if (snapshotImg && snapshotImg.naturalWidth > 0 && snapshotImg.naturalHeight > 0) {
    // Aspect-cover fit so 3D room never stretches
    const imgRatio = snapshotImg.naturalWidth / snapshotImg.naturalHeight;
    const boxRatio = frameW / frameH;
    let drawW = frameW;
    let drawH = frameH;
    let drawX = frameX;
    let drawY = frameY;

    if (imgRatio > boxRatio) {
      drawH = frameH;
      drawW = frameH * imgRatio;
      drawX = frameX - (drawW - frameW) * 0.5;
    } else {
      drawW = frameW;
      drawH = frameW / imgRatio;
      drawY = frameY - (drawH - frameH) * 0.5;
    }

    ctx.drawImage(snapshotImg, drawX, drawY, drawW, drawH);

    // Cinematic dark bottom vignette
    const vig = ctx.createLinearGradient(frameX, frameY + frameH * 0.45, frameX, frameY + frameH);
    vig.addColorStop(0, 'rgba(4, 7, 18, 0)');
    vig.addColorStop(1, 'rgba(4, 7, 18, 0.78)');
    ctx.fillStyle = vig;
    ctx.fillRect(frameX, frameY, frameW, frameH);
  } else {
    drawFallbackPortalEmblem(
      ctx,
      frameX,
      frameY,
      frameW,
      frameH,
      accent,
      path.secondaryColor,
      path.shortName,
      path.urduTag
    );
  }

  // Subtle scanlines inside viewport
  ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
  for (let sy = frameY; sy < frameY + frameH; sy += 6) {
    ctx.fillRect(frameX, sy, frameW, 1);
  }

  // Top-left live capture pill
  drawRoundedRectPath(ctx, frameX + 20, frameY + 18, 308, 32, 16);
  ctx.fillStyle = 'rgba(5, 8, 18, 0.74)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(frameX + 38, frameY + 34, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('AGE 28 · 2036 TIMELINE ROOM CAPTURE', frameX + 52, frameY + 39);

  // Bottom-left path pill inside snapshot
  drawRoundedRectPath(ctx, frameX + 20, frameY + frameH - 50, 270, 32, 16);
  ctx.fillStyle = 'rgba(5, 8, 18, 0.78)';
  ctx.fill();
  ctx.strokeStyle = hexToRgba(accent, 0.55);
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`PATH // ${path.shortName.toUpperCase()}`, frameX + 36, frameY + frameH - 29);

  ctx.restore();

  // Neon outer frame border around snapshot
  ctx.save();
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 22);
  ctx.strokeStyle = hexToRgba(accent, 0.65);
  ctx.lineWidth = 2;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 18;
  ctx.stroke();
  ctx.restore();

  // ------------------------------------------------------------------
  // 4. ARCHETYPE TITLE, URDU SUBTITLE & PATH BADGE
  // ------------------------------------------------------------------
  const titleBlockY = 548;

  // Path badge chip
  const pathChipText = `${path.name.toUpperCase()}  •  ${path.urduTag}`;
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  const chipW = Math.min(frameW, ctx.measureText(pathChipText).width + 36);
  drawRoundedRectPath(ctx, frameX, titleBlockY, chipW, 34, 17);
  ctx.fillStyle = hexToRgba(accent, 0.14);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(accent, 0.45);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(pathChipText, frameX + 18, titleBlockY + 22);

  // Big Bold Ending Archetype Title (auto-scales smoothly for long titles)
  ctx.save();
  ctx.font = '700 50px "Space Grotesk", system-ui, sans-serif';
  let titleLines = wrapTextLines(ctx, ending.title, frameW, 2);
  let titleLineH = 54;
  if (titleLines.length > 1) {
    ctx.font = '700 42px "Space Grotesk", system-ui, sans-serif';
    titleLines = wrapTextLines(ctx, ending.title, frameW, 2);
    titleLineH = 46;
  }
  let cursorY = titleBlockY + 80;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = hexToRgba(badgeColor, 0.45);
  ctx.shadowBlur = 22;
  titleLines.forEach((line) => {
    ctx.fillText(line, frameX, cursorY);
    cursorY += titleLineH;
  });
  ctx.restore();

  // Urdu subtitle + concise summary
  const subtitleY = cursorY - 6;
  ctx.fillStyle = badgeColor;
  ctx.font = '600 23px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(ending.urduSubtitle, frameX, subtitleY);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 17px "Plus Jakarta Sans", system-ui, sans-serif';
  const summaryLines = wrapTextLines(ctx, ending.summary, frameW, 2);
  let sumY = subtitleY + 30;
  summaryLines.forEach((line) => {
    ctx.fillText(line, frameX, sumY);
    sumY += 24;
  });

  // ------------------------------------------------------------------
  // 5. 6-STAT PRECISION TELEMETRY GRID (2 COLS x 3 ROWS)
  // ------------------------------------------------------------------
  const gridTop = Math.max(802, sumY + 14);
  const colGap = 20;
  const rowGap = 16;
  const cellW = (frameW - colGap) / 2;
  const cellH = 82;

  const incomeRatio = Math.min(1, Math.log10(Math.max(10_000, stats.monthlyIncomePKR) / 10_000) / 2.65);
  const netWorthPositive = stats.netWorthPKR >= 0;
  const netWorthRatio = netWorthPositive
    ? Math.min(1, Math.log10(Math.max(100_000, stats.netWorthPKR) / 100_000) / 3.4)
    : Math.min(1, Math.abs(stats.netWorthPKR) / 10_000_000);

  const statItems: Array<{
    label: string;
    value: string;
    ratio: number;
    color: string;
    sub: string;
  }> = [
    {
      label: 'MONTHLY INCOME',
      value: formatPKR(stats.monthlyIncomePKR),
      ratio: Math.max(0.06, incomeRatio),
      color: '#10b981',
      sub: 'PER MONTH (2036)',
    },
    {
      label: 'NET WORTH',
      value: formatPKR(stats.netWorthPKR),
      ratio: Math.max(0.08, netWorthRatio),
      color: netWorthPositive ? '#22d3ee' : '#f43f5e',
      sub: netWorthPositive ? 'LIQUID & ASSETS' : 'ACTIVE DEBT LOAD',
    },
    {
      label: 'SANITY INDEX',
      value: `${stats.sanity}%`,
      ratio: stats.sanity / 100,
      color: stats.sanity >= 65 ? '#34d399' : stats.sanity >= 42 ? '#f59e0b' : '#f43f5e',
      sub: stats.sanity >= 70 ? 'ZEN COMPOSED' : stats.sanity >= 45 ? 'CAFFEINATED' : 'RUNNING ON FUMES',
    },
    {
      label: 'FAMILY APPROVAL ("LOG KYA KAHENGE")',
      value: `${stats.familyApproval}%`,
      ratio: stats.familyApproval / 100,
      color: '#a855f7',
      sub: stats.familyApproval >= 90 ? 'PHUPPO APPROVED' : 'DRAWING ROOM DEBATED',
    },
    {
      label: 'FREEDOM & AUTONOMY',
      value: `${stats.freedom}%`,
      ratio: stats.freedom / 100,
      color: '#38bdf8',
      sub: `VISA ODDS ${stats.visaProbability}%`,
    },
    {
      label: 'DAILY SLEEP',
      value: `${stats.sleepHours.toFixed(1)} hrs`,
      ratio: Math.min(1, stats.sleepHours / 9),
      color: '#818cf8',
      sub: stats.sleepHours >= 7 ? 'HEALTHY REM' : 'LATE-NIGHT GRIND',
    },
  ];

  statItems.forEach((item, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const sx = frameX + col * (cellW + colGap);
    const sy = gridTop + row * (cellH + rowGap);

    // Card container
    drawRoundedRectPath(ctx, sx, sy, cellW, cellH, 16);
    ctx.fillStyle = 'rgba(13, 19, 36, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Left vertical accent pill
    drawRoundedRectPath(ctx, sx + 12, sy + 14, 4, cellH - 28, 2);
    ctx.fillStyle = item.color;
    ctx.fill();

    // Label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(item.label, sx + 28, sy + 28);

    // Sub-tag right aligned
    ctx.textAlign = 'right';
    ctx.fillStyle = hexToRgba(item.color, 0.9);
    ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(item.sub, sx + cellW - 18, sy + 28);
    ctx.textAlign = 'left';

    // Value
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 26px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(item.value, sx + 28, sy + 57);

    // Mini glowing progress bar
    const barX = sx + 28;
    const barY = sy + 67;
    const barW = cellW - 46;
    const barH = 6;

    drawRoundedRectPath(ctx, barX, barY, barW, barH, 3);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.fill();

    const fillW = Math.max(8, barW * Math.max(0, Math.min(1, item.ratio)));
    ctx.save();
    drawRoundedRectPath(ctx, barX, barY, fillW, barH, 3);
    ctx.fillStyle = item.color;
    ctx.shadowColor = item.color;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.restore();
  });

  // ------------------------------------------------------------------
  // 6. CHAOS BADGES ROW (CHAI SIPS · FAN OVERCLOCKS · WAPDA BLACKOUTS)
  // ------------------------------------------------------------------
  const chaosY = 1106;
  const chaosGap = 18;
  const chaosW = (frameW - chaosGap * 2) / 3;
  const chaosH = 78;

  const chaosItems = [
    {
      icon: '☕',
      title: 'CHAI SIPS',
      count: `${chaosCounts.chaiSips}`,
      desc: 'Doodh Patti Buffs',
      color: '#f59e0b',
    },
    {
      icon: '🌀',
      title: 'FAN OVERCLOCKS',
      count: `${chaosCounts.fanOverclocks}`,
      desc: 'Pak Fan Mach-99',
      color: '#f43f5e',
    },
    {
      icon: '⚡',
      title: 'WAPDA BLACKOUTS',
      count: `${chaosCounts.loadSheddings}`,
      desc: 'Load-Shedding Survived',
      color: '#38bdf8',
    },
  ];

  chaosItems.forEach((c, idx) => {
    const cx = frameX + idx * (chaosW + chaosGap);
    drawRoundedRectPath(ctx, cx, chaosY, chaosW, chaosH, 16);
    ctx.fillStyle = 'rgba(10, 15, 30, 0.88)';
    ctx.fill();
    ctx.strokeStyle = hexToRgba(c.color, 0.35);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(c.icon, cx + 18, chaosY + 46);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(c.title, cx + 58, chaosY + 30);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(c.desc, cx + 58, chaosY + 54);

    ctx.textAlign = 'right';
    ctx.fillStyle = c.color;
    ctx.font = '700 32px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(c.count, cx + chaosW - 20, chaosY + 50);
    ctx.textAlign = 'left';
  });

  // ------------------------------------------------------------------
  // 7. FUTURE-YOU AGE 28 QUOTE BLOCK
  // ------------------------------------------------------------------
  const quoteY = 1208;
  const quoteH = 166;

  drawRoundedRectPath(ctx, frameX, quoteY, frameW, quoteH, 20);
  const qBg = ctx.createLinearGradient(frameX, quoteY, frameX + frameW, quoteY + quoteH);
  qBg.addColorStop(0, hexToRgba(badgeColor, 0.13));
  qBg.addColorStop(0.5, 'rgba(12, 18, 34, 0.92)');
  qBg.addColorStop(1, hexToRgba(accent, 0.1));
  ctx.fillStyle = qBg;
  ctx.fill();
  ctx.strokeStyle = hexToRgba(badgeColor, 0.32);
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Left vertical glowing accent bar
  ctx.save();
  drawRoundedRectPath(ctx, frameX + 20, quoteY + 24, 5, quoteH - 48, 3);
  ctx.fillStyle = badgeColor;
  ctx.shadowColor = badgeColor;
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = hexToRgba(badgeColor, 0.95);
  ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('TRANSMISSION FROM FUTURE YOU · AGE 28 (2036)', frameX + 42, quoteY + 42);

  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'italic 500 22px "Plus Jakarta Sans", Georgia, serif';
  const quoteLines = wrapTextLines(ctx, `“${ending.futureYouQuote}”`, frameW - 84, 3);
  let qLineY = quoteY + 82;
  quoteLines.forEach((line) => {
    ctx.fillText(line, frameX + 42, qLineY);
    qLineY += 32;
  });

  // ------------------------------------------------------------------
  // 8. FOOTER WATERMARK
  // ------------------------------------------------------------------
  const footerDividerY = 1406;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(frameX, footerDividerY);
  ctx.lineTo(frameX + frameW, footerDividerY);
  ctx.stroke();

  const footerTextY = 1444;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('multiverse-of-your-20s · Built in Pakistan', frameX, footerTextY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    `2026 → 2036  ·  ${ending.rarity} ARCHETYPE`,
    frameX + frameW,
    footerTextY
  );
  ctx.textAlign = 'left';

  return canvas;
}

function triggerCanvasDownload(canvas: HTMLCanvasElement): void {
  try {
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = 'multiverse-2036-dossier.png';
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    // Gracefully fail in restricted sandbox contexts
  }
}

export function exportDossierCardPNG(params: DossierCardParams): void {
  if (typeof document === 'undefined') return;

  const finalize = (img: HTMLImageElement | null): void => {
    const canvas = renderDossierCanvas(params, img);
    triggerCanvasDownload(canvas);
  };

  if (params.canvasSnapshotDataUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => finalize(img);
    img.onerror = () => finalize(null);
    img.src = params.canvasSnapshotDataUrl;
  } else {
    finalize(null);
  }
}
