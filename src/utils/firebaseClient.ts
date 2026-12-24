import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AuctionSnapshot } from '../types/auction';
import type { ImportedPlayerDraft } from './playerImporter';
import type { ImportedTeamDraft } from './teamImporter';

export const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const firestoreDb = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const user = firebaseAuth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(firestoreDb, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function subscribeToFirebaseAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(firebaseAuth, callback);
}

export async function signInFirebaseWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(firebaseAuth, provider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(firebaseAuth);
}

export interface SavedAuctionArchiveSummary {
  id: string;
  ownerId: string;
  tournamentName: string;
  currencySymbol: string;
  totalTeams: number;
  totalPlayers: number;
  soldPlayers: number;
  totalSpent: number;
  updatedAtLabel: string;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

export async function ensureFirebaseUserProfile(user: User): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Your Google account email must be verified to save cloud archives.');
  }
  const userPath = `users/${user.uid}`;
  const userRef = doc(firestoreDb, 'users', user.uid);
  try {
    const existing = await getDoc(userRef);
    const email = (user.email || 'user@zbsm.local').slice(0, 160);
    const displayName = (user.displayName || '').slice(0, 100);
    if (!existing.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        email,
        ...(displayName ? { displayName } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        userRef,
        {
          uid: user.uid,
          email,
          ...(displayName ? { displayName } : {}),
          createdAt: existing.data().createdAt,
          updatedAt: serverTimestamp(),
        },
        { merge: false },
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function computeSnapshotBackupFingerprint(snapshot: AuctionSnapshot): string {
  const teamsKey = snapshot.teams.map((t) => [
    t.id,
    t.name,
    t.shortCode,
    t.color,
    /^https?:\/\//i.test(t.logo || '') ? t.logo : Boolean(t.logo),
    t.purseTotal,
    t.purseRemaining,
    t.maxSquadSize,
    t.managerPin || '',
  ]);
  const playersKey = snapshot.players.map((p) => [
    p.id,
    p.name,
    /^https?:\/\//i.test(p.photo || '') ? p.photo : Boolean(p.photo),
    p.batch,
    p.category,
    p.status,
    p.basePrice,
    p.soldPrice ?? null,
    p.soldToTeamId ?? null,
    p.age ?? null,
    p.jerseyName ?? '',
    p.jerseyNumber ?? '',
    p.jerseySize ?? '',
    p.playingStyle ?? '',
    p.mobileNumber ?? '',
    p.registrationCode ?? '',
    p.registeredAt ?? null,
    p.notes ?? '',
  ]);
  return JSON.stringify({
    name: snapshot.settings.tournamentName,
    currency: snapshot.settings.currencySymbol,
    teams: teamsKey,
    players: playersKey,
  });
}

export async function saveAuctionArchiveToFirestore(
  snapshot: AuctionSnapshot,
  options?: { archiveId?: string; tournamentNameOverride?: string },
): Promise<SavedAuctionArchiveSummary> {
  const user = firebaseAuth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first to save this auction to Firestore.');
  }
  await ensureFirebaseUserProfile(user);

  const isFixedArchive = Boolean(options?.archiveId);
  const auctionId = sanitizeId(options?.archiveId || `zbsm_${Date.now()}`);
  const archivePath = `users/${user.uid}/auctions/${auctionId}`;
  const archiveRef = doc(firestoreDb, 'users', user.uid, 'auctions', auctionId);

  let existingArchiveCreatedAt: unknown = null;
  const existingTeamCreatedAt = new Map<string, unknown>();
  const existingPlayerCreatedAt = new Map<string, unknown>();

  if (isFixedArchive) {
    try {
      const existingSnap = await getDoc(archiveRef);
      if (existingSnap.exists()) {
        existingArchiveCreatedAt = existingSnap.data().createdAt || null;
        const [tSnap, pSnap] = await Promise.all([
          getDocs(
            query(
              collection(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'teams'),
              where('ownerId', '==', user.uid),
              limit(100),
            ),
          ),
          getDocs(
            query(
              collection(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'players'),
              where('ownerId', '==', user.uid),
              limit(400),
            ),
          ),
        ]);
        tSnap.docs.forEach((d) => existingTeamCreatedAt.set(d.id, d.data().createdAt));
        pSnap.docs.forEach((d) => existingPlayerCreatedAt.set(d.id, d.data().createdAt));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, archivePath);
    }
  }

  const soldPlayers = snapshot.players.filter((p) => p.status === 'sold');
  const totalSpent = soldPlayers.reduce((sum, p) => sum + (p.soldPrice || 0), 0);

  const summaryPayload = {
    ownerId: user.uid,
    tournamentName: (options?.tournamentNameOverride || snapshot.settings.tournamentName || 'ZBSM Live Auction').slice(0, 120),
    currencySymbol: (snapshot.settings.currencySymbol || '৳').slice(0, 4),
    totalTeams: Math.min(100, snapshot.teams.length),
    totalPlayers: Math.min(2000, snapshot.players.length),
    soldPlayers: Math.min(2000, soldPlayers.length),
    totalSpent: Math.max(0, totalSpent),
    createdAt: existingArchiveCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  type BatchOp = {
    kind: 'set' | 'delete';
    ref: ReturnType<typeof doc>;
    data?: Record<string, unknown>;
  };

  const ops: BatchOp[] = [
    {
      kind: 'set',
      ref: archiveRef,
      data: summaryPayload,
    },
  ];

  const teamShortById = new Map<string, string>();
  const keptTeamIds = new Set<string>();
  snapshot.teams.slice(0, 100).forEach((team, idx) => {
    const teamDocId = sanitizeId(team.id || `team_${idx}`);
    keptTeamIds.add(teamDocId);
    teamShortById.set(team.id, team.shortCode);
    const teamData: Record<string, unknown> = {
      ownerId: user.uid,
      auctionId,
      name: (team.name || 'Team').slice(0, 60),
      shortCode: (team.shortCode || 'TM').toUpperCase().slice(0, 4),
      purseTotal: Math.max(0, Math.round(team.purseTotal || 0)),
      purseRemaining: Math.max(0, Math.round(team.purseRemaining || 0)),
      maxSquadSize: Math.min(30, Math.max(1, Math.round(team.maxSquadSize || 15))),
      createdAt: existingTeamCreatedAt.get(teamDocId) || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const trimmedColor = String(team.color || '').trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(trimmedColor)) {
      teamData.color = trimmedColor;
    }
    const trimmedLogo = String(team.logo || '').trim();
    if (/^https?:\/\/.+/i.test(trimmedLogo) && trimmedLogo.length <= 500) {
      teamData.logoUrl = trimmedLogo;
    }
    if (team.managerPin && team.managerPin.trim()) {
      teamData.managerPin = team.managerPin.trim().slice(0, 20);
    }
    ops.push({
      kind: 'set',
      ref: doc(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'teams', teamDocId),
      data: teamData,
    });
  });

  const keptPlayerIds = new Set<string>();
  snapshot.players.slice(0, 400).forEach((player, idx) => {
    const playerDocId = sanitizeId(player.id || `plr_${idx}`);
    keptPlayerIds.add(playerDocId);
    const soldToShort = player.soldToTeamId ? teamShortById.get(player.soldToTeamId) : undefined;
    const validStatus = ['pool', 'available', 'live', 'sold', 'unsold'].includes(player.status)
      ? player.status
      : 'available';
    const docData: Record<string, unknown> = {
      ownerId: user.uid,
      auctionId,
      name: (player.name || 'Player').slice(0, 80),
      batch: (player.batch || 'General').slice(0, 40),
      category: (player.category || 'All-Rounder').slice(0, 40),
      status: validStatus,
      basePrice: Math.max(0, Math.round(player.basePrice || 0)),
      createdAt: existingPlayerCreatedAt.get(playerDocId) || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof player.soldPrice === 'number' && Number.isFinite(player.soldPrice)) {
      docData.soldPrice = Math.max(0, Math.round(player.soldPrice));
    }
    if (soldToShort) {
      docData.soldToTeamShort = soldToShort.slice(0, 4);
    }
    const trimmedPhoto = String(player.photo || '').trim();
    if (/^https?:\/\/.+/i.test(trimmedPhoto) && trimmedPhoto.length <= 500) {
      docData.photoUrl = trimmedPhoto;
    }
    if (typeof player.age === 'number' && Number.isFinite(player.age) && player.age >= 8 && player.age <= 99) {
      docData.age = Math.round(player.age);
    }
    if (player.jerseyName && player.jerseyName.trim()) {
      docData.jerseyName = player.jerseyName.trim().slice(0, 40);
    }
    if (player.jerseyNumber && player.jerseyNumber.trim()) {
      docData.jerseyNumber = player.jerseyNumber.trim().slice(0, 10);
    }
    if (player.jerseySize && player.jerseySize.trim()) {
      docData.jerseySize = player.jerseySize.trim().slice(0, 10);
    }
    if (player.playingStyle && player.playingStyle.trim()) {
      docData.playingStyle = player.playingStyle.trim().slice(0, 60);
    }
    if (player.mobileNumber && player.mobileNumber.trim()) {
      docData.mobileNumber = player.mobileNumber.trim().slice(0, 24);
    }
    if (player.registrationCode && player.registrationCode.trim()) {
      docData.registrationCode = player.registrationCode.trim().slice(0, 24);
    }
    if (typeof player.registeredAt === 'number' && Number.isFinite(player.registeredAt) && player.registeredAt >= 0) {
      docData.registeredAt = Math.round(player.registeredAt);
    }
    if (player.notes && player.notes.trim()) {
      docData.notes = player.notes.trim().slice(0, 180);
    }
    ops.push({
      kind: 'set',
      ref: doc(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'players', playerDocId),
      data: docData,
    });
  });

  if (isFixedArchive) {
    existingTeamCreatedAt.forEach((_val, oldTeamId) => {
      if (!keptTeamIds.has(oldTeamId)) {
        ops.push({
          kind: 'delete',
          ref: doc(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'teams', oldTeamId),
        });
      }
    });
    existingPlayerCreatedAt.forEach((_val, oldPlayerId) => {
      if (!keptPlayerIds.has(oldPlayerId)) {
        ops.push({
          kind: 'delete',
          ref: doc(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'players', oldPlayerId),
        });
      }
    });
  }

  try {
    const chunkSize = 420;
    for (let i = 0; i < ops.length; i += chunkSize) {
      const batch = writeBatch(firestoreDb);
      for (const op of ops.slice(i, i + chunkSize)) {
        if (op.kind === 'delete') {
          batch.delete(op.ref);
        } else if (op.data) {
          batch.set(op.ref, op.data);
        }
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, archivePath);
  }

  return {
    id: auctionId,
    ownerId: user.uid,
    tournamentName: summaryPayload.tournamentName,
    currencySymbol: summaryPayload.currencySymbol,
    totalTeams: summaryPayload.totalTeams,
    totalPlayers: summaryPayload.totalPlayers,
    soldPlayers: summaryPayload.soldPlayers,
    totalSpent: summaryPayload.totalSpent,
    updatedAtLabel: new Date().toLocaleString(),
  };
}

export async function listSavedAuctionArchives(): Promise<SavedAuctionArchiveSummary[]> {
  const user = firebaseAuth.currentUser;
  if (!user) return [];
  const path = `users/${user.uid}/auctions`;
  try {
    const q = query(
      collection(firestoreDb, 'users', user.uid, 'auctions'),
      where('ownerId', '==', user.uid),
      limit(25),
    );
    const snap = await getDocs(q);
    const rows: Array<SavedAuctionArchiveSummary & { ts: number }> = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const rawUpdated = data.updatedAt as { toMillis?: () => number; toDate?: () => Date } | undefined;
      const ms = rawUpdated?.toMillis ? rawUpdated.toMillis() : 0;
      const label = rawUpdated?.toDate ? rawUpdated.toDate().toLocaleString() : 'Saved';
      return {
        id: d.id,
        ownerId: String(data.ownerId || user.uid),
        tournamentName: String(data.tournamentName || 'ZBSM Auction'),
        currencySymbol: String(data.currencySymbol || '৳'),
        totalTeams: Number(data.totalTeams || 0),
        totalPlayers: Number(data.totalPlayers || 0),
        soldPlayers: Number(data.soldPlayers || 0),
        totalSpent: Number(data.totalSpent || 0),
        updatedAtLabel: label,
        ts: ms,
      };
    });
    rows.sort((a, b) => b.ts - a.ts);
    return rows.map(({ ts: _ts, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface RestoredArchiveTeam extends ImportedTeamDraft {
  id?: string;
}

export interface RestoredArchivePlayer extends ImportedPlayerDraft {
  id?: string;
  status?: 'pool' | 'available' | 'live' | 'sold' | 'unsold';
  soldPrice?: number;
  soldToTeamId?: string;
  soldToTeamShort?: string;
}

export async function loadSavedAuctionArchivePayload(auctionId: string): Promise<{
  players: RestoredArchivePlayer[];
  teams: RestoredArchiveTeam[];
}> {
  const user = firebaseAuth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to load Firestore archives.');
  }
  const cleanAuctionId = sanitizeId(auctionId);
  const teamsPath = `users/${user.uid}/auctions/${cleanAuctionId}/teams`;
  const playersPath = `users/${user.uid}/auctions/${cleanAuctionId}/players`;

  let teams: RestoredArchiveTeam[] = [];
  let players: RestoredArchivePlayer[] = [];
  const teamIdByShort = new Map<string, string>();

  try {
    const tQuery = query(
      collection(firestoreDb, 'users', user.uid, 'auctions', cleanAuctionId, 'teams'),
      where('ownerId', '==', user.uid),
      limit(100),
    );
    const tSnap = await getDocs(tQuery);
    const palette = ['#EAB308', '#3B82F6', '#10B981', '#F43F5E', '#8B5CF6', '#F97316'];
    teams = tSnap.docs.map((d, idx) => {
      const data = d.data() as Record<string, unknown>;
      const shortCode = String(data.shortCode || 'TM').toUpperCase().slice(0, 4);
      teamIdByShort.set(shortCode, d.id);
      return {
        id: d.id,
        name: String(data.name || `Team ${idx + 1}`),
        shortCode,
        color:
          typeof data.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(data.color)
            ? data.color
            : palette[idx % palette.length],
        logo:
          typeof data.logoUrl === 'string' && /^https?:\/\/.+/i.test(data.logoUrl)
            ? data.logoUrl
            : '',
        purseTotal: Number(data.purseTotal || 50000),
        maxSquadSize: Number(data.maxSquadSize || 15),
        ...(typeof data.managerPin === 'string' && data.managerPin.trim()
          ? { managerPin: data.managerPin.trim().slice(0, 20) }
          : {}),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, teamsPath);
  }

  try {
    const pQuery = query(
      collection(firestoreDb, 'users', user.uid, 'auctions', cleanAuctionId, 'players'),
      where('ownerId', '==', user.uid),
      limit(400),
    );
    const pSnap = await getDocs(pQuery);
    players = pSnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const rawStatus = String(data.status || 'available');
      const status: RestoredArchivePlayer['status'] = [
        'pool',
        'available',
        'live',
        'sold',
        'unsold',
      ].includes(rawStatus)
        ? (rawStatus as RestoredArchivePlayer['status'])
        : 'available';
      const soldToTeamShort = data.soldToTeamShort
        ? String(data.soldToTeamShort).toUpperCase().slice(0, 4)
        : undefined;
      const soldPrice =
        typeof data.soldPrice === 'number' && Number.isFinite(data.soldPrice)
          ? Math.max(0, Math.round(data.soldPrice))
          : undefined;
      const soldToTeamId =
        soldToTeamShort ? teamIdByShort.get(soldToTeamShort) : undefined;
      return {
        id: d.id,
        name: String(data.name || 'Player'),
        photo: typeof data.photoUrl === 'string' && /^https?:\/\/.+/i.test(data.photoUrl) ? data.photoUrl : '',
        batch: String(data.batch || 'General'),
        category: String(data.category || 'All-Rounder'),
        basePrice: Number(data.basePrice || 1000),
        status: status === 'sold' && !soldToTeamId ? 'available' : status,
        ...(status === 'sold' && soldToTeamId
          ? { soldPrice: soldPrice ?? 0, soldToTeamId, soldToTeamShort }
          : {}),
        ...(typeof data.age === 'number' && Number.isFinite(data.age) && data.age >= 8 && data.age <= 99
          ? { age: Math.round(data.age) }
          : {}),
        ...(typeof data.jerseyName === 'string' && data.jerseyName.trim()
          ? { jerseyName: data.jerseyName.trim().slice(0, 40) }
          : {}),
        ...(typeof data.jerseyNumber === 'string' && data.jerseyNumber.trim()
          ? { jerseyNumber: data.jerseyNumber.trim().slice(0, 10) }
          : {}),
        ...(typeof data.jerseySize === 'string' && data.jerseySize.trim()
          ? { jerseySize: data.jerseySize.trim().slice(0, 10) }
          : {}),
        ...(typeof data.playingStyle === 'string' && data.playingStyle.trim()
          ? { playingStyle: data.playingStyle.trim().slice(0, 60) }
          : {}),
        ...(typeof data.mobileNumber === 'string' && data.mobileNumber.trim()
          ? { mobileNumber: data.mobileNumber.trim().slice(0, 24) }
          : {}),
        ...(typeof data.registrationCode === 'string' && data.registrationCode.trim()
          ? { registrationCode: data.registrationCode.trim().slice(0, 24) }
          : {}),
        ...(typeof data.registeredAt === 'number' && Number.isFinite(data.registeredAt) && data.registeredAt >= 0
          ? { registeredAt: Math.round(data.registeredAt) }
          : {}),
        ...(typeof data.notes === 'string' && data.notes.trim()
          ? { notes: data.notes.trim().slice(0, 180) }
          : {}),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, playersPath);
  }

  return { players, teams };
}

export async function deleteSavedAuctionArchive(auctionId: string): Promise<void> {
  const user = firebaseAuth.currentUser;
  if (!user) return;
  const cleanId = sanitizeId(auctionId);
  const path = `users/${user.uid}/auctions/${cleanId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', user.uid, 'auctions', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
