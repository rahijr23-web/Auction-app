import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  ActivityLogEntry,
  AuctionBlockState,
  AuctionSettings,
  AuctionSnapshot,
  BidEntry,
  ConnectedPresence,
  PlayerProfile,
  RolePinsConfig,
  RoleType,
  Team,
} from './src/types/auction.ts';
import { computeMaxBidForTeam, getTeamSquadCount } from './src/types/auction.ts';

interface StoredAuctionState {
  authSecret: string;
  usingDefaultPins: boolean;
  pins: RolePinsConfig;
  settings: AuctionSettings;
  teams: Team[];
  players: PlayerProfile[];
  auction: AuctionBlockState;
  activityLog: ActivityLogEntry[];
}

interface AuthenticatedSocket extends WebSocket {
  clientId: string;
  role: RoleType;
  teamId?: string;
  isAlive: boolean;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'auction-state.json');

// Audio transcription requires v1beta with aistudio-build User-Agent header
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function createInitialState(): StoredAuctionState {
  return {
    authSecret: crypto.randomBytes(32).toString('hex'),
    usingDefaultPins: true,
    pins: {
      hostPin: '2026',
      stagePin: '8888',
      viewerPin: '1111',
    },
    settings: {
      tournamentName: 'ZBSM Premier League Auction',
      currencySymbol: '৳',
      defaultTimerSeconds: 15,
      bidResetSeconds: 5,
      bidIncrements: [500, 1000, 2000, 5000],
      allowManagerSelfBid: true,
      reserveMinBasePerSlot: true,
      autoHammerOnExpiry: true,
      registrationOpen: true,
      maxRegistrations: 100,
      leagueLogo: '',
      cardHeaderTitle: 'PLAYER PROFILE',
      cardStampText: 'PLAYER CONFIRMED',
    },
    teams: [
      {
        id: 'team_strikers',
        name: "Batch '18 Strikers",
        shortCode: 'STR',
        color: '#EAB308',
        purseTotal: 50000,
        purseRemaining: 50000,
        maxSquadSize: 10,
        managerPin: '1001',
      },
      {
        id: 'team_royals',
        name: 'Zonal Royals',
        shortCode: 'ROY',
        color: '#3B82F6',
        purseTotal: 50000,
        purseRemaining: 50000,
        maxSquadSize: 10,
        managerPin: '1002',
      },
      {
        id: 'team_tigers',
        name: "Batch '20 Tigers",
        shortCode: 'TGR',
        color: '#10B981',
        purseTotal: 50000,
        purseRemaining: 50000,
        maxSquadSize: 10,
        managerPin: '1003',
      },
      {
        id: 'team_knights',
        name: 'Alumni Knights',
        shortCode: 'KNT',
        color: '#F43F5E',
        purseTotal: 50000,
        purseRemaining: 50000,
        maxSquadSize: 10,
        managerPin: '1004',
      },
    ],
    players: [
      {
        id: 'plr_1',
        name: 'Tanvir Rahman',
        photo: '/src/assets/images/player_portrait_opener_1797490277067.jpg',
        batch: "Batch '18",
        category: 'Opening Batsman',
        basePrice: 3000,
        status: 'available',
        jerseyNumber: '45',
        notes: 'Right-hand aggressive opener, 2025 Best Batter',
        lotOrder: 1,
      },
      {
        id: 'plr_2',
        name: 'Mehedi Hasan Rafi',
        photo: '/src/assets/images/player_portrait_bowler_1797490277593.jpg',
        batch: "Batch '19",
        category: 'Fast Bowler',
        basePrice: 2500,
        status: 'available',
        jerseyNumber: '19',
        notes: 'Death-over specialist, 132 km/h pace',
        lotOrder: 2,
      },
      {
        id: 'plr_3',
        name: 'Hamza Chowdhury',
        photo: '/src/assets/images/player_portrait_allrounder_1797490278099.jpg',
        batch: "Batch '20",
        category: 'All-Rounder',
        basePrice: 3500,
        status: 'available',
        jerseyNumber: '27',
        notes: 'Left-arm orthodox & middle-order finisher',
        lotOrder: 3,
      },
      {
        id: 'plr_4',
        name: 'Nabil Ahmed',
        photo: '/src/assets/images/player_portrait_keeper_1797490278243.jpg',
        batch: "Batch '17",
        category: 'Wicketkeeper',
        basePrice: 2000,
        status: 'available',
        jerseyNumber: '24',
        notes: 'Safe gloves and anchor batsman',
        lotOrder: 4,
      },
      {
        id: 'plr_5',
        name: 'Farhan Sadik',
        photo: '',
        batch: "Batch '21",
        category: 'Spin Bowler',
        basePrice: 1500,
        status: 'available',
        jerseyNumber: '08',
        notes: 'Leg-break googly bowler',
        lotOrder: 5,
      },
      {
        id: 'plr_6',
        name: 'Sajid Islam',
        photo: '',
        batch: "Batch '22",
        category: 'All-Rounder',
        basePrice: 1500,
        status: 'available',
        jerseyNumber: '11',
        notes: 'Emerging batch captain',
        lotOrder: 6,
      },
    ],
    auction: {
      status: 'idle',
      currentPlayerId: null,
      currentBid: 0,
      highestBidderTeamId: null,
      timerSeconds: 15,
      timerDuration: 15,
      lastStampTeamId: null,
      lastStampAmount: 0,
      bids: [],
    },
    activityLog: [
      {
        id: 'log_init',
        timestamp: Date.now(),
        type: 'system',
        message: 'Auction room initialized with 4 starter teams and 6 registered players.',
      },
    ],
  };
}

function loadState(): StoredAuctionState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as StoredAuctionState;
      if (parsed && parsed.pins && parsed.settings && Array.isArray(parsed.teams)) {
        if (parsed.settings.autoHammerOnExpiry === undefined) {
          parsed.settings.autoHammerOnExpiry = true;
        }
        if (parsed.settings.bidResetSeconds === undefined) {
          parsed.settings.bidResetSeconds = 12;
        }
        if (parsed.settings.registrationOpen === undefined) {
          parsed.settings.registrationOpen = true;
        }
        if (parsed.settings.maxRegistrations === undefined) {
          parsed.settings.maxRegistrations = 100;
        }
        if (parsed.settings.leagueLogo === undefined) {
          parsed.settings.leagueLogo = '';
        }
        if (!parsed.settings.cardHeaderTitle) {
          parsed.settings.cardHeaderTitle = 'PLAYER PROFILE';
        }
        if (!parsed.settings.cardStampText) {
          parsed.settings.cardStampText = 'PLAYER CONFIRMED';
        }
        parsed.usingDefaultPins =
          parsed.pins.hostPin === '2026' &&
          parsed.pins.stagePin === '8888' &&
          parsed.pins.viewerPin === '1111';
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to load auction state, initializing defaults:', err);
  }
  const initial = createInitialState();
  saveStateImmediate(initial);
  return initial;
}

function saveStateImmediate(target: StoredAuctionState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    const serialized =
      target.players.length > 20 ? JSON.stringify(target) : JSON.stringify(target, null, 2);
    fs.writeFileSync(tmpFile, serialized, 'utf-8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error('Failed to persist auction state:', err);
  }
}

let state: StoredAuctionState = loadState();
let persistTimer: NodeJS.Timeout | null = null;

function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    saveStateImmediate(state);
  }, 150);
}

function pushLog(type: ActivityLogEntry['type'], message: string): void {
  state.activityLog.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    type,
    message,
  });
  if (state.activityLog.length > 80) {
    state.activityLog = state.activityLog.slice(0, 80);
  }
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface TokenPayload {
  role: RoleType;
  teamId?: string;
  iat: number;
}

function signToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', state.authSecret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string | undefined | null): TokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', state.authSecret).update(encoded).digest('base64url');
  if (!safeEqual(sig, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!['host', 'manager', 'stage', 'viewer'].includes(decoded.role)) return null;
    if (decoded.role === 'manager') {
      const teamExists = state.teams.some((t) => t.id === decoded.teamId);
      if (!teamExists) return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

const clients = new Set<AuthenticatedSocket>();

function computePresence(): ConnectedPresence {
  const presence: ConnectedPresence = {
    host: 0,
    manager: 0,
    stage: 0,
    viewer: 0,
    teamManagersOnline: [],
  };
  const managerTeams = new Set<string>();
  for (const client of clients) {
    if (client.readyState !== WebSocket.OPEN) continue;
    presence[client.role] += 1;
    if (client.role === 'manager' && client.teamId) {
      managerTeams.add(client.teamId);
    }
  }
  presence.teamManagersOnline = Array.from(managerTeams);
  return presence;
}

const PRIVATE_PLAYER_FIELDS: ReadonlyArray<keyof PlayerProfile> = [
  'mobileNumber',
  'jerseySize',
  'jerseyName',
  'jerseyNumber',
  'age',
  'registrationCode',
  'notes',
];

function shortPhotoHash(dataUrl: string): string {
  return crypto.createHash('sha1').update(dataUrl).digest('hex').slice(0, 10);
}

function toWirePhotoUrl(player: PlayerProfile): string {
  const raw = (player.photo || '').trim();
  if (!raw) return '';
  if (raw.startsWith('data:image/')) {
    return `/api/photos/${encodeURIComponent(player.id)}?v=${shortPhotoHash(raw)}`;
  }
  return raw;
}

const photoBufferCache = new Map<string, { mime: string; buffer: Buffer }>();
const MAX_PHOTO_CACHE = 500;

function sanitizePlayerForRole(
  player: PlayerProfile,
  role: RoleType,
  teamId?: string,
): PlayerProfile {
  const wirePhoto = toWirePhotoUrl(player);
  if (role === 'host') {
    return { ...player, photo: wirePhoto };
  }
  const ownsPlayer =
    role === 'manager' &&
    player.status === 'sold' &&
    Boolean(teamId) &&
    String(player.soldToTeamId) === String(teamId);
  if (ownsPlayer) {
    return { ...player, photo: wirePhoto };
  }
  const clean: PlayerProfile = { ...player, photo: wirePhoto };
  for (const field of PRIVATE_PLAYER_FIELDS) {
    delete clean[field];
  }
  return clean;
}

function sanitizeActivityLogForRole(
  entries: ActivityLogEntry[],
  role: RoleType,
): ActivityLogEntry[] {
  if (role === 'host') {
    return [...entries];
  }
  return entries.map((entry) => {
    let message = entry.message;
    // Strip any historical registration codes, jersey tags, or phone numbers
    if (/^New registration/i.test(message)) {
      message = message
        .replace(/\s*\[[^\]]+\]/g, '')
        .replace(/,\s*#[^\s)]+(?:\s+[A-Z0-9]+)?/gi, '');
    }
    message = message.replace(/(\+?88)?01[3-9]\d{8}/g, '[hidden]');
    return { ...entry, message };
  });
}

function buildSnapshotForRole(role: RoleType, teamId?: string): AuctionSnapshot {
  const sanitizedTeams: Team[] = state.teams.map((t) => {
    const acquiredIds = state.players
      .filter((p) => p.status === 'sold' && p.soldToTeamId === t.id)
      .map((p) => p.id);
    if (role === 'host') {
      return { ...t, players: acquiredIds };
    }
    const { managerPin: _pin, ...rest } = t;
    return { ...rest, players: acquiredIds };
  });

  const sanitizedPlayers: PlayerProfile[] = state.players.map((p) =>
    sanitizePlayerForRole(p, role, teamId),
  );

  const snapshot: AuctionSnapshot = {
    settings: { ...state.settings },
    teams: sanitizedTeams,
    players: sanitizedPlayers,
    auction: {
      ...state.auction,
      bids: [...state.auction.bids],
    },
    presence: computePresence(),
    activityLog: sanitizeActivityLogForRole(state.activityLog, role),
  };

  if (role === 'host') {
    snapshot.pins = { ...state.pins };
  }
  return snapshot;
}

function broadcastState(): void {
  const payloadCache = new Map<string, string>();
  for (const client of clients) {
    if (client.readyState !== WebSocket.OPEN) continue;
    const cacheKey = `${client.role}:${client.role === 'manager' ? client.teamId || '' : ''}`;
    let serialized = payloadCache.get(cacheKey);
    if (!serialized) {
      serialized = JSON.stringify({
        type: 'state:sync',
        payload: buildSnapshotForRole(client.role, client.teamId),
      });
      payloadCache.set(cacheKey, serialized);
    }
    client.send(serialized);
  }
}

function sendError(ws: WebSocket, message: string): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'action:error', message }));
  }
}

function recalculateTeamPurses(): void {
  for (const team of state.teams) {
    const spent = state.players
      .filter((p) => p.status === 'sold' && p.soldToTeamId === team.id)
      .reduce((sum, p) => sum + (p.soldPrice || 0), 0);
    team.purseRemaining = Math.max(0, team.purseTotal - spent);
  }
}

function handleAction(
  actor: { role: RoleType; teamId?: string },
  type: string,
  payload: Record<string, unknown>,
): { ok: true } | { ok: false; error: string } {
  if (actor.role === 'stage' || actor.role === 'viewer') {
    return { ok: false, error: 'Read-only role cannot perform auction mutations.' };
  }

  // Bidding action (Host or authorized Team Manager)
  if (type === 'bid:place') {
    if (actor.role === 'manager' && !state.settings.allowManagerSelfBid) {
      return { ok: false, error: 'Manager self-bidding is currently disabled by Host.' };
    }
    const requestedTeamId =
      actor.role === 'manager' ? actor.teamId : String(payload.teamId || '');
    if (!requestedTeamId) {
      return { ok: false, error: 'Target team is required for a bid.' };
    }
    if (actor.role === 'manager' && payload.teamId && payload.teamId !== actor.teamId) {
      return { ok: false, error: 'Managers can only bid for their assigned team.' };
    }
    const team = state.teams.find((t) => t.id === requestedTeamId);
    if (!team) {
      return { ok: false, error: 'Team not found.' };
    }
    if (state.auction.status !== 'bidding' && !(actor.role === 'host' && state.auction.status === 'paused')) {
      return { ok: false, error: 'Bidding is not currently active on the stage.' };
    }
    const player = state.players.find((p) => p.id === state.auction.currentPlayerId);
    if (!player) {
      return { ok: false, error: 'No player is currently on the block.' };
    }
    if (state.auction.highestBidderTeamId === team.id) {
      return { ok: false, error: `${team.name} already holds the highest bid.` };
    }
    const currentSquadCount = getTeamSquadCount(team.id, state.players);
    if (currentSquadCount >= team.maxSquadSize) {
      return { ok: false, error: `${team.name} squad is already full (${team.maxSquadSize}).` };
    }

    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Invalid bid amount.' };
    }

    const isOpeningBid = state.auction.highestBidderTeamId === null;
    const minRequired = isOpeningBid ? player.basePrice : state.auction.currentBid + 1;
    if (amount < minRequired) {
      return {
        ok: false,
        error: isOpeningBid
          ? `Opening bid must be at least ${state.settings.currencySymbol}${player.basePrice.toLocaleString()}.`
          : `Bid must exceed current bid of ${state.settings.currencySymbol}${state.auction.currentBid.toLocaleString()}.`,
      };
    }

    const maxAllowed = computeMaxBidForTeam(
      team,
      state.players,
      state.settings.reserveMinBasePerSlot,
    );
    if (amount > maxAllowed) {
      return {
        ok: false,
        error: `${team.name} max allowed bid is ${state.settings.currencySymbol}${maxAllowed.toLocaleString()} (preserving purse for remaining squad slots).`,
      };
    }

    const entry: BidEntry = {
      id: `bid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: player.id,
      teamId: team.id,
      teamName: team.name,
      teamColor: team.color,
      amount: Math.round(amount),
      placedByRole: actor.role === 'host' ? 'host' : 'manager',
      timestamp: Date.now(),
    };

    state.auction.currentBid = entry.amount;
    state.auction.highestBidderTeamId = team.id;
    state.auction.bids.unshift(entry);
    if (state.auction.bids.length > 30) {
      state.auction.bids = state.auction.bids.slice(0, 30);
    }
    if (state.auction.status === 'bidding') {
      const nextTimer =
        state.auction.timerSeconds < 60
          ? Math.min(60, state.auction.timerSeconds + 5)
          : state.auction.timerSeconds;
      state.auction.timerSeconds = nextTimer;
      if (state.auction.timerSeconds > state.auction.timerDuration) {
        state.auction.timerDuration = state.auction.timerSeconds;
      }
    }
    pushLog(
      'bid',
      `${team.shortCode} bid ${state.settings.currencySymbol}${entry.amount.toLocaleString()} for ${player.name}`,
    );
    schedulePersist();
    broadcastState();
    return { ok: true };
  }

  // All remaining commands require Host Admin role
  if (actor.role !== 'host') {
    return { ok: false, error: 'Host Admin authorization is required for this control.' };
  }

  switch (type) {
    case 'auction:select_player': {
      const playerId = String(payload.playerId || '');
      const target = state.players.find((p) => p.id === playerId);
      if (!target) return { ok: false, error: 'Player not found.' };
      if (target.status === 'pool') {
        return {
          ok: false,
          error: 'Player is pending registration approval. Approve them into the live pool first.',
        };
      }
      if (target.status === 'sold') {
        return { ok: false, error: 'Player is already sold. Reset status first to re-auction.' };
      }
      // Return previous live player if not sold/unsold
      if (state.auction.currentPlayerId && state.auction.currentPlayerId !== target.id) {
        const prev = state.players.find((p) => p.id === state.auction.currentPlayerId);
        if (prev && prev.status === 'live') {
          prev.status = 'available';
        }
      }
      target.status = 'live';
      state.auction = {
        status: 'bidding',
        currentPlayerId: target.id,
        currentBid: 0,
        highestBidderTeamId: null,
        timerSeconds: state.settings.defaultTimerSeconds,
        timerDuration: state.settings.defaultTimerSeconds,
        lastStampTeamId: null,
        lastStampAmount: 0,
        bids: [],
      };
      pushLog('system', `${target.name} (${target.category}) placed on the auction block.`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:spin_random': {
      const batchFilter = String(payload.batch || '').trim();
      const categoryFilter = String(payload.category || '').trim();
      const candidates = state.players.filter((p) => {
        if (p.status !== 'available') return false;
        if (batchFilter && batchFilter !== 'all' && p.batch !== batchFilter) return false;
        if (categoryFilter && categoryFilter !== 'all' && p.category !== categoryFilter) return false;
        return true;
      });
      if (candidates.length === 0) {
        return { ok: false, error: 'No available players match the selected batch/category filter.' };
      }
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      if (state.auction.currentPlayerId && state.auction.currentPlayerId !== chosen.id) {
        const prev = state.players.find((p) => p.id === state.auction.currentPlayerId);
        if (prev && prev.status === 'live') {
          prev.status = 'available';
        }
      }
      chosen.status = 'live';
      state.auction = {
        status: 'bidding',
        currentPlayerId: chosen.id,
        currentBid: 0,
        highestBidderTeamId: null,
        timerSeconds: state.settings.defaultTimerSeconds,
        timerDuration: state.settings.defaultTimerSeconds,
        lastStampTeamId: null,
        lastStampAmount: 0,
        bids: [],
      };
      pushLog(
        'system',
        `Random Spin selected ${chosen.name} (${chosen.batch} · ${chosen.category}).`,
      );
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:toggle_pause': {
      if (!state.auction.currentPlayerId) {
        return { ok: false, error: 'No active player on stage.' };
      }
      if (state.auction.status === 'bidding') {
        state.auction.status = 'paused';
      } else if (state.auction.status === 'paused') {
        state.auction.status = 'bidding';
      }
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:reset_timer': {
      if (!state.auction.currentPlayerId) {
        return { ok: false, error: 'No active player on stage.' };
      }
      state.auction.timerSeconds = state.settings.defaultTimerSeconds;
      state.auction.timerDuration = state.settings.defaultTimerSeconds;
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:extend_timer': {
      if (!state.auction.currentPlayerId) {
        return { ok: false, error: 'No active player on stage.' };
      }
      const addRaw = Number(payload.seconds ?? 10);
      const addSeconds = Number.isFinite(addRaw) ? Math.max(1, Math.min(60, Math.round(addRaw))) : 10;
      const nextSeconds = Math.min(120, state.auction.timerSeconds + addSeconds);
      state.auction.timerSeconds = nextSeconds;
      if (nextSeconds > state.auction.timerDuration) {
        state.auction.timerDuration = nextSeconds;
      }
      pushLog('system', `Host extended lot timer by +${addSeconds}s (${nextSeconds}s remaining).`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:undo_bid': {
      if (state.auction.bids.length === 0) {
        return { ok: false, error: 'No bids to undo for current player.' };
      }
      const removed = state.auction.bids.shift()!;
      const nextTop = state.auction.bids[0];
      if (nextTop) {
        state.auction.currentBid = nextTop.amount;
        state.auction.highestBidderTeamId = nextTop.teamId;
      } else {
        state.auction.currentBid = 0;
        state.auction.highestBidderTeamId = null;
      }
      pushLog(
        'system',
        `Host reverted bid of ${state.settings.currencySymbol}${removed.amount.toLocaleString()} by ${removed.teamName}.`,
      );
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:mark_sold': {
      const player = state.players.find((p) => p.id === state.auction.currentPlayerId);
      if (!player) return { ok: false, error: 'No player on stage.' };
      const team = state.teams.find((t) => t.id === state.auction.highestBidderTeamId);
      if (!team || state.auction.currentBid <= 0) {
        return { ok: false, error: 'Cannot mark SOLD without an active highest bidder.' };
      }
      if (getTeamSquadCount(team.id, state.players) >= team.maxSquadSize) {
        return { ok: false, error: `${team.name} squad is already full (${team.maxSquadSize}).` };
      }
      player.status = 'sold';
      player.soldPrice = state.auction.currentBid;
      player.soldToTeamId = team.id;
      recalculateTeamPurses();
      state.auction.status = 'sold_stamp';
      state.auction.lastStampTeamId = team.id;
      state.auction.lastStampAmount = state.auction.currentBid;
      pushLog(
        'sold',
        `SOLD: ${player.name} to ${team.name} for ${state.settings.currencySymbol}${state.auction.currentBid.toLocaleString()}.`,
      );
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:mark_unsold': {
      const player = state.players.find((p) => p.id === state.auction.currentPlayerId);
      if (!player) return { ok: false, error: 'No player on stage.' };
      player.status = 'unsold';
      player.soldPrice = undefined;
      player.soldToTeamId = undefined;
      recalculateTeamPurses();
      state.auction.status = 'unsold_stamp';
      state.auction.lastStampTeamId = null;
      state.auction.lastStampAmount = 0;
      pushLog('unsold', `UNSOLD: ${player.name} passed to unsold pool.`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:clear_stage': {
      if (state.auction.currentPlayerId) {
        const player = state.players.find((p) => p.id === state.auction.currentPlayerId);
        if (player && player.status === 'live') {
          player.status = 'available';
        }
      }
      state.auction = {
        status: 'idle',
        currentPlayerId: null,
        currentBid: 0,
        highestBidderTeamId: null,
        timerSeconds: state.settings.defaultTimerSeconds,
        timerDuration: state.settings.defaultTimerSeconds,
        lastStampTeamId: null,
        lastStampAmount: 0,
        bids: [],
      };
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:requeue_unsold': {
      let count = 0;
      for (const p of state.players) {
        if (p.status === 'unsold') {
          p.status = 'available';
          count += 1;
        }
      }
      if (count > 0) {
        pushLog('system', `Re-opened ${count} unsold player(s) to available pool.`);
        schedulePersist();
        broadcastState();
      }
      return { ok: true };
    }

    case 'players:import': {
      const incoming = Array.isArray(payload.players) ? payload.players : [];
      const mode = payload.mode === 'replace' ? 'replace' : 'merge';
      if (incoming.length === 0) {
        return { ok: false, error: 'No valid player records provided.' };
      }

      const teamIdByShort = new Map(
        state.teams.map((t) => [t.shortCode.trim().toUpperCase(), t.id]),
      );
      const validTeamIds = new Set(state.teams.map((t) => t.id));
      const existingById = new Map(state.players.map((p) => [p.id, p]));
      const existingByRegCode = new Map(
        state.players
          .filter((p) => p.registrationCode)
          .map((p) => [p.registrationCode!.trim().toUpperCase(), p]),
      );
      const existingByName = new Map(
        state.players.map((p) => [p.name.trim().toLowerCase(), p]),
      );
      const normalized: PlayerProfile[] = incoming
        .map((raw, idx) => {
          const item = raw as Record<string, unknown>;
          const name = String(item.name || '').trim().slice(0, 80);
          if (!name) return null;
          const incomingId = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 128) : '';
          const incomingRegCode = item.registrationCode ? String(item.registrationCode).trim().slice(0, 24) : '';
          const existingMatch =
            (incomingId && existingById.get(incomingId)) ||
            (incomingRegCode && existingByRegCode.get(incomingRegCode.toUpperCase())) ||
            existingByName.get(name.toLowerCase());
          const basePriceRaw = Number(item.basePrice);
          const basePrice =
            Number.isFinite(basePriceRaw) && basePriceRaw >= 0 ? Math.round(basePriceRaw) : 1000;
          const rawStatus = String(item.status || 'available');
          let status: PlayerProfile['status'] = [
            'pool',
            'available',
            'live',
            'sold',
            'unsold',
          ].includes(rawStatus)
            ? (rawStatus as PlayerProfile['status'])
            : 'available';
          const rawTeamId = item.soldToTeamId ? String(item.soldToTeamId).trim() : '';
          const rawTeamShort = item.soldToTeamShort
            ? String(item.soldToTeamShort).trim().toUpperCase()
            : '';
          const resolvedTeamId =
            rawTeamId && validTeamIds.has(rawTeamId)
              ? rawTeamId
              : rawTeamShort && teamIdByShort.has(rawTeamShort)
                ? teamIdByShort.get(rawTeamShort)
                : undefined;
          const soldPriceRaw = Number(item.soldPrice);
          const soldPrice =
            status === 'sold' && resolvedTeamId && Number.isFinite(soldPriceRaw) && soldPriceRaw >= 0
              ? Math.round(soldPriceRaw)
              : undefined;
          if (status === 'sold' && !resolvedTeamId) {
            status = 'available';
          }
          const incomingPhoto = String(item.photo || '').trim().slice(0, 500000);
          const parsedAge = Number(item.age);
          const validAge =
            Number.isFinite(parsedAge) && parsedAge >= 8 && parsedAge <= 99
              ? Math.round(parsedAge)
              : undefined;
          return {
            id:
              incomingId ||
              existingMatch?.id ||
              `plr_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            name,
            photo: incomingPhoto || existingMatch?.photo || '',
            batch: String(item.batch || existingMatch?.batch || 'General').trim().slice(0, 40) || 'General',
            category: String(item.category || existingMatch?.category || 'All-Rounder').trim().slice(0, 40) || 'All-Rounder',
            basePrice,
            status,
            ...(status === 'sold' && resolvedTeamId
              ? { soldToTeamId: resolvedTeamId, soldPrice: soldPrice ?? 0 }
              : {}),
            jerseyNumber: item.jerseyNumber
              ? String(item.jerseyNumber).trim().slice(0, 10)
              : existingMatch?.jerseyNumber,
            jerseyName: item.jerseyName
              ? String(item.jerseyName).trim().slice(0, 40)
              : existingMatch?.jerseyName,
            jerseySize: item.jerseySize
              ? String(item.jerseySize).trim().slice(0, 10)
              : existingMatch?.jerseySize,
            age: validAge ?? existingMatch?.age,
            playingStyle: item.playingStyle
              ? String(item.playingStyle).trim().slice(0, 60)
              : existingMatch?.playingStyle,
            mobileNumber: item.mobileNumber
              ? String(item.mobileNumber).trim().slice(0, 24)
              : existingMatch?.mobileNumber,
            registrationCode: incomingRegCode || existingMatch?.registrationCode,
            registeredAt:
              Number.isFinite(Number(item.registeredAt)) && Number(item.registeredAt) > 0
                ? Math.round(Number(item.registeredAt))
                : existingMatch?.registeredAt,
            notes: item.notes ? String(item.notes).trim().slice(0, 180) : existingMatch?.notes,
            lotOrder: idx + 1,
          };
        })
        .filter((p): p is NonNullable<typeof p> => p !== null);

      if (normalized.length === 0) {
        return { ok: false, error: 'Imported rows did not contain valid player names.' };
      }

      if (mode === 'replace') {
        state.players = normalized;
        state.auction = {
          status: 'idle',
          currentPlayerId: null,
          currentBid: 0,
          highestBidderTeamId: null,
          timerSeconds: state.settings.defaultTimerSeconds,
          timerDuration: state.settings.defaultTimerSeconds,
          lastStampTeamId: null,
          lastStampAmount: 0,
          bids: [],
        };
        recalculateTeamPurses();
        pushLog('import', `Replaced roster with ${normalized.length} imported player(s).`);
      } else {
        const existingKeys = new Set(
          state.players.map((p) => `${p.name.toLowerCase()}::${p.batch.toLowerCase()}`),
        );
        const startOrder = state.players.length + 1;
        let added = 0;
        for (const p of normalized) {
          const key = `${p.name.toLowerCase()}::${p.batch.toLowerCase()}`;
          if (!existingKeys.has(key)) {
            p.lotOrder = startOrder + added;
            state.players.push(p);
            existingKeys.add(key);
            added += 1;
          }
        }
        pushLog(
          'import',
          `Merged ${added} new player(s) (${normalized.length - added} duplicate skipped).`,
        );
      }
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'players:add': {
      const name = String(payload.name || '').trim().slice(0, 80);
      if (!name) return { ok: false, error: 'Player name is required.' };
      const basePrice = Math.max(0, Math.round(Number(payload.basePrice) || 1000));
      const initialStatus =
        payload.status === 'pool' || payload.status === 'pending' || payload.autoApprove === false
          ? 'pool'
          : 'available';
      const roleOrCategory = String(payload.category ?? payload.role ?? 'All-Rounder')
        .trim()
        .slice(0, 40);
      const photoValue = String(payload.photo ?? payload.photoUrl ?? '')
        .trim()
        .slice(0, 500000);
      const newPlayer: PlayerProfile = {
        id: `plr_${crypto.randomUUID()}`,
        name,
        photo: photoValue,
        batch: String(payload.batch || 'General').trim().slice(0, 40) || 'General',
        category: roleOrCategory || 'All-Rounder',
        basePrice,
        status: initialStatus,
        jerseyNumber: payload.jerseyNumber ? String(payload.jerseyNumber).trim().slice(0, 10) : undefined,
        jerseyName: payload.jerseyName ? String(payload.jerseyName).trim().slice(0, 40) : undefined,
        jerseySize: payload.jerseySize ? String(payload.jerseySize).trim().slice(0, 10) : undefined,
        age: Number.isFinite(Number(payload.age)) && Number(payload.age) >= 8 && Number(payload.age) <= 99
          ? Math.round(Number(payload.age))
          : undefined,
        playingStyle: payload.playingStyle ? String(payload.playingStyle).trim().slice(0, 60) : undefined,
        mobileNumber: payload.mobileNumber ? String(payload.mobileNumber).trim().slice(0, 24) : undefined,
        registrationCode: payload.registrationCode
          ? String(payload.registrationCode).trim().slice(0, 24)
          : undefined,
        registeredAt: Date.now(),
        notes: payload.notes ? String(payload.notes).trim().slice(0, 180) : undefined,
        lotOrder: state.players.length + 1,
      };
      state.players.push(newPlayer);
      pushLog(
        'system',
        initialStatus === 'pool'
          ? `Registered ${newPlayer.name} (${newPlayer.category}) — pending approval.`
          : `Added ${newPlayer.name} (${newPlayer.category}) directly to live auction pool.`,
      );
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'players:toggle_approval': {
      const playerId = String(payload.playerId || '');
      const target = state.players.find((p) => p.id === playerId);
      if (!target) return { ok: false, error: 'Player not found.' };
      if (target.status === 'live' || target.status === 'sold') {
        return { ok: false, error: 'Cannot change approval for a live or sold player.' };
      }
      const nextApproved =
        typeof payload.approved === 'boolean' ? payload.approved : target.status === 'pool';
      target.status = nextApproved ? 'available' : 'pool';
      pushLog(
        'system',
        nextApproved
          ? `Approved ${target.name} into the live auction pool.`
          : `Moved ${target.name} back to pending registration (pool).`,
      );
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'players:approve_all': {
      let approvedCount = 0;
      for (const p of state.players) {
        if (p.status === 'pool') {
          p.status = 'available';
          approvedCount += 1;
        }
      }
      if (approvedCount > 0) {
        pushLog('system', `Approved ${approvedCount} registered player(s) into live auction pool.`);
        schedulePersist();
        broadcastState();
      }
      return { ok: true };
    }

    case 'players:delete': {
      const playerId = String(payload.playerId || '');
      if (state.auction.currentPlayerId === playerId) {
        return { ok: false, error: 'Clear this player from the live stage before deleting.' };
      }
      state.players = state.players.filter((p) => p.id !== playerId);
      recalculateTeamPurses();
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'players:reset_status': {
      const playerId = String(payload.playerId || '');
      const target = state.players.find((p) => p.id === playerId);
      if (!target) return { ok: false, error: 'Player not found.' };
      if (state.auction.currentPlayerId === playerId) {
        return { ok: false, error: 'Clear player from live stage before resetting.' };
      }
      target.status = 'available';
      target.soldPrice = undefined;
      target.soldToTeamId = undefined;
      recalculateTeamPurses();
      pushLog('system', `Reset ${target.name} back to Available pool.`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'players:batch_update_squad': {
      const updates = Array.isArray(payload.updates) ? payload.updates : [];
      if (updates.length === 0) {
        return { ok: false, error: 'No squad player updates provided.' };
      }
      let updatedCount = 0;
      for (const raw of updates) {
        const item = raw as Record<string, unknown>;
        const playerId = String(item.id || '');
        const target = state.players.find((p) => p.id === playerId);
        if (!target) continue;

        if (typeof item.name === 'string' && item.name.trim()) {
          target.name = item.name.trim().slice(0, 80);
        }
        if (typeof item.batch === 'string' && item.batch.trim()) {
          target.batch = item.batch.trim().slice(0, 40);
        }
        if (typeof item.category === 'string' && item.category.trim()) {
          target.category = item.category.trim().slice(0, 40);
        }
        if (item.playingStyle !== undefined) {
          const cleanStyle = String(item.playingStyle || '').trim().slice(0, 60);
          target.playingStyle = cleanStyle || undefined;
        }
        if (item.jerseyNumber !== undefined) {
          const cleanJersey = String(item.jerseyNumber || '').trim().slice(0, 10);
          target.jerseyNumber = cleanJersey || undefined;
        }
        if (item.jerseyName !== undefined) {
          const cleanJerseyName = String(item.jerseyName || '').trim().slice(0, 40);
          target.jerseyName = cleanJerseyName || undefined;
        }
        if (item.jerseySize !== undefined) {
          const cleanSize = String(item.jerseySize || '').trim().slice(0, 10);
          target.jerseySize = cleanSize || undefined;
        }
        if (item.age !== undefined) {
          const parsedAge = Math.round(Number(item.age));
          target.age = Number.isFinite(parsedAge) && parsedAge >= 8 && parsedAge <= 99 ? parsedAge : undefined;
        }
        if (item.mobileNumber !== undefined) {
          const cleanMobile = String(item.mobileNumber || '').trim().slice(0, 24);
          target.mobileNumber = cleanMobile || undefined;
        }
        if (item.notes !== undefined) {
          const cleanNotes = String(item.notes || '').trim().slice(0, 180);
          target.notes = cleanNotes || undefined;
        }
        if (item.soldPrice !== undefined && target.status === 'sold') {
          const priceNum = Math.round(Number(item.soldPrice));
          if (Number.isFinite(priceNum) && priceNum >= 0) {
            target.soldPrice = priceNum;
          }
        }
        updatedCount += 1;
      }

      if (updatedCount === 0) {
        return { ok: false, error: 'No matching players were updated.' };
      }

      recalculateTeamPurses();
      const teamName = typeof payload.teamName === 'string' && payload.teamName.trim()
        ? payload.teamName.trim()
        : 'squad';
      pushLog('system', `Host updated ${updatedCount} player card detail(s) for ${teamName}.`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'teams:upsert': {
      const id = payload.id ? String(payload.id) : `team_${crypto.randomUUID()}`;
      const name = String(payload.name || '').trim().slice(0, 50);
      const rawShort = payload.shortCode ?? payload.shortName ?? '';
      const shortCode = String(rawShort).trim().toUpperCase().slice(0, 4);
      const color = String(payload.color || '#EAB308').trim();
      const logo = String(payload.logo || '').trim().slice(0, 350000);
      const rawPurse = payload.purseTotal ?? payload.purse;
      const purseTotal = Math.max(1000, Math.round(Number(rawPurse) || 50000));
      const rawMax = payload.maxSquadSize ?? payload.maxPlayers;
      const maxSquadSize = Math.max(1, Math.min(30, Math.round(Number(rawMax) || 15)));
      let managerPin = String(payload.managerPin || '').trim().slice(0, 20);

      if (!managerPin) {
        const usedPins = new Set(state.teams.map((t) => t.managerPin).filter(Boolean));
        let candidate = 1001 + state.teams.length;
        while (usedPins.has(String(candidate))) {
          candidate += 1;
        }
        managerPin = String(candidate);
      }

      if (!name || !shortCode) {
        return { ok: false, error: 'Team name and short code are required.' };
      }

      const duplicatePin = state.teams.find((t) => t.id !== id && t.managerPin === managerPin);
      if (duplicatePin) {
        return { ok: false, error: `PIN is already assigned to ${duplicatePin.name}.` };
      }

      const existing = state.teams.find((t) => t.id === id);
      if (!existing) {
        const duplicateTeam = state.teams.find(
          (t) =>
            t.shortCode === shortCode &&
            t.name.trim().toLowerCase() === name.toLowerCase(),
        );
        if (duplicateTeam) {
          return {
            ok: false,
            error: `Team "${name}" (${shortCode}) already exists.`,
          };
        }
      }
      if (existing) {
        existing.name = name;
        existing.shortCode = shortCode;
        existing.color = color;
        existing.logo = logo || undefined;
        existing.purseTotal = purseTotal;
        existing.maxSquadSize = maxSquadSize;
        existing.managerPin = managerPin;
      } else {
        state.teams.push({
          id,
          name,
          shortCode,
          color,
          logo: logo || undefined,
          purseTotal,
          purseRemaining: purseTotal,
          maxSquadSize,
          managerPin,
          players: [],
        });
      }
      recalculateTeamPurses();
      pushLog('system', `Updated team configuration for ${name} (${shortCode}).`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'teams:delete': {
      const teamId = String(payload.teamId || '');
      if (state.teams.length <= 2) {
        return { ok: false, error: 'At least 2 teams must remain configured.' };
      }
      if (state.auction.highestBidderTeamId === teamId) {
        return { ok: false, error: 'Cannot delete a team holding the active bid.' };
      }
      for (const p of state.players) {
        if (p.soldToTeamId === teamId) {
          p.status = 'available';
          p.soldPrice = undefined;
          p.soldToTeamId = undefined;
        }
      }
      state.teams = state.teams.filter((t) => t.id !== teamId);
      recalculateTeamPurses();
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'teams:import': {
      const incoming = Array.isArray(payload.teams) ? payload.teams : [];
      const mode = payload.mode === 'replace' ? 'replace' : 'merge';
      if (incoming.length === 0) {
        return { ok: false, error: 'No valid team records provided.' };
      }

      const DEFAULT_COLORS = [
        '#EAB308',
        '#3B82F6',
        '#10B981',
        '#F43F5E',
        '#8B5CF6',
        '#F97316',
        '#06B6D4',
      ];
      const usedPins = new Set<string>(
        mode === 'replace'
          ? []
          : state.teams.map((t) => t.managerPin).filter((p): p is string => Boolean(p)),
      );
      let nextPinCandidate = 1001;
      const allocatePin = (preferred?: string): string => {
        const cleanPref = String(preferred || '').trim().slice(0, 20);
        if (cleanPref && !usedPins.has(cleanPref)) {
          usedPins.add(cleanPref);
          return cleanPref;
        }
        while (usedPins.has(String(nextPinCandidate))) {
          nextPinCandidate += 1;
        }
        const assigned = String(nextPinCandidate);
        usedPins.add(assigned);
        nextPinCandidate += 1;
        return assigned;
      };

      const normalized: Team[] = incoming
        .map((raw, idx) => {
          const item = raw as Record<string, unknown>;
          const name = String(item.name || '').trim().slice(0, 50);
          if (!name) return null;
          const rawShort = String(item.shortCode ?? item.shortName ?? '')
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 4);
          const fallbackShort = name
            .replace(/[^a-zA-Z0-9]/g, '')
            .toUpperCase()
            .slice(0, 3) || `T${idx + 1}`;
          const shortCode = rawShort || fallbackShort;
          const rawPurse = Number(item.purseTotal ?? item.purse);
          const purseTotal =
            Number.isFinite(rawPurse) && rawPurse >= 1000 ? Math.round(rawPurse) : 50000;
          const rawMax = Number(item.maxSquadSize ?? item.maxPlayers);
          const maxSquadSize =
            Number.isFinite(rawMax) && rawMax >= 1 ? Math.min(30, Math.round(rawMax)) : 15;
          const rawColor = String(item.color || '').trim();
          const color = /^#[0-9a-fA-F]{3,8}$/.test(rawColor)
            ? rawColor
            : DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
          const logo = String(item.logo || '').trim().slice(0, 350000) || undefined;
          const managerPin = allocatePin(
            item.managerPin ? String(item.managerPin) : undefined,
          );
          return {
            id: `team_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            name,
            shortCode,
            color,
            logo,
            purseTotal,
            purseRemaining: purseTotal,
            maxSquadSize,
            managerPin,
            players: [],
          } satisfies Team;
        })
        .filter((t): t is NonNullable<typeof t> => t !== null);

      if (normalized.length === 0) {
        return { ok: false, error: 'Imported team rows did not contain valid names.' };
      }

      if (mode === 'replace') {
        if (normalized.length < 2) {
          return { ok: false, error: 'At least 2 teams are required when replacing franchises.' };
        }
        // Preserve sold player assignments by re-linking old team ID -> new team ID via shortCode or name
        const oldTeamById = new Map(state.teams.map((t) => [t.id, t]));
        const newTeamByShort = new Map(
          normalized.map((t) => [t.shortCode.trim().toUpperCase(), t.id]),
        );
        const newTeamByName = new Map(
          normalized.map((t) => [t.name.trim().toLowerCase(), t.id]),
        );

        let preservedSales = 0;
        let releasedSales = 0;
        for (const p of state.players) {
          if (p.status === 'sold' && p.soldToTeamId) {
            const oldTeam = oldTeamById.get(p.soldToTeamId);
            const matchedNewId =
              (oldTeam && newTeamByShort.get(oldTeam.shortCode.trim().toUpperCase())) ||
              (oldTeam && newTeamByName.get(oldTeam.name.trim().toLowerCase())) ||
              (normalized.some((t) => t.id === p.soldToTeamId) ? p.soldToTeamId : undefined);
            if (matchedNewId) {
              p.soldToTeamId = matchedNewId;
              preservedSales += 1;
            } else {
              p.status = 'available';
              p.soldPrice = undefined;
              p.soldToTeamId = undefined;
              releasedSales += 1;
            }
          }
        }
        if (state.auction.highestBidderTeamId) {
          const oldLead = oldTeamById.get(state.auction.highestBidderTeamId);
          const matchedLead =
            (oldLead && newTeamByShort.get(oldLead.shortCode.trim().toUpperCase())) ||
            (oldLead && newTeamByName.get(oldLead.name.trim().toLowerCase()));
          if (matchedLead) {
            state.auction.highestBidderTeamId = matchedLead;
          } else {
            state.auction.highestBidderTeamId = null;
            state.auction.currentBid = 0;
            state.auction.bids = [];
          }
        }
        state.teams = normalized;
        recalculateTeamPurses();
        pushLog(
          'import',
          `Replaced franchises with ${normalized.length} imported team(s) (${preservedSales} sold assignment(s) preserved${releasedSales > 0 ? `, ${releasedSales} released` : ''}).`,
        );
      } else {
        const existingNames = new Set(state.teams.map((t) => t.name.trim().toLowerCase()));
        let added = 0;
        for (const team of normalized) {
          const key = team.name.trim().toLowerCase();
          if (!existingNames.has(key)) {
            state.teams.push(team);
            existingNames.add(key);
            added += 1;
          }
        }
        recalculateTeamPurses();
        pushLog(
          'import',
          `Merged ${added} new team(s) (${normalized.length - added} duplicate skipped).`,
        );
      }

      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:restore_archive': {
      const incomingTeams = Array.isArray(payload.teams) ? payload.teams : [];
      const incomingPlayers = Array.isArray(payload.players) ? payload.players : [];
      if (incomingTeams.length < 2 || incomingPlayers.length === 0) {
        return {
          ok: false,
          error: 'Archive must include at least 2 teams and 1 player to restore.',
        };
      }

      const DEFAULT_COLORS = [
        '#EAB308',
        '#3B82F6',
        '#10B981',
        '#F43F5E',
        '#8B5CF6',
        '#F97316',
        '#06B6D4',
      ];
      const usedPins = new Set<string>();
      let nextPinCandidate = 1001;
      const allocatePin = (preferred?: string): string => {
        const cleanPref = String(preferred || '').trim().slice(0, 20);
        if (cleanPref && !usedPins.has(cleanPref)) {
          usedPins.add(cleanPref);
          return cleanPref;
        }
        while (usedPins.has(String(nextPinCandidate))) {
          nextPinCandidate += 1;
        }
        const assigned = String(nextPinCandidate);
        usedPins.add(assigned);
        nextPinCandidate += 1;
        return assigned;
      };

      const restoredTeams: Team[] = incomingTeams
        .map((raw, idx) => {
          const item = raw as Record<string, unknown>;
          const name = String(item.name || '').trim().slice(0, 50);
          if (!name) return null;
          const shortCode =
            String(item.shortCode || '')
              .trim()
              .toUpperCase()
              .replace(/[^A-Z0-9]/g, '')
              .slice(0, 4) ||
            name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) ||
            `T${idx + 1}`;
          const existingMatch = state.teams.find(
            (t) =>
              t.id === item.id ||
              t.shortCode.trim().toUpperCase() === shortCode ||
              t.name.trim().toLowerCase() === name.toLowerCase(),
          );
          const rawPurse = Number(item.purseTotal ?? 50000);
          const purseTotal =
            Number.isFinite(rawPurse) && rawPurse >= 1000 ? Math.round(rawPurse) : 50000;
          const rawMax = Number(item.maxSquadSize ?? 15);
          const maxSquadSize =
            Number.isFinite(rawMax) && rawMax >= 1 ? Math.min(30, Math.round(rawMax)) : 15;
          const rawColor = String(item.color || existingMatch?.color || '').trim();
          const color = /^#[0-9a-fA-F]{3,8}$/.test(rawColor)
            ? rawColor
            : DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
          const managerPin = allocatePin(
            item.managerPin ? String(item.managerPin) : existingMatch?.managerPin,
          );
          const incomingLogo = String(item.logo || '').trim().slice(0, 350000);
          const id =
            existingMatch?.id ||
            (typeof item.id === 'string' && item.id.trim()
              ? item.id.trim().slice(0, 128)
              : `team_${Date.now()}_${idx}`);
          return {
            id,
            name,
            shortCode,
            color,
            logo: incomingLogo || existingMatch?.logo || undefined,
            purseTotal,
            purseRemaining: purseTotal,
            maxSquadSize,
            managerPin,
            players: [],
          } satisfies Team;
        })
        .filter((t): t is NonNullable<typeof t> => t !== null);

      const teamIdByShort = new Map(
        restoredTeams.map((t) => [t.shortCode.trim().toUpperCase(), t.id]),
      );
      const validTeamIds = new Set(restoredTeams.map((t) => t.id));
      const existingPlayerById = new Map(state.players.map((p) => [p.id, p]));
      const existingPlayerByRegCode = new Map(
        state.players
          .filter((p) => p.registrationCode)
          .map((p) => [p.registrationCode!.trim().toUpperCase(), p]),
      );
      const existingPlayerByName = new Map(
        state.players.map((p) => [p.name.trim().toLowerCase(), p]),
      );

      const restoredPlayers: PlayerProfile[] = incomingPlayers
        .map((raw, idx) => {
          const item = raw as Record<string, unknown>;
          const name = String(item.name || '').trim().slice(0, 80);
          if (!name) return null;
          const incomingId = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 128) : '';
          const incomingRegCode = item.registrationCode ? String(item.registrationCode).trim().slice(0, 24) : '';
          const existingMatch =
            (incomingId && existingPlayerById.get(incomingId)) ||
            (incomingRegCode && existingPlayerByRegCode.get(incomingRegCode.toUpperCase())) ||
            existingPlayerByName.get(name.toLowerCase());
          const basePriceRaw = Number(item.basePrice);
          const basePrice =
            Number.isFinite(basePriceRaw) && basePriceRaw >= 0 ? Math.round(basePriceRaw) : 1000;
          const rawStatus = String(item.status || 'available');
          let status: PlayerProfile['status'] = [
            'pool',
            'available',
            'live',
            'sold',
            'unsold',
          ].includes(rawStatus)
            ? (rawStatus as PlayerProfile['status'])
            : 'available';
          const rawShort = item.soldToTeamShort
            ? String(item.soldToTeamShort).trim().toUpperCase()
            : '';
          const rawTeamId = item.soldToTeamId ? String(item.soldToTeamId).trim() : '';
          const soldToTeamId =
            (rawShort && teamIdByShort.get(rawShort)) ||
            (rawTeamId && validTeamIds.has(rawTeamId) ? rawTeamId : undefined);
          const soldPriceRaw = Number(item.soldPrice);
          const soldPrice =
            status === 'sold' && soldToTeamId && Number.isFinite(soldPriceRaw) && soldPriceRaw >= 0
              ? Math.round(soldPriceRaw)
              : undefined;
          if (status === 'sold' && !soldToTeamId) {
            status = 'available';
          }
          if (status === 'live') {
            status = 'available';
          }
          const incomingPhoto = String(item.photo || '').trim().slice(0, 500000);
          const photo = incomingPhoto || existingMatch?.photo || '';
          const parsedAge = Number(item.age);
          const validAge =
            Number.isFinite(parsedAge) && parsedAge >= 8 && parsedAge <= 99
              ? Math.round(parsedAge)
              : undefined;
          return {
            id: incomingId || existingMatch?.id || `plr_${Date.now()}_${idx}`,
            name,
            photo,
            batch: String(item.batch || existingMatch?.batch || 'General').trim().slice(0, 40) || 'General',
            category: String(item.category || existingMatch?.category || 'All-Rounder').trim().slice(0, 40) || 'All-Rounder',
            basePrice,
            status,
            ...(status === 'sold' && soldToTeamId
              ? { soldToTeamId, soldPrice: soldPrice ?? 0 }
              : {}),
            jerseyNumber: item.jerseyNumber
              ? String(item.jerseyNumber).trim().slice(0, 10)
              : existingMatch?.jerseyNumber,
            jerseyName: item.jerseyName
              ? String(item.jerseyName).trim().slice(0, 40)
              : existingMatch?.jerseyName,
            jerseySize: item.jerseySize
              ? String(item.jerseySize).trim().slice(0, 10)
              : existingMatch?.jerseySize,
            age: validAge ?? existingMatch?.age,
            playingStyle: item.playingStyle
              ? String(item.playingStyle).trim().slice(0, 60)
              : existingMatch?.playingStyle,
            mobileNumber: item.mobileNumber
              ? String(item.mobileNumber).trim().slice(0, 24)
              : existingMatch?.mobileNumber,
            registrationCode: incomingRegCode || existingMatch?.registrationCode,
            registeredAt:
              Number.isFinite(Number(item.registeredAt)) && Number(item.registeredAt) > 0
                ? Math.round(Number(item.registeredAt))
                : existingMatch?.registeredAt,
            notes: item.notes ? String(item.notes).trim().slice(0, 180) : existingMatch?.notes,
            lotOrder: idx + 1,
          };
        })
        .filter((p): p is NonNullable<typeof p> => p !== null);

      state.teams = restoredTeams;
      state.players = restoredPlayers;
      state.auction = {
        status: 'idle',
        currentPlayerId: null,
        currentBid: 0,
        highestBidderTeamId: null,
        timerSeconds: state.settings.defaultTimerSeconds,
        timerDuration: state.settings.defaultTimerSeconds,
        lastStampTeamId: null,
        lastStampAmount: 0,
        bids: [],
      };
      recalculateTeamPurses();
      const soldCount = restoredPlayers.filter((p) => p.status === 'sold').length;
      pushLog(
        'import',
        `Restored archive with ${restoredTeams.length} team(s) and ${restoredPlayers.length} player(s) (${soldCount} sold assignment(s) restored).`,
      );
      saveStateImmediate(state);
      broadcastState();
      return { ok: true };
    }

    case 'settings:update': {
      if (typeof payload.tournamentName === 'string' && payload.tournamentName.trim()) {
        state.settings.tournamentName = payload.tournamentName.trim().slice(0, 80);
      }
      if (typeof payload.currencySymbol === 'string' && payload.currencySymbol.trim()) {
        state.settings.currencySymbol = payload.currencySymbol.trim().slice(0, 4);
      }
      if (payload.defaultTimerSeconds !== undefined) {
        const secs = Math.max(5, Math.min(120, Math.round(Number(payload.defaultTimerSeconds))));
        if (Number.isFinite(secs)) {
          state.settings.defaultTimerSeconds = secs;
        }
      }
      if (payload.bidResetSeconds !== undefined) {
        const resetSecs = Math.max(5, Math.min(60, Math.round(Number(payload.bidResetSeconds))));
        if (Number.isFinite(resetSecs)) {
          state.settings.bidResetSeconds = resetSecs;
        }
      }
      if (typeof payload.allowManagerSelfBid === 'boolean') {
        state.settings.allowManagerSelfBid = payload.allowManagerSelfBid;
      }
      if (typeof payload.reserveMinBasePerSlot === 'boolean') {
        state.settings.reserveMinBasePerSlot = payload.reserveMinBasePerSlot;
      }
      if (typeof payload.autoHammerOnExpiry === 'boolean') {
        state.settings.autoHammerOnExpiry = payload.autoHammerOnExpiry;
      }
      if (typeof payload.registrationOpen === 'boolean') {
        state.settings.registrationOpen = payload.registrationOpen;
      }
      if (payload.maxRegistrations !== undefined) {
        const cap = Math.max(10, Math.min(500, Math.round(Number(payload.maxRegistrations))));
        if (Number.isFinite(cap)) {
          state.settings.maxRegistrations = cap;
        }
      }
      let brandingChanged = false;
      if (typeof payload.leagueLogo === 'string') {
        const cleanLogo = payload.leagueLogo.trim();
        if (cleanLogo && !cleanLogo.startsWith('data:image/') && !/^https?:\/\//i.test(cleanLogo)) {
          return {
            ok: false,
            error: 'League logo must be a persistent image data URL or http(s) URL (blob URLs are not allowed).',
          };
        }
        if (cleanLogo.length > 500000) {
          return { ok: false, error: 'League logo image is too large. Please upload a smaller image.' };
        }
        state.settings.leagueLogo = cleanLogo;
        brandingChanged = true;
      }
      if (typeof payload.cardHeaderTitle === 'string') {
        const cleanHeader = payload.cardHeaderTitle.trim().slice(0, 40);
        state.settings.cardHeaderTitle = cleanHeader || 'PLAYER PROFILE';
        brandingChanged = true;
      }
      if (typeof payload.cardStampText === 'string') {
        const cleanStamp = payload.cardStampText.trim().slice(0, 36);
        state.settings.cardStampText = cleanStamp || 'PLAYER CONFIRMED';
        brandingChanged = true;
      }
      if (Array.isArray(payload.bidIncrements)) {
        const cleaned = payload.bidIncrements
          .map((n) => Math.round(Number(n)))
          .filter((n) => Number.isFinite(n) && n > 0)
          .slice(0, 5);
        if (cleaned.length > 0) {
          state.settings.bidIncrements = cleaned;
        }
      }
      if (brandingChanged) {
        saveStateImmediate(state);
      } else {
        schedulePersist();
      }
      broadcastState();
      return { ok: true };
    }

    case 'pins:update': {
      const hostPin = String(payload.hostPin || '').trim();
      const stagePin = String(payload.stagePin || '').trim();
      const viewerPin = String(payload.viewerPin || '').trim();
      if (hostPin.length < 4 || stagePin.length < 4 || viewerPin.length < 4) {
        return { ok: false, error: 'All role PINs must be at least 4 characters.' };
      }
      state.pins = { hostPin, stagePin, viewerPin };
      state.usingDefaultPins =
        hostPin === '2026' && stagePin === '8888' && viewerPin === '1111';
      pushLog('auth', 'Host Admin updated system role access PIN codes.');
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:reset_all': {
      for (const p of state.players) {
        p.status = 'available';
        p.soldPrice = undefined;
        p.soldToTeamId = undefined;
      }
      recalculateTeamPurses();
      state.auction = {
        status: 'idle',
        currentPlayerId: null,
        currentBid: 0,
        highestBidderTeamId: null,
        timerSeconds: state.settings.defaultTimerSeconds,
        timerDuration: state.settings.defaultTimerSeconds,
        lastStampTeamId: null,
        lastStampAmount: 0,
        bids: [],
      };
      pushLog('system', 'All player sales and team purses were reset for a fresh auction.');
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    default:
      return { ok: false, error: `Unknown command: ${type}` };
  }
}

async function startServer() {
  const app = express();
  app.use('/api/ai', express.json({ limit: '25mb' }));
  app.use(express.json({ limit: '16mb' }));

  app.post('/api/ai/transcribe', async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verified = verifyToken(token);
    if (!verified || (verified.role !== 'host' && verified.role !== 'manager')) {
      res.status(401).json({ error: 'Host Admin or Team Manager sign-in required for audio transcription.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Server GEMINI_API_KEY is not configured.' });
      return;
    }

    const body = req.body as {
      audioBase64?: string;
      mimeType?: string;
      contextPrompt?: string;
    };
    const rawAudio = String(body.audioBase64 || '').trim();
    const base64AudioData = rawAudio.replace(/^data:[^;]+;base64,/, '');
    if (!base64AudioData) {
      res.status(400).json({ error: 'Audio recording or file payload is required.' });
      return;
    }

    const rawMime = String(body.mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
    const allowedMimes = new Set([
      'audio/webm',
      'audio/wav',
      'audio/x-wav',
      'audio/mp3',
      'audio/mpeg',
      'audio/ogg',
      'audio/mp4',
      'audio/aac',
      'audio/flac',
    ]);
    const mimeType = allowedMimes.has(rawMime)
      ? rawMime === 'audio/x-wav'
        ? 'audio/wav'
        : rawMime
      : 'audio/webm';

    const promptText = String(body.contextPrompt || '').trim()
      ? `Transcribe this cricket player auction audio accurately. Context: ${String(body.contextPrompt).trim().slice(0, 200)}`
      : 'Transcribe this cricket player auction audio accurately in its spoken language(s), including player names, bid amounts, and notes.';

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        store: false,
        input: [
          {
            type: 'audio',
            data: base64AudioData,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: promptText,
          },
        ],
      });

      const interactionObj = interaction as unknown as {
        output_text?: string;
        outputs?: Array<{ type?: string; text?: string }>;
      };
      const transcript =
        interactionObj.output_text ||
        interactionObj.outputs
          ?.filter((o) => o.type === 'text' && typeof o.text === 'string')
          .map((o) => o.text)
          .join('\n') ||
        '';

      res.json({
        transcript: transcript.trim(),
        model: 'gemini-3.5-transcribe',
      });
    } catch (err) {
      console.error('Gemini audio transcription failed:', err);
      const message =
        err instanceof Error ? err.message : 'Unable to transcribe audio with Gemini.';
      res.status(502).json({ error: message });
    }
  });

  const ALLOWED_WORKSPACE_HOSTS = new Set([
    'www.googleapis.com',
    'sheets.googleapis.com',
    'classroom.googleapis.com',
    'meet.googleapis.com',
    'chat.googleapis.com',
  ]);

  app.post('/api/workspace/proxy', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Google Workspace Bearer token is required.' });
      return;
    }

    const body = req.body as {
      url?: string;
      method?: string;
      payload?: unknown;
    };
    const rawUrl = String(body.url || '').trim();
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid Workspace API URL.' });
      return;
    }

    if (parsedUrl.protocol !== 'https:' || !ALLOWED_WORKSPACE_HOSTS.has(parsedUrl.hostname)) {
      res.status(403).json({ error: 'Target host is not in the Google Workspace API allowlist.' });
      return;
    }

    const method = String(body.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'POST') {
      res.status(405).json({ error: 'Only GET and POST methods are supported.' });
      return;
    }

    try {
      const upstream = await fetch(parsedUrl.toString(), {
        method,
        headers: {
          Authorization: authHeader,
          ...(body.payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body.payload !== undefined ? { body: JSON.stringify(body.payload) } : {}),
      });

      const contentType = upstream.headers.get('content-type') || 'text/plain; charset=utf-8';
      const text = await upstream.text();
      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.send(text);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to contact Google Workspace API.';
      res.status(502).json({ error: `Workspace upstream error: ${msg}` });
    }
  });

  app.get('/api/bootstrap', (_req, res) => {
    const starterTeam = state.usingDefaultPins
      ? state.teams.find((t) => t.managerPin === '1001')
      : undefined;
    res.json({
      tournamentName: state.settings.tournamentName,
      teams: state.teams.map((t) => ({
        id: t.id,
        name: t.name,
        shortCode: t.shortCode,
        color: t.color,
        logo: t.logo,
      })),
      usingDefaultPins: state.usingDefaultPins,
      ...(starterTeam ? { starterTeamId: starterTeam.id } : {}),
      registrationOpen: state.settings.registrationOpen ?? true,
      registeredCount: state.players.length,
      maxRegistrations: state.settings.maxRegistrations ?? 100,
      leagueLogo: state.settings.leagueLogo || '',
      cardHeaderTitle: state.settings.cardHeaderTitle || 'PLAYER PROFILE',
      cardStampText: state.settings.cardStampText || 'PLAYER CONFIRMED',
    });
  });

  app.post('/api/register-player', (req, res) => {
    if (state.settings.registrationOpen === false) {
      res.status(403).json({ error: 'Player registration is currently closed by the Host Admin.' });
      return;
    }

    const maxRegs = state.settings.maxRegistrations ?? 100;
    if (state.players.length >= maxRegs) {
      res.status(403).json({
        error: `Registration limit reached (${state.players.length}/${maxRegs}). Contact the Host Admin if you need a slot.`,
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '').trim().slice(0, 80);
    const batch = String(body.batch || 'General').trim().slice(0, 40) || 'General';
    const category = String(body.category ?? body.role ?? '').trim().slice(0, 40);
    const rawBasePrice = body.basePrice !== undefined && body.basePrice !== '' ? Number(body.basePrice) : 1000;
    const basePriceNum = Number.isFinite(rawBasePrice) && rawBasePrice >= 0 ? Math.round(rawBasePrice) : 1000;
    const photo = String(body.photo ?? body.photoUrl ?? '').trim().slice(0, 500000);
    const rawAge = body.age !== undefined && body.age !== '' ? Math.round(Number(body.age)) : NaN;
    const jerseyName = String(body.jerseyName || '').trim().slice(0, 40);
    const jerseyNumber = String(body.jerseyNumber || '').trim().slice(0, 10);
    const jerseySize = String(body.jerseySize || '').trim().toUpperCase().slice(0, 10);
    const mobileNumber = String(body.mobileNumber ?? body.phone ?? '').trim().slice(0, 24);
    const notes = body.notes ? String(body.notes).trim().slice(0, 180) : undefined;

    if (!name) {
      res.status(400).json({ error: 'Player full name is required.' });
      return;
    }
    if (body.age !== undefined && body.age !== '' && (!Number.isFinite(rawAge) || rawAge < 8 || rawAge > 99)) {
      res.status(400).json({ error: 'Please enter a valid age between 8 and 99.' });
      return;
    }
    if (!category) {
      res.status(400).json({ error: 'Playing category is required.' });
      return;
    }
    if (!jerseySize) {
      res.status(400).json({ error: 'Jersey size is required.' });
      return;
    }
    if (!jerseyNumber) {
      res.status(400).json({ error: 'Jersey number is required.' });
      return;
    }
    const digitsOnly = mobileNumber.replace(/\D/g, '');
    if (digitsOnly.length < 8 || digitsOnly.length > 15) {
      res.status(400).json({ error: 'Please enter a valid mobile number (8–15 digits) for registration confirmation.' });
      return;
    }

    const normPhone = digitsOnly.replace(/^880/, '0');
    const isDuplicatePhone = state.players.some((p) => {
      const existingDigits = (p.mobileNumber || '').replace(/\D/g, '').replace(/^880/, '0');
      return existingDigits.length >= 8 && existingDigits === normPhone;
    });
    if (isDuplicatePhone) {
      res.status(409).json({
        error: 'This mobile number is already registered for this tournament. Contact the Host Admin to update your entry.',
      });
      return;
    }

    const usedCodes = new Set(
      state.players.map((p) => (p.registrationCode || '').toUpperCase()).filter(Boolean),
    );
    let registrationCode = `ZBSM-${Math.floor(1000 + Math.random() * 9000)}`;
    for (let attempt = 0; attempt < 25 && usedCodes.has(registrationCode); attempt += 1) {
      registrationCode = `ZBSM-${Math.floor(1000 + Math.random() * 9000)}`;
    }
    if (usedCodes.has(registrationCode)) {
      registrationCode = `ZBSM-${state.players.length + 10001}`;
    }

    const registeredAt = Date.now();
    const newPlayer: PlayerProfile = {
      id: `plr_${crypto.randomUUID()}`,
      name,
      photo,
      batch,
      category,
      basePrice: basePriceNum,
      status: 'pool',
      age: Number.isFinite(rawAge) ? rawAge : undefined,
      jerseyName: jerseyName || undefined,
      jerseyNumber,
      jerseySize,
      mobileNumber,
      registrationCode,
      registeredAt,
      notes,
      lotOrder: state.players.length + 1,
    };

    state.players.push(newPlayer);
    pushLog(
      'system',
      `New registration: ${newPlayer.name} (${newPlayer.category}) — pending approval.`,
    );
    saveStateImmediate(state);
    broadcastState();
    res.status(201).json({
      ok: true,
      registrationCode,
      registeredCount: state.players.length,
      maxRegistrations: maxRegs,
      player: {
        id: newPlayer.id,
        registrationCode,
        registeredAt,
        name: newPlayer.name,
        age: newPlayer.age,
        batch: newPlayer.batch,
        category: newPlayer.category,
        jerseyName: newPlayer.jerseyName,
        jerseyNumber: newPlayer.jerseyNumber,
        jerseySize: newPlayer.jerseySize,
        mobileNumber: newPlayer.mobileNumber,
        photo: newPlayer.photo,
        basePrice: newPlayer.basePrice,
        notes: newPlayer.notes,
        status: newPlayer.status,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { role, pin, teamId } = req.body as {
      role?: RoleType;
      pin?: string;
      teamId?: string;
    };
    const cleanPin = String(pin || '').trim();
    if (!role || !cleanPin) {
      res.status(400).json({ error: 'Role and PIN code are required.' });
      return;
    }

    if (role === 'host') {
      if (!safeEqual(cleanPin, state.pins.hostPin)) {
        res.status(401).json({ error: 'Invalid Host Admin PIN.' });
        return;
      }
      const token = signToken({ role: 'host', iat: Date.now() });
      res.json({ token, role: 'host', authenticatedAt: Date.now() });
      return;
    }

    if (role === 'stage') {
      if (!safeEqual(cleanPin, state.pins.stagePin)) {
        res.status(401).json({ error: 'Invalid Stage Display PIN.' });
        return;
      }
      const token = signToken({ role: 'stage', iat: Date.now() });
      res.json({ token, role: 'stage', authenticatedAt: Date.now() });
      return;
    }

    if (role === 'viewer') {
      if (!safeEqual(cleanPin, state.pins.viewerPin)) {
        res.status(401).json({ error: 'Invalid Public Viewer PIN.' });
        return;
      }
      const token = signToken({ role: 'viewer', iat: Date.now() });
      res.json({ token, role: 'viewer', authenticatedAt: Date.now() });
      return;
    }

    if (role === 'manager') {
      let matchedTeam: Team | undefined;
      if (teamId) {
        const candidate = state.teams.find((t) => t.id === teamId);
        if (candidate && candidate.managerPin && safeEqual(cleanPin, candidate.managerPin)) {
          matchedTeam = candidate;
        }
      } else {
        matchedTeam = state.teams.find(
          (t) => t.managerPin && safeEqual(cleanPin, t.managerPin),
        );
      }
      if (!matchedTeam) {
        res.status(401).json({ error: 'Invalid Team Manager PIN for selected team.' });
        return;
      }
      const token = signToken({ role: 'manager', teamId: matchedTeam.id, iat: Date.now() });
      res.json({
        token,
        role: 'manager',
        teamId: matchedTeam.id,
        teamName: matchedTeam.name,
        authenticatedAt: Date.now(),
      });
      return;
    }

    res.status(400).json({ error: 'Unsupported role.' });
  });

  app.get('/api/photos/:id', (req, res) => {
    const rawId = String(req.params.id || '').trim();
    if (!rawId || rawId.length > 128) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    const player = state.players.find((p) => p.id === rawId);
    const photo = player?.photo?.trim() || '';
    if (!photo) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    if (/^https?:\/\//i.test(photo)) {
      res.redirect(302, photo);
      return;
    }
    const versionHash = shortPhotoHash(photo);
    const cacheKey = `${rawId}:${versionHash}`;
    let cached = photoBufferCache.get(cacheKey);
    if (!cached) {
      const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(photo);
      if (!match) {
        res.status(404).json({ error: 'Photo not found.' });
        return;
      }
      const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
      cached = { mime, buffer: Buffer.from(match[2], 'base64') };
      if (photoBufferCache.size >= MAX_PHOTO_CACHE) {
        const oldestKey = photoBufferCache.keys().next().value;
        if (oldestKey) photoBufferCache.delete(oldestKey);
      }
      photoBufferCache.set(cacheKey, cached);
    }
    res.setHeader('Content-Type', cached.mime);
    res.setHeader(
      'Cache-Control',
      req.query.v ? 'public, max-age=86400, immutable' : 'public, max-age=300',
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(cached.buffer);
  });

  app.get('/api/export/roster.csv', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verified = verifyToken(token);
    if (!verified || (verified.role !== 'host' && verified.role !== 'manager')) {
      res.status(403).json({ error: 'Host Admin or Team Manager access required to export roster.' });
      return;
    }
    const isManager = verified.role === 'manager';
    if (isManager && !verified.teamId) {
      res.status(403).json({ error: 'Team assignment required to export squad.' });
      return;
    }
    const targetPlayers = isManager
      ? state.players.filter(
          (p) => p.status === 'sold' && String(p.soldToTeamId) === String(verified.teamId),
        )
      : state.players;
    const teamMap = new Map(state.teams.map((t) => [t.id, t.name]));
    const escCsv = (val: unknown): string => {
      let s = String(val ?? '').replace(/\r?\n/g, ' ');
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const header = [
      'Lot',
      'Reg Code',
      'Name',
      'Category',
      'Age',
      'Jersey Size',
      'Jersey Name',
      'Jersey Number',
      'Mobile Number',
      'Base Price',
      'Status',
      'Sold Team',
      'Sold Price',
      'Notes',
      'Registered At',
    ];
    const rows = targetPlayers.map((p) => [
      p.lotOrder,
      p.registrationCode || '',
      p.name,
      p.category,
      p.age ?? '',
      p.jerseySize || '',
      p.jerseyName || '',
      p.jerseyNumber || '',
      p.mobileNumber || '',
      p.basePrice,
      p.status,
      p.soldToTeamId ? teamMap.get(p.soldToTeamId) || '' : '',
      p.soldPrice ?? '',
      p.notes || '',
      p.registeredAt ? new Date(p.registeredAt).toISOString() : '',
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(escCsv).join(',')).join('\n');
    const filename = isManager ? 'zbsm-my-squad.csv' : 'zbsm-full-roster.csv';
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(csv);
  });

  app.get('/api/export/backup.json', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verified = verifyToken(token);
    if (!verified || verified.role !== 'host') {
      res.status(403).json({ error: 'Host Admin access required to export full backup.' });
      return;
    }
    const backup = {
      exportedAt: Date.now(),
      settings: state.settings,
      teams: state.teams.map(({ managerPin: _pin, ...rest }) => rest),
      players: state.players,
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="zbsm-full-backup.json"');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(JSON.stringify(backup));
  });

  app.get('/api/state', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verified = verifyToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Unauthorized session.' });
      return;
    }
    res.json(buildSnapshotForRole(verified.role, verified.teamId));
  });

  app.post('/api/action', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verified = verifyToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Unauthorized session.' });
      return;
    }
    const { type, payload } = req.body as { type?: string; payload?: Record<string, unknown> };
    if (!type) {
      res.status(400).json({ error: 'Missing action type.' });
      return;
    }
    const result = handleAction(verified, type, payload || {});
    if (!result.ok) {
      res.status(403).json({ error: result.error });
      return;
    }
    res.json({ ok: true, snapshot: buildSnapshotForRole(verified.role, verified.teamId) });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const token = url.searchParams.get('token');
    const verified = verifyToken(token);
    if (!verified) {
      ws.close(4001, 'Unauthorized');
      return;
    }

    const client = ws as AuthenticatedSocket;
    client.clientId = crypto.randomUUID();
    client.role = verified.role;
    client.teamId = verified.teamId;
    client.isAlive = true;
    clients.add(client);

    client.send(
      JSON.stringify({
        type: 'state:sync',
        payload: buildSnapshotForRole(client.role, client.teamId),
      }),
    );
    broadcastState();

    client.on('pong', () => {
      client.isAlive = true;
    });

    client.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          payload?: Record<string, unknown>;
        };
        if (!msg || !msg.type) return;
        const result = handleAction(
          { role: client.role, teamId: client.teamId },
          msg.type,
          msg.payload || {},
        );
        if (!result.ok) {
          sendError(client, result.error);
        }
      } catch {
        sendError(client, 'Malformed WebSocket message.');
      }
    });

    client.on('close', () => {
      clients.delete(client);
      broadcastState();
    });
  });

  // Server-authoritative 1-second auction timer loop with automatic signing lock on expiry
  setInterval(() => {
    if (state.auction.status === 'bidding' && state.auction.timerSeconds > 0) {
      state.auction.timerSeconds -= 1;
      if (state.auction.timerSeconds === 0 && (state.settings.autoHammerOnExpiry ?? true)) {
        const player = state.players.find((p) => p.id === state.auction.currentPlayerId);
        const team = state.teams.find((t) => t.id === state.auction.highestBidderTeamId);
        if (player && team && state.auction.currentBid > 0) {
          player.status = 'sold';
          player.soldPrice = state.auction.currentBid;
          player.soldToTeamId = team.id;
          recalculateTeamPurses();
          state.auction.status = 'sold_stamp';
          state.auction.lastStampTeamId = team.id;
          state.auction.lastStampAmount = state.auction.currentBid;
          pushLog(
            'sold',
            `AUTO-SOLD (Timer Expired): ${player.name} locked to ${team.name} for ${state.settings.currencySymbol}${state.auction.currentBid.toLocaleString()}.`,
          );
          schedulePersist();
          broadcastState();
          return;
        }
        if (player) {
          player.status = 'unsold';
          player.soldPrice = undefined;
          player.soldToTeamId = undefined;
          recalculateTeamPurses();
          state.auction.status = 'unsold_stamp';
          state.auction.lastStampTeamId = null;
          state.auction.lastStampAmount = 0;
          pushLog('unsold', `AUTO-UNSOLD (Timer Expired): ${player.name} passed with no bids.`);
          schedulePersist();
          broadcastState();
          return;
        }
      }

      const tickMsg = JSON.stringify({
        type: 'timer:tick',
        timerSeconds: state.auction.timerSeconds,
      });
      for (const client of clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(tickMsg);
        }
      }
      if (state.auction.timerSeconds === 0) {
        schedulePersist();
      }
    }
  }, 1000);

  // WebSocket keepalive heartbeat
  setInterval(() => {
    for (const client of clients) {
      if (!client.isAlive) {
        clients.delete(client);
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, 30000);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ZBSM Live Player Auction server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
