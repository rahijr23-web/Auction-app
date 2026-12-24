export type RoleType = 'host' | 'manager' | 'stage' | 'viewer';

export type PlayerStatus = 'pool' | 'available' | 'live' | 'sold' | 'unsold';

export interface PlayerProfile {
  id: string;
  name: string;
  photo: string;
  batch: string;
  category: string;
  basePrice: number;
  status: PlayerStatus;
  soldPrice?: number;
  soldToTeamId?: string;
  jerseyNumber?: string;
  jerseyName?: string;
  jerseySize?: string;
  age?: number;
  playingStyle?: string;
  mobileNumber?: string;
  registrationCode?: string;
  registeredAt?: number;
  notes?: string;
  lotOrder: number;
}

export interface Team {
  id: string;
  name: string;
  shortCode: string;
  color: string;
  logo?: string;
  purseTotal: number;
  purseRemaining: number;
  maxSquadSize: number;
  managerPin?: string;
  players?: string[];
}

export interface BidEntry {
  id: string;
  playerId: string;
  teamId: string;
  teamName: string;
  teamColor: string;
  amount: number;
  placedByRole: 'host' | 'manager';
  timestamp: number;
}

export type AuctionBlockStatus =
  | 'idle'
  | 'bidding'
  | 'paused'
  | 'sold_stamp'
  | 'unsold_stamp';

export interface AuctionBlockState {
  status: AuctionBlockStatus;
  currentPlayerId: string | null;
  currentBid: number;
  highestBidderTeamId: string | null;
  timerSeconds: number;
  timerDuration: number;
  lastStampTeamId: string | null;
  lastStampAmount: number;
  bids: BidEntry[];
}

export interface AuctionSettings {
  tournamentName: string;
  currencySymbol: string;
  defaultTimerSeconds: number;
  bidResetSeconds: number;
  bidIncrements: number[];
  allowManagerSelfBid: boolean;
  reserveMinBasePerSlot: boolean;
  autoHammerOnExpiry: boolean;
  registrationOpen?: boolean;
  maxRegistrations?: number;
  leagueLogo?: string;
  cardHeaderTitle?: string;
  cardStampText?: string;
}

export interface RolePinsConfig {
  hostPin: string;
  stagePin: string;
  viewerPin: string;
}

export interface ConnectedPresence {
  host: number;
  manager: number;
  stage: number;
  viewer: number;
  teamManagersOnline: string[];
}

export interface ActivityLogEntry {
  id: string;
  timestamp: number;
  type: 'bid' | 'sold' | 'unsold' | 'import' | 'auth' | 'system';
  message: string;
}

export interface AuctionSnapshot {
  settings: AuctionSettings;
  teams: Team[];
  players: PlayerProfile[];
  auction: AuctionBlockState;
  presence: ConnectedPresence;
  activityLog: ActivityLogEntry[];
  pins?: RolePinsConfig;
}

export interface AuthSession {
  token: string;
  role: RoleType;
  teamId?: string;
  teamName?: string;
  authenticatedAt: number;
}

export interface PublicBootstrapInfo {
  tournamentName: string;
  teams: Array<{
    id: string;
    name: string;
    shortCode: string;
    color: string;
    logo?: string;
  }>;
  usingDefaultPins: boolean;
  starterTeamId?: string;
  registrationOpen?: boolean;
  registeredCount?: number;
  maxRegistrations?: number;
  leagueLogo?: string;
  cardHeaderTitle?: string;
  cardStampText?: string;
}

export function formatCurrency(amount: number, symbol = '৳'): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `${symbol}${safe.toLocaleString('en-US')}`;
}

export function getTeamSquadCount(teamId: string, players: PlayerProfile[]): number {
  return players.filter((p) => p.status === 'sold' && p.soldToTeamId === teamId).length;
}

export function computeMinBaseReserve(players: PlayerProfile[]): number {
  const availableOrUnsold = players.filter(
    (p) => p.status === 'available' || p.status === 'unsold' || p.status === 'live',
  );
  if (availableOrUnsold.length === 0) return 500;
  return Math.min(...availableOrUnsold.map((p) => p.basePrice));
}

export function computeMaxBidForTeam(
  team: Team,
  players: PlayerProfile[],
  reserveMinBasePerSlot: boolean,
): number {
  const currentCount = getTeamSquadCount(team.id, players);
  const slotsLeft = team.maxSquadSize - currentCount;
  if (slotsLeft <= 0) return 0;
  if (!reserveMinBasePerSlot || slotsLeft === 1) {
    return team.purseRemaining;
  }
  const minBase = computeMinBaseReserve(players);
  const reserved = (slotsLeft - 1) * minBase;
  return Math.max(0, team.purseRemaining - reserved);
}
