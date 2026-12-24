import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import type { PlayerProfile } from '../types/auction';
import { formatCurrency } from '../types/auction';
import { resolveImageToDataUrl, slugifyFilename } from './auctionExporter';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatRegistrationDate(timestamp?: number): string {
  const date = timestamp ? new Date(timestamp) : new Date();
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Waits until every <img> inside `container` finishes loading (`img.complete`)
 * and decodes so exported PDF sheets never show blank player photos.
 */
export async function waitForImagesLoaded(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const onDone = () => {
            img.removeEventListener('load', onDone);
            img.removeEventListener('error', onDone);
            resolve();
          };
          img.addEventListener('load', onDone, { once: true });
          img.addEventListener('error', onDone, { once: true });
        });
      }
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          // Image decode can fail for broken external URLs; proceed safely
        }
      }
    }),
  );
  // Give the browser one frame to paint decoded bitmaps before capture
  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

/**
 * Renders any DOM element into a crisp A4 PDF download (multi-page automatically supported).
 */
export async function exportElementToA4Pdf(
  element: HTMLElement,
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait',
): Promise<void> {
  await waitForImagesLoaded(element);

  const pngDataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: '#FFFFFF',
    skipFonts: true,
  });

  const img = new Image();
  img.src = pngDataUrl;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to load rendered sheet image for PDF export.'));
  });

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const usableWidth = pageWidth - margin * 2;
  const imgHeightMm = (img.height * usableWidth) / img.width;

  let remainingHeight = imgHeightMm;
  let positionY = margin;

  pdf.addImage(pngDataUrl, 'PNG', margin, positionY, usableWidth, imgHeightMm, undefined, 'FAST');
  remainingHeight -= pageHeight - margin * 2;

  while (remainingHeight > 1) {
    pdf.addPage('a4', orientation);
    positionY = margin - (imgHeightMm - remainingHeight);
    pdf.addImage(pngDataUrl, 'PNG', margin, positionY, usableWidth, imgHeightMm, undefined, 'FAST');
    remainingHeight -= pageHeight - margin * 2;
  }

  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

/**
 * Exports a complete official A4 Registered Players Roster PDF with embedded photos,
 * age, category, jersey size/name/number, confirmation mobile number, and status.
 */
export async function exportAllRegisteredPlayersPdf(
  players: PlayerProfile[],
  tournamentName: string,
  currencySymbol: string,
): Promise<void> {
  // Resolve all player photos to embedded Base64 Data URLs first
  const photoMap = new Map<string, string>();
  await Promise.all(
    players.map(async (p) => {
      if (!p.photo) return;
      const dataUrl = await resolveImageToDataUrl(p.photo);
      if (dataUrl) photoMap.set(p.id, dataUrl);
    }),
  );

  const exportDate = formatRegistrationDate(Date.now());
  const approvedCount = players.filter((p) => p.status !== 'pool').length;
  const pendingCount = players.filter((p) => p.status === 'pool').length;
  const soldCount = players.filter((p) => p.status === 'sold').length;

  const wrapper = document.createElement('div');
  wrapper.setAttribute('aria-hidden', 'true');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = '1120px';
  wrapper.style.background = '#FFFFFF';
  wrapper.style.color = '#0F172A';
  wrapper.style.fontFamily = 'Inter, system-ui, -apple-system, sans-serif';
  wrapper.style.padding = '32px';
  wrapper.style.boxSizing = 'border-box';

  const rowsHtml = players
    .map((p, idx) => {
      const resolvedPhoto = photoMap.get(p.id);
      const photoHtml = resolvedPhoto
        ? `<img src="${escapeHtml(resolvedPhoto)}" alt="${escapeHtml(p.name)}" style="width:42px;height:42px;border-radius:8px;object-fit:cover;border:1px solid #CBD5E1;display:block;" />`
        : `<div style="width:42px;height:42px;border-radius:8px;background:#0F172A;color:#F59E0B;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;">${escapeHtml(getInitials(p.name))}</div>`;

      const statusLabel =
        p.status === 'sold'
          ? `SOLD (${formatCurrency(p.soldPrice || 0, currencySymbol)})`
          : p.status === 'unsold'
            ? 'UNSOLD'
            : p.status === 'live'
              ? 'LIVE'
              : p.status === 'available'
                ? 'APPROVED'
                : 'PENDING';
      const statusColor =
        p.status === 'sold'
          ? '#047857'
          : p.status === 'unsold'
            ? '#B91C1C'
            : p.status === 'available' || p.status === 'live'
              ? '#1D4ED8'
              : '#B45309';

      const jerseyParts = [
        p.jerseyNumber ? `#${p.jerseyNumber}` : '—',
        p.jerseySize ? p.jerseySize : '—',
      ].join(' / ');

      const bg = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';

      return `
        <tr style="background:${bg};border-bottom:1px solid #E2E8F0;vertical-align:middle;">
          <td style="padding:8px 6px;font-size:11px;color:#475569;font-weight:600;text-align:center;">${idx + 1}</td>
          <td style="padding:8px 6px;">${photoHtml}</td>
          <td style="padding:8px 8px;">
            <div style="font-size:12px;font-weight:700;color:#0F172A;">${escapeHtml(p.name)}</div>
            <div style="font-size:10px;color:#64748B;margin-top:2px;">
              ${escapeHtml(p.batch || 'General')}${p.registrationCode ? ` · ${escapeHtml(p.registrationCode)}` : ''}${p.registeredAt ? ` · ${escapeHtml(formatRegistrationDate(p.registeredAt))}` : ''}
            </div>
          </td>
          <td style="padding:8px 6px;font-size:11px;color:#0F172A;text-align:center;">${p.age ?? '—'}</td>
          <td style="padding:8px 6px;font-size:11px;color:#0F172A;font-weight:600;">${escapeHtml(p.category)}</td>
          <td style="padding:8px 6px;font-size:11px;color:#0F172A;font-family:monospace;">${escapeHtml(jerseyParts)}</td>
          <td style="padding:8px 6px;font-size:11px;color:#0F172A;">${escapeHtml(p.jerseyName || '—')}</td>
          <td style="padding:8px 6px;font-size:11px;color:#0F172A;font-family:monospace;">${escapeHtml(p.mobileNumber || '—')}</td>
          <td style="padding:8px 6px;font-size:10px;font-weight:700;color:${statusColor};text-align:center;">${escapeHtml(statusLabel)}</td>
        </tr>
      `;
    })
    .join('');

  wrapper.innerHTML = `
    <div style="border-bottom:3px solid #D97706;padding-bottom:16px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:flex-end;gap:16px;">
      <div>
        <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;color:#D97706;text-transform:uppercase;">Official Registered Players Sheet</div>
        <div style="font-size:24px;font-weight:800;color:#0F172A;margin-top:4px;">${escapeHtml(tournamentName)}</div>
      </div>
      <div style="text-align:right;font-size:11px;color:#475569;">
        <div><strong>Generated:</strong> ${escapeHtml(exportDate)}</div>
        <div style="margin-top:3px;"><strong>Total:</strong> ${players.length} · <strong>Approved:</strong> ${approvedCount} · <strong>Pending:</strong> ${pendingCount} · <strong>Sold:</strong> ${soldCount}</div>
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;border:1px solid #CBD5E1;">
      <thead>
        <tr style="background:#0F172A;color:#FFFFFF;font-size:11px;text-align:left;">
          <th style="padding:10px 6px;text-align:center;width:36px;">#</th>
          <th style="padding:10px 6px;width:58px;">Photo</th>
          <th style="padding:10px 8px;">Player Name &amp; Ref</th>
          <th style="padding:10px 6px;text-align:center;width:46px;">Age</th>
          <th style="padding:10px 6px;width:120px;">Category</th>
          <th style="padding:10px 6px;width:88px;">Jersey # / Size</th>
          <th style="padding:10px 6px;width:110px;">Jersey Name</th>
          <th style="padding:10px 6px;width:115px;">Mobile</th>
          <th style="padding:10px 6px;text-align:center;width:100px;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div style="margin-top:16px;display:flex;justify-content:space-between;font-size:10px;color:#64748B;">
      <span>Official A4 Registration Roster Export — ${escapeHtml(tournamentName)}</span>
      <span>Verified Host Admin Copy</span>
    </div>
  `;

  document.body.appendChild(wrapper);
  try {
    const filename = `${slugifyFilename(tournamentName)}-all-registered-players-${new Date().toISOString().slice(0, 10)}.pdf`;
    await exportElementToA4Pdf(wrapper, filename, 'landscape');
  } finally {
    wrapper.remove();
  }
}
