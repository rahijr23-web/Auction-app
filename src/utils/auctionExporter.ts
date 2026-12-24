import { toPng } from 'html-to-image';
import {
  formatCurrency,
  type AuctionSnapshot,
  type PlayerProfile,
  type Team,
} from '../types/auction';

export interface FixtureTeamExport {
  id: string;
  name: string;
  shortCode: string;
  color: string;
  logo?: string;
  purseTotal: number;
  purseSpent: number;
  purseRemaining: number;
  maxSquadSize: number;
  squadCount: number;
  openSlots: number;
  roster: Array<{
    id: string;
    name: string;
    photo: string;
    batch: string;
    category: string;
    playingStyle?: string;
    jerseyNumber?: string;
    jerseySize?: string;
    basePrice: number;
    soldPrice: number;
    lotOrder: number;
    notes?: string;
  }>;
}

export interface FixtureExportPayload {
  schemaVersion: 'zbsm-auction-export/v1';
  exportedAt: string;
  tournament: {
    name: string;
    currencySymbol: string;
    totalTeams: number;
    totalPlayers: number;
    soldPlayers: number;
    unsoldPlayers: number;
    availablePlayers: number;
    totalPursePool: number;
    totalPurseSpent: number;
    totalPurseRemaining: number;
  };
  teams: FixtureTeamExport[];
  unsoldPlayers: Array<{
    id: string;
    name: string;
    batch: string;
    category: string;
    basePrice: number;
    status: 'unsold' | 'available' | 'live';
  }>;
}

export function getTeamSquad(teamId: string, players: PlayerProfile[]): PlayerProfile[] {
  return players
    .filter((p) => p.status === 'sold' && p.soldToTeamId === teamId)
    .sort((a, b) => (b.soldPrice || 0) - (a.soldPrice || 0));
}

export function buildFixtureExportPayload(snapshot: AuctionSnapshot): FixtureExportPayload {
  const { settings, teams, players } = snapshot;

  const exportedTeams: FixtureTeamExport[] = teams.map((team) => {
    const squad = getTeamSquad(team.id, players);
    const purseSpent = squad.reduce((sum, p) => sum + (p.soldPrice || 0), 0);
    const purseRemaining = Math.max(0, team.purseTotal - purseSpent);
    return {
      id: team.id,
      name: team.name,
      shortCode: team.shortCode,
      color: team.color,
      ...(team.logo ? { logo: team.logo } : {}),
      purseTotal: team.purseTotal,
      purseSpent,
      purseRemaining,
      maxSquadSize: team.maxSquadSize,
      squadCount: squad.length,
      openSlots: Math.max(0, team.maxSquadSize - squad.length),
      roster: squad.map((p) => ({
        id: p.id,
        name: p.name,
        photo: p.photo,
        batch: p.batch,
        category: p.category,
        ...(p.playingStyle ? { playingStyle: p.playingStyle } : {}),
        ...(p.jerseyNumber ? { jerseyNumber: p.jerseyNumber } : {}),
        ...(p.jerseySize ? { jerseySize: p.jerseySize } : {}),
        basePrice: p.basePrice,
        soldPrice: p.soldPrice || 0,
        lotOrder: p.lotOrder,
        ...(p.notes ? { notes: p.notes } : {}),
      })),
    };
  });

  const soldCount = players.filter((p) => p.status === 'sold').length;
  const unsoldCount = players.filter((p) => p.status === 'unsold').length;
  const availableCount = players.filter((p) => p.status === 'available' || p.status === 'live').length;
  const totalPursePool = teams.reduce((acc, t) => acc + t.purseTotal, 0);
  const totalPurseRemaining = teams.reduce((acc, t) => acc + t.purseRemaining, 0);

  return {
    schemaVersion: 'zbsm-auction-export/v1',
    exportedAt: new Date().toISOString(),
    tournament: {
      name: settings.tournamentName,
      currencySymbol: settings.currencySymbol,
      totalTeams: teams.length,
      totalPlayers: players.filter((p) => p.status !== 'pool').length,
      soldPlayers: soldCount,
      unsoldPlayers: unsoldCount,
      availablePlayers: availableCount,
      totalPursePool,
      totalPurseSpent: Math.max(0, totalPursePool - totalPurseRemaining),
      totalPurseRemaining,
    },
    teams: exportedTeams,
    unsoldPlayers: players
      .filter((p) => p.status === 'unsold' || p.status === 'available' || p.status === 'live')
      .map((p) => ({
        id: p.id,
        name: p.name,
        batch: p.batch,
        category: p.category,
        basePrice: p.basePrice,
        status: p.status === 'unsold' ? 'unsold' : p.status === 'live' ? 'live' : 'available',
      })),
  };
}

function escapeCsvCell(value: string | number | undefined | null): string {
  const raw = value === undefined || value === null ? '' : String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function buildTeamsRostersCsv(snapshot: AuctionSnapshot): string {
  const payload = buildFixtureExportPayload(snapshot);
  const headers = [
    'Team ID',
    'Team Name',
    'Short Code',
    'Team Color',
    'Purse Total',
    'Purse Spent',
    'Purse Remaining',
    'Squad Count',
    'Max Squad Size',
    'Player ID',
    'Player Name',
    'Batch',
    'Category',
    'Playing Style',
    'Jersey Number',
    'Jersey Size',
    'Base Price',
    'Sold Price',
    'Lot Order',
  ];

  const rows: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const team of payload.teams) {
    if (team.roster.length === 0) {
      rows.push(
        [
          team.id,
          team.name,
          team.shortCode,
          team.color,
          team.purseTotal,
          team.purseSpent,
          team.purseRemaining,
          team.squadCount,
          team.maxSquadSize,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
        ]
          .map(escapeCsvCell)
          .join(','),
      );
      continue;
    }

    for (const player of team.roster) {
      rows.push(
        [
          team.id,
          team.name,
          team.shortCode,
          team.color,
          team.purseTotal,
          team.purseSpent,
          team.purseRemaining,
          team.squadCount,
          team.maxSquadSize,
          player.id,
          player.name,
          player.batch,
          player.category,
          player.playingStyle || '',
          player.jerseyNumber || '',
          player.jerseySize || '',
          player.basePrice,
          player.soldPrice,
          player.lotOrder,
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    }
  }

  return `\uFEFF${rows.join('\r\n')}`;
}

export function buildTeamsSummaryCsv(snapshot: AuctionSnapshot): string {
  const payload = buildFixtureExportPayload(snapshot);
  const headers = [
    'Team ID',
    'Team Name',
    'Short Code',
    'Team Color',
    'Squad Count',
    'Max Squad Size',
    'Open Slots',
    'Purse Total',
    'Purse Spent',
    'Purse Remaining',
    'Roster Players',
  ];

  const rows: string[] = [headers.map(escapeCsvCell).join(',')];
  for (const team of payload.teams) {
    rows.push(
      [
        team.id,
        team.name,
        team.shortCode,
        team.color,
        team.squadCount,
        team.maxSquadSize,
        team.openSlots,
        team.purseTotal,
        team.purseSpent,
        team.purseRemaining,
        team.roster.map((p) => `${p.name} (${p.category})`).join('; '),
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  return `\uFEFF${rows.join('\r\n')}`;
}

export function slugifyFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'auction-export'
  );
}

export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerDataUrlDownload(filename: string, dataUrl: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

const dataUrlCache = new Map<string, string>();

/**
 * Converts local or remote image URLs into Base64 Data URLs so html-to-image / canvas
 * exports never render blank frames or fail due to cross-origin tainting.
 */
export async function resolveImageToDataUrl(src?: string): Promise<string> {
  const clean = (src || '').trim();
  if (!clean) return '';
  if (clean.startsWith('data:')) return clean;
  const cached = dataUrlCache.get(clean);
  if (cached) return cached;

  try {
    const res = await fetch(clean, { mode: 'cors' });
    if (res.ok) {
      const blob = await res.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(new Error('FileReader error'));
        reader.readAsDataURL(blob);
      });
      if (dataUrl) {
        dataUrlCache.set(clean, dataUrl);
        return dataUrl;
      }
    }
  } catch {
    // Fallback to anonymous crossOrigin image canvas capture
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load error'));
      el.src = clean;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width || 128;
    canvas.height = img.naturalHeight || img.height || 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0);
      const url = canvas.toDataURL('image/png');
      dataUrlCache.set(clean, url);
      return url;
    }
  } catch {
    // Unreachable external URL; return empty to use crisp initials/shortCode fallback
  }

  return '';
}

/**
 * Waits until every <img> element inside container has finished loading & decoding.
 */
export async function waitForElementImages(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      const currentSrc = img.getAttribute('src') || '';
      if (currentSrc && !currentSrc.startsWith('data:')) {
        const inlined = await resolveImageToDataUrl(currentSrc);
        if (inlined) {
          img.setAttribute('src', inlined);
        }
      }
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, 4000);
          const done = () => {
            window.clearTimeout(timer);
            resolve();
          };
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        });
      }
      if (typeof img.decode === 'function') {
        await img.decode().catch(() => {});
      }
    }),
  );
}

/**
 * High-resolution (pixelRatio: 2) DOM-to-PNG capture using html-to-image after ensuring
 * all images and web fonts have settled.
 */
export async function exportSquadCardDomToPng(
  element: HTMLElement,
  filename: string,
): Promise<void> {
  await waitForElementImages(element);
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }
  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#090C12',
    skipFonts: true,
  });
  triggerDataUrlDownload(filename, dataUrl);
}

async function loadImageElement(src?: string): Promise<HTMLImageElement | null> {
  const resolved = await resolveImageToDataUrl(src);
  if (!resolved) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = resolved;
  });
}

function getPlayerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export async function downloadTeamSquadCardPng(
  team: Team,
  snapshot: AuctionSnapshot,
): Promise<void> {
  const squad = getTeamSquad(team.id, snapshot.players);
  const currency = snapshot.settings.currencySymbol;
  const purseSpent = squad.reduce((sum, p) => sum + (p.soldPrice || 0), 0);
  const purseRemaining = Math.max(0, team.purseTotal - purseSpent);

  const [teamLogoImg, playerImgs] = await Promise.all([
    loadImageElement(team.logo),
    Promise.all(squad.map((p) => loadImageElement(p.photo))),
  ]);

  const width = 1140;
  const headerHeight = 266;
  const rowHeight = 76;
  const listRows = Math.max(1, squad.length);
  const footerHeight = 88;
  const height = headerHeight + listRows * rowHeight + footerHeight + 76;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);

  // Arena dark background
  ctx.fillStyle = '#090C12';
  ctx.fillRect(0, 0, width, height);

  // Top team accent stripe
  ctx.fillStyle = team.color || '#EAB308';
  ctx.fillRect(0, 0, width, 10);

  // Outer card frame
  ctx.fillStyle = '#111622';
  roundRect(ctx, 36, 36, width - 72, height - 72, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Team Logo or Short Code Crest
  if (teamLogoImg) {
    ctx.save();
    roundRect(ctx, 68, 68, 86, 86, 16);
    ctx.clip();
    ctx.fillStyle = '#090C12';
    ctx.fillRect(68, 68, 86, 86);
    drawCoverImage(ctx, teamLogoImg, 68, 68, 86, 86);
    ctx.restore();
    ctx.strokeStyle = team.color || '#EAB308';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 68, 68, 86, 86, 16);
    ctx.stroke();
  } else {
    ctx.fillStyle = team.color || '#EAB308';
    roundRect(ctx, 68, 68, 86, 86, 16);
    ctx.fill();
    ctx.fillStyle = '#090C12';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(team.shortCode, 111, 112);
  }

  // Tournament & Team Name
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#F59E0B';
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${snapshot.settings.tournamentName} · Official Squad Card`, 178, 96);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 38px "Outfit", sans-serif';
  ctx.fillText(truncateCanvasText(ctx, team.name, 760), 178, 140);

  // 3 Team Financial Summary KPIs
  const kpiY = 182;
  const kpiWidth = (width - 136 - 32) / 3;
  const kpis = [
    { label: 'PURSE SPENT', value: formatCurrency(purseSpent, currency), color: '#FBBF24' },
    { label: 'REMAINING PURSE', value: formatCurrency(purseRemaining, currency), color: '#34D399' },
    { label: 'FINAL SQUAD', value: `${squad.length} / ${team.maxSquadSize}`, color: '#FFFFFF' },
  ];

  kpis.forEach((kpi, idx) => {
    const x = 68 + idx * (kpiWidth + 16);
    ctx.fillStyle = '#090C12';
    roundRect(ctx, x, kpiY, kpiWidth, 78, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(kpi.label, x + 18, kpiY + 28);

    ctx.fillStyle = kpi.color;
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(kpi.value, x + 18, kpiY + 60);
  });

  // 5-Column Full Player Details Table Header
  const tableStartY = headerHeight + 30;
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('#', 76, tableStartY);
  ctx.fillText('PLAYER', 118, tableStartY);
  ctx.fillText('JERSEY', 475, tableStartY);
  ctx.fillText('CATEGORY / STYLE', 625, tableStartY);
  ctx.textAlign = 'right';
  ctx.fillText('SOLD PRICE', width - 76, tableStartY);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(68, tableStartY + 14);
  ctx.lineTo(width - 68, tableStartY + 14);
  ctx.stroke();

  if (squad.length === 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No players acquired yet for this franchise.', width / 2, tableStartY + 64);
    ctx.textAlign = 'left';
  } else {
    squad.forEach((player, i) => {
      const y = tableStartY + 24 + i * rowHeight;
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.025)';
        roundRect(ctx, 68, y, width - 136, rowHeight - 8, 10);
        ctx.fill();
      }

      // Serial No
      ctx.fillStyle = '#64748B';
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText(String(i + 1).padStart(2, '0'), 76, y + 39);

      // Circular Avatar Photo or Initials
      const avatarX = 118;
      const avatarY = y + 11;
      const avatarSize = 46;
      const pImg = playerImgs[i];
      if (pImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
        ctx.clip();
        drawCoverImage(ctx, pImg, avatarX, avatarY, avatarSize, avatarSize);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E2E8F0';
        ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          getPlayerInitials(player.name),
          avatarX + avatarSize / 2,
          avatarY + avatarSize / 2,
        );
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }

      // Player Name
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(truncateCanvasText(ctx, player.name, 285), 178, y + 40);

      // Jersey (#Number & Size)
      const jerseyNum = player.jerseyNumber ? `#${player.jerseyNumber}` : '—';
      const jerseySz = player.jerseySize ? ` · ${player.jerseySize}` : '';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText(truncateCanvasText(ctx, `${jerseyNum}${jerseySz}`, 135), 475, y + 40);

      // Category / Playing Style
      const primaryMeta = `${player.batch} · ${player.category}`;
      const secondaryStyle = player.playingStyle || player.notes || '';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        truncateCanvasText(ctx, primaryMeta, 290),
        625,
        secondaryStyle ? y + 29 : y + 40,
      );
      if (secondaryStyle) {
        ctx.fillStyle = '#94A3B8';
        ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(truncateCanvasText(ctx, secondaryStyle, 290), 625, y + 49);
      }

      // Sold Price
      ctx.textAlign = 'right';
      ctx.fillStyle = '#34D399';
      ctx.font = '700 19px "JetBrains Mono", monospace';
      ctx.fillText(formatCurrency(player.soldPrice || 0, currency), width - 78, y + 40);
      ctx.textAlign = 'left';
    });
  }

  // Footer
  const footerY = height - 58;
  ctx.fillStyle = '#64748B';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `Generated ${new Date().toLocaleDateString()} · Ready for Match Fixture Import`,
    68,
    footerY,
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(team.shortCode, width - 68, footerY);

  const dataUrl = canvas.toDataURL('image/png');
  triggerDataUrlDownload(
    `${slugifyFilename(team.shortCode)}-${slugifyFilename(team.name)}-official-squad-card.png`,
    dataUrl,
  );
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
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

function truncateCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}
