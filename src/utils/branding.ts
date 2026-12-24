import type { AuctionSettings, PublicBootstrapInfo } from '../types/auction';

export const LEAGUE_BRANDING_STORAGE_KEY = 'league_branding_settings_v1';

export interface LeagueBranding {
  leagueName: string;
  leagueLogo: string;
  cardHeaderTitle: string;
  cardStampText: string;
}

export const DEFAULT_LEAGUE_BRANDING: LeagueBranding = {
  leagueName: 'ZBSM ELITE CUP 2026',
  leagueLogo: '',
  cardHeaderTitle: 'PLAYER PROFILE',
  cardStampText: 'PLAYER CONFIRMED',
};

export function loadStoredLeagueBranding(): LeagueBranding {
  try {
    const raw = window.localStorage.getItem(LEAGUE_BRANDING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LEAGUE_BRANDING };
    const parsed = JSON.parse(raw) as Partial<LeagueBranding>;
    return {
      leagueName: String(parsed.leagueName || DEFAULT_LEAGUE_BRANDING.leagueName).trim(),
      leagueLogo: typeof parsed.leagueLogo === 'string' ? parsed.leagueLogo : '',
      cardHeaderTitle: String(
        parsed.cardHeaderTitle || DEFAULT_LEAGUE_BRANDING.cardHeaderTitle,
      ).trim(),
      cardStampText: String(
        parsed.cardStampText || DEFAULT_LEAGUE_BRANDING.cardStampText,
      ).trim(),
    };
  } catch {
    return { ...DEFAULT_LEAGUE_BRANDING };
  }
}

export function saveStoredLeagueBranding(branding: LeagueBranding): void {
  try {
    window.localStorage.setItem(LEAGUE_BRANDING_STORAGE_KEY, JSON.stringify(branding));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resolveLeagueBranding(
  settings?: Partial<AuctionSettings> | null,
  bootstrap?: Partial<PublicBootstrapInfo> | null,
): LeagueBranding {
  const stored = loadStoredLeagueBranding();
  const leagueName = (
    settings?.tournamentName ||
    bootstrap?.tournamentName ||
    stored.leagueName ||
    DEFAULT_LEAGUE_BRANDING.leagueName
  ).trim();
  const leagueLogo =
    settings?.leagueLogo !== undefined
      ? settings.leagueLogo
      : bootstrap?.leagueLogo !== undefined
        ? bootstrap.leagueLogo
        : stored.leagueLogo;
  const cardHeaderTitle = (
    settings?.cardHeaderTitle ||
    bootstrap?.cardHeaderTitle ||
    stored.cardHeaderTitle ||
    DEFAULT_LEAGUE_BRANDING.cardHeaderTitle
  ).trim();
  const cardStampText = (
    settings?.cardStampText ||
    bootstrap?.cardStampText ||
    stored.cardStampText ||
    DEFAULT_LEAGUE_BRANDING.cardStampText
  ).trim();
  return { leagueName, leagueLogo, cardHeaderTitle, cardStampText };
}

export function formatCardRole(category?: string): string {
  const raw = (category || 'ALLROUNDER').trim().toUpperCase();
  if (raw.includes('ALL') && raw.includes('ROUND')) return 'ALLROUNDER';
  if (raw.includes('WICKET') || raw === 'WK') return 'WICKETKEEPER';
  if (raw.includes('BAT')) return 'BATSMAN';
  if (raw.includes('BOWL') || raw.includes('PACE') || raw.includes('SPIN')) return 'BOWLER';
  return raw || 'ALLROUNDER';
}

export function formatCardPlayerId(
  player: { registrationCode?: string; lotOrder?: number; id?: string },
  fallbackIndex?: number,
): string {
  const code = (player.registrationCode || '').trim();
  if (code) {
    return code.startsWith('#') ? code.toUpperCase() : `#${code.toUpperCase()}`;
  }
  const num = player.lotOrder ?? (fallbackIndex !== undefined ? fallbackIndex + 1 : 0);
  if (num > 0) {
    return `#ZBSM${String(num).padStart(2, '0')}`;
  }
  return '#ZBSM01';
}
