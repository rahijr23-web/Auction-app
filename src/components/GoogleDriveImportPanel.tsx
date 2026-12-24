import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Calendar,
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  Loader2,
  LogIn,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { formatCurrency, type AuctionSnapshot } from '../types/auction';
import {
  computeSnapshotBackupFingerprint,
  deleteSavedAuctionArchive,
  firebaseAuth,
  listSavedAuctionArchives,
  loadSavedAuctionArchivePayload,
  saveAuctionArchiveToFirestore,
  subscribeToFirebaseAuth,
  type SavedAuctionArchiveSummary,
} from '../utils/firebaseClient';
import {
  clearWorkspaceAccessToken,
  getWorkspaceAccessToken,
  signInWithGoogleWorkspace,
  signOutGoogleWorkspace,
} from '../utils/googleWorkspaceAuth';
import {
  fetchDriveRawFileText,
  fetchSpreadsheetTabAsCsv,
  fetchSpreadsheetTabs,
  isGoogleSpreadsheetMime,
  listDriveImportFiles,
  WorkspaceAuthExpiredError,
  type DriveFileItem,
  type SpreadsheetTabInfo,
} from '../utils/googleDriveClient';
import {
  CHAT_APP_CONSOLE_URL,
  createAuctionCalendarEvent,
  createAuctionMeetSpace,
  importClassroomRosterAsPlayers,
  listChatSpaces,
  listClassroomCourses,
  openGoogleDrivePicker,
  postAuctionChatMessage,
  type ChatSpaceItem,
  type ClassroomCourse,
  type CreatedCalendarEvent,
  type CreatedMeetSpace,
} from '../utils/googleWorkspaceServices';
import { parseRegistrationPayload, SAMPLE_CSV_TEMPLATE, type ImportedPlayerDraft } from '../utils/playerImporter';
import { parseTeamRegistrationPayload, SAMPLE_TEAM_CSV_TEMPLATE, type ImportedTeamDraft } from '../utils/teamImporter';
import { PlayerAvatar } from './PlayerAvatar';
import { TeamBadge } from './TeamBadge';

interface GoogleDriveImportPanelProps {
  snapshot: AuctionSnapshot;
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

type ImportStep = 'players' | 'teams';

export function GoogleDriveImportPanel({ snapshot, onAction }: GoogleDriveImportPanelProps) {
  const currency = snapshot.settings.currencySymbol;

  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => getWorkspaceAccessToken());
  const [authBusy, setAuthBusy] = useState(false);

  // 2-step workflow: Step 1 Players -> Step 2 Teams
  const [step, setStep] = useState<ImportStep>('players');
  const [playersImportedDone, setPlayersImportedDone] = useState(false);
  const [teamsImportedDone, setTeamsImportedDone] = useState(false);

  // Drive + Sheets browser state
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [driveQuery, setDriveQuery] = useState('');
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<DriveFileItem | null>(null);
  const [sheetTabs, setSheetTabs] = useState<SpreadsheetTabInfo[]>([]);
  const [selectedTabTitle, setSelectedTabTitle] = useState<string>('');
  const [loadingFileData, setLoadingFileData] = useState(false);

  // Classroom state
  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [classroomBasePrice, setClassroomBasePrice] = useState('1500');
  const [loadingClassroom, setLoadingClassroom] = useState(false);

  // Parsed preview drafts
  const [playerDrafts, setPlayerDrafts] = useState<ImportedPlayerDraft[] | null>(null);
  const [teamDrafts, setTeamDrafts] = useState<ImportedTeamDraft[] | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [submittingImport, setSubmittingImport] = useState(false);

  // Feedback / Errors
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);

  // Firestore Cloud Archive state
  const [archives, setArchives] = useState<SavedAuctionArchiveSummary[]>([]);
  const [loadingArchives, setLoadingArchives] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [loadingArchiveId, setLoadingArchiveId] = useState<string | null>(null);
  const [confirmRestoreArchiveId, setConfirmRestoreArchiveId] = useState<string | null>(null);

  // Workspace Meet / Calendar / Chat coordination state
  const [meetSpace, setMeetSpace] = useState<CreatedMeetSpace | null>(null);
  const [busyMeet, setBusyMeet] = useState(false);

  const [calTitle, setCalTitle] = useState(`${snapshot.settings.tournamentName} — Live Session`);
  const [calDateTime, setCalDateTime] = useState(() => {
    const dt = new Date(Date.now() + 3600 * 1000);
    dt.setMinutes(0, 0, 0);
    const localIso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    return localIso;
  });
  const [calResult, setCalResult] = useState<CreatedCalendarEvent | null>(null);
  const [busyCal, setBusyCal] = useState(false);

  const [chatSpaces, setChatSpaces] = useState<ChatSpaceItem[]>([]);
  const [selectedSpace, setSelectedSpace] = useState('');
  const [chatMessage, setChatMessage] = useState(
    `🏏 ${snapshot.settings.tournamentName} is open! Sold: ${snapshot.players.filter((p) => p.status === 'sold').length}, Live Pool: ${snapshot.players.filter((p) => p.status === 'available').length}.`,
  );
  const [chatNeedsSetup, setChatNeedsSetup] = useState(false);
  const [busyChat, setBusyChat] = useState(false);

  const refreshArchives = useCallback(async (signedUser: User | null) => {
    if (!signedUser) {
      setArchives([]);
      return;
    }
    setLoadingArchives(true);
    try {
      const list = await listSavedAuctionArchives();
      setArchives(list);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Unable to list Firestore archives.');
    } finally {
      setLoadingArchives(false);
    }
  }, []);

  const lastAutoSavedFingerprintRef = useRef<string>('');
  const autoSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = subscribeToFirebaseAuth((u) => {
      setUser(u);
      setAccessToken(getWorkspaceAccessToken());
      void refreshArchives(u);
    });
    return unsub;
  }, [refreshArchives]);

  // Quota-safe auto-backup to a single Firestore doc (`live_backup`) when Google is connected.
  // Seeds initial fingerprint on sign-in so opening the panel after a server restart never overwrites
  // an existing cloud backup; triggers only after teams, players, or settings actually change.
  useEffect(() => {
    if (!user || !user.emailVerified) {
      lastAutoSavedFingerprintRef.current = '';
      return;
    }
    if (snapshot.teams.length === 0 || snapshot.players.length === 0) return;

    const fingerprint = computeSnapshotBackupFingerprint(snapshot);
    if (!lastAutoSavedFingerprintRef.current) {
      lastAutoSavedFingerprintRef.current = fingerprint;
      return;
    }
    if (fingerprint === lastAutoSavedFingerprintRef.current) return;

    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null;
      void saveAuctionArchiveToFirestore(snapshot, {
        archiveId: 'live_backup',
        tournamentNameOverride: `${snapshot.settings.tournamentName || 'ZBSM Auction'} (Auto-Backup)`,
      })
        .then(() => {
          lastAutoSavedFingerprintRef.current = fingerprint;
          void refreshArchives(firebaseAuth.currentUser);
        })
        .catch(() => {
          // Non-blocking background sync; manual Save Snapshot surfaces full error if needed
        });
    }, 3000);

    return () => {
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    };
  }, [user, snapshot, refreshArchives]);

  const handleWorkspaceAuthError = (err: unknown) => {
    setStatusSuccess(null);
    if (err instanceof WorkspaceAuthExpiredError) {
      clearWorkspaceAccessToken();
      setAccessToken(null);
      setStatusError(err.message);
      return;
    }
    setStatusError(err instanceof Error ? err.message : 'Google Workspace request failed.');
  };

  const handleDownloadSampleCsv = (target: ImportStep) => {
    const content = target === 'players' ? SAMPLE_CSV_TEMPLATE : SAMPLE_TEAM_CSV_TEMPLATE;
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = target === 'players' ? 'zbsm_players_template.csv' : 'zbsm_teams_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setStatusError(null);
    setStatusSuccess(null);
    try {
      const res = await signInWithGoogleWorkspace();
      setUser(res.user);
      setAccessToken(res.accessToken);
      await refreshArchives(res.user);
      setStatusSuccess(`Connected Google account (${res.user.email || 'Authorized'}).`);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogleWorkspace();
    setUser(null);
    setAccessToken(null);
    setDriveFiles([]);
    setSelectedFile(null);
    setCourses([]);
    setChatSpaces([]);
    setArchives([]);
    setStatusSuccess('Signed out of Google Workspace & Firebase.');
  };

  const ensureToken = async (): Promise<string | null> => {
    if (accessToken) return accessToken;
    await handleGoogleSignIn();
    return getWorkspaceAccessToken();
  };

  const handleLoadDriveFiles = async () => {
    setStatusError(null);
    const token = await ensureToken();
    if (!token) return;
    setLoadingDrive(true);
    try {
      const files = await listDriveImportFiles(token, driveQuery);
      setDriveFiles(files);
      if (files.length === 0) {
        setStatusSuccess('No Google Sheets, CSV, or JSON files matched your search.');
      }
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setLoadingDrive(false);
    }
  };

  const parseRawTextForCurrentStep = (rawText: string, fileName: string, targetStep: ImportStep) => {
    setWarnings([]);
    setStatusError(null);
    if (targetStep === 'players') {
      const parsed = parseRegistrationPayload(rawText, fileName);
      setPlayerDrafts(parsed.players);
      setTeamDrafts(null);
      setWarnings(parsed.warnings);
      setStatusSuccess(`Parsed ${parsed.players.length} player(s) from "${fileName}".`);
    } else {
      const parsed = parseTeamRegistrationPayload(rawText, fileName);
      setTeamDrafts(parsed.teams);
      setPlayerDrafts(null);
      setWarnings(parsed.warnings);
      setStatusSuccess(`Parsed ${parsed.teams.length} team(s) from "${fileName}".`);
    }
  };

  const handleSelectDriveFile = async (file: DriveFileItem, overrideStep?: ImportStep) => {
    const activeStep = overrideStep ?? step;
    setSelectedFile(file);
    setSheetTabs([]);
    setSelectedTabTitle('');
    setPlayerDrafts(null);
    setTeamDrafts(null);
    setStatusError(null);
    setStatusSuccess(null);

    const token = await ensureToken();
    if (!token) return;
    setLoadingFileData(true);
    try {
      if (isGoogleSpreadsheetMime(file.mimeType)) {
        const meta = await fetchSpreadsheetTabs(token, file.id);
        setSheetTabs(meta.tabs);
        if (meta.tabs.length > 0) {
          const firstTab = meta.tabs[0].title;
          setSelectedTabTitle(firstTab);
          const csv = await fetchSpreadsheetTabAsCsv(token, file.id, firstTab);
          parseRawTextForCurrentStep(csv, `${file.name} - ${firstTab}.csv`, activeStep);
        } else {
          setStatusError('This Google Spreadsheet has no readable sheet tabs.');
        }
      } else {
        const text = await fetchDriveRawFileText(token, file);
        parseRawTextForCurrentStep(text, file.name, activeStep);
      }
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setLoadingFileData(false);
    }
  };

  const handleSwitchSheetTab = async (tabTitle: string) => {
    if (!selectedFile) return;
    setSelectedTabTitle(tabTitle);
    const token = await ensureToken();
    if (!token) return;
    setLoadingFileData(true);
    try {
      const csv = await fetchSpreadsheetTabAsCsv(token, selectedFile.id, tabTitle);
      parseRawTextForCurrentStep(csv, `${selectedFile.name} - ${tabTitle}.csv`, step);
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setLoadingFileData(false);
    }
  };

  const handleOpenPicker = async () => {
    setStatusError(null);
    const token = await ensureToken();
    if (!token) return;
    try {
      const picked = await openGoogleDrivePicker(token);
      if (picked) {
        await handleSelectDriveFile(picked);
      }
    } catch (err) {
      handleWorkspaceAuthError(err);
    }
  };

  const handleFetchClassroomCourses = async () => {
    setStatusError(null);
    const token = await ensureToken();
    if (!token) return;
    setLoadingClassroom(true);
    try {
      const list = await listClassroomCourses(token);
      setCourses(list);
      if (list.length > 0) {
        setSelectedCourseId(list[0].id);
      } else {
        setStatusSuccess('No active Google Classroom courses found for this account.');
      }
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setLoadingClassroom(false);
    }
  };

  const handleImportClassroomStudents = async () => {
    const course = courses.find((c) => c.id === selectedCourseId);
    if (!course) return;
    const token = await ensureToken();
    if (!token) return;
    setLoadingClassroom(true);
    setStatusError(null);
    try {
      const baseNum = Math.max(0, Math.round(Number(classroomBasePrice) || 1500));
      const drafts = await importClassroomRosterAsPlayers(token, course, baseNum);
      if (drafts.length === 0) {
        setStatusError(`No student records found in Classroom course "${course.name}".`);
      } else {
        setStep('players');
        setPlayerDrafts(drafts);
        setTeamDrafts(null);
        setWarnings([]);
        setStatusSuccess(`Loaded ${drafts.length} student player(s) from "${course.name}".`);
      }
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setLoadingClassroom(false);
    }
  };

  const handleConfirmStepImport = async () => {
    setSubmittingImport(true);
    setStatusError(null);
    try {
      if (step === 'players' && playerDrafts && playerDrafts.length > 0) {
        const ok = await onAction('players:import', {
          players: playerDrafts,
          mode: importMode,
        });
        if (ok) {
          setPlayersImportedDone(true);
          setStatusSuccess(
            `Imported ${playerDrafts.length} player(s) into the auction roster. Advancing to Step 2: Import Teams.`,
          );
          setPlayerDrafts(null);
          setSelectedFile(null);
          setSheetTabs([]);
          setImportMode('merge');
          setStep('teams');
        }
      } else if (step === 'teams' && teamDrafts && teamDrafts.length > 0) {
        const ok = await onAction('teams:import', {
          teams: teamDrafts,
          mode: importMode,
        });
        if (ok) {
          setTeamsImportedDone(true);
          setStatusSuccess(`Imported ${teamDrafts.length} team franchise(s) into the auction.`);
          setTeamDrafts(null);
          setSelectedFile(null);
          setSheetTabs([]);
        }
      }
    } finally {
      setSubmittingImport(false);
    }
  };

  const handleSaveToFirestore = async () => {
    setSavingCloud(true);
    setStatusError(null);
    setStatusSuccess(null);
    try {
      if (!firebaseAuth.currentUser) {
        await handleGoogleSignIn();
      }
      const saved = await saveAuctionArchiveToFirestore(snapshot);
      await refreshArchives(firebaseAuth.currentUser);
      setStatusSuccess(
        `Saved "${saved.tournamentName}" (${saved.totalTeams} teams, ${saved.totalPlayers} players) to Firebase Cloud Firestore.`,
      );
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to save archive to Firestore.');
    } finally {
      setSavingCloud(false);
    }
  };

  const handleLoadArchive = async (archive: SavedAuctionArchiveSummary) => {
    setLoadingArchiveId(archive.id);
    setConfirmRestoreArchiveId(null);
    setStatusError(null);
    setStatusSuccess(null);
    try {
      const { players, teams } = await loadSavedAuctionArchivePayload(archive.id);
      if (teams.length < 2 || players.length === 0) {
        setStatusError('This archive does not contain enough teams or players to restore.');
        return;
      }
      const ok = await onAction('auction:restore_archive', { teams, players });
      if (ok) {
        const soldCount = players.filter((p) => p.status === 'sold').length;
        setStatusSuccess(
          `Restored "${archive.tournamentName}" (${teams.length} teams, ${players.length} players, ${soldCount} sold) from Cloud Firestore.`,
        );
      }
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to restore archive.');
    } finally {
      setLoadingArchiveId(null);
    }
  };

  const handleCreateMeet = async () => {
    setBusyMeet(true);
    setStatusError(null);
    try {
      const token = await ensureToken();
      if (!token) return;
      const space = await createAuctionMeetSpace(token);
      setMeetSpace(space);
      setStatusSuccess('Google Meet live room created.');
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setBusyMeet(false);
    }
  };

  const handleCreateCalendarEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyCal(true);
    setStatusError(null);
    try {
      const token = await ensureToken();
      if (!token) return;
      const start = new Date(calDateTime);
      const end = new Date(start.getTime() + 2 * 3600 * 1000);
      const created = await createAuctionCalendarEvent(token, {
        summary: calTitle.trim() || snapshot.settings.tournamentName,
        description: `ZBSM Live Player Auction · ${snapshot.teams.length} Teams · ${snapshot.players.length} Players${meetSpace ? `\nMeet Link: ${meetSpace.meetingUri}` : ''}`,
        startIso: start.toISOString(),
        endIso: end.toISOString(),
        location: meetSpace?.meetingUri || undefined,
      });
      setCalResult(created);
      setStatusSuccess(`Scheduled "${created.summary}" on Google Calendar.`);
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setBusyCal(false);
    }
  };

  const handleLoadChatSpaces = async () => {
    setBusyChat(true);
    setStatusError(null);
    setChatNeedsSetup(false);
    try {
      const token = await ensureToken();
      if (!token) return;
      const spaces = await listChatSpaces(token);
      setChatSpaces(spaces);
      if (spaces.length > 0) {
        setSelectedSpace(spaces[0].name);
      } else {
        setStatusSuccess('No Google Chat spaces available for your account.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('Google Chat app not found')) {
        setChatNeedsSetup(true);
      }
      handleWorkspaceAuthError(err);
    } finally {
      setBusyChat(false);
    }
  };

  const handleSendChatAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSpace || !chatMessage.trim()) return;
    setBusyChat(true);
    setStatusError(null);
    try {
      const token = await ensureToken();
      if (!token) return;
      await postAuctionChatMessage(token, selectedSpace, chatMessage.trim());
      setStatusSuccess('Posted auction update to Google Chat space.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('Google Chat app not found')) {
        setChatNeedsSetup(true);
      }
      handleWorkspaceAuthError(err);
    } finally {
      setBusyChat(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Auth & Cloud Connection Header */}
      <section className="bg-[#111622] border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-display font-bold text-white">
              Google Drive, Workspace &amp; Cloud Firestore Sync
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            Import Player rosters first, then Team lists directly from Google Drive, Sheets, Picker,
            or Classroom, and back up snapshots to Firebase Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {user ? (
            <>
              <div className="text-right">
                <p className="text-xs font-semibold text-emerald-400">
                  {accessToken ? 'Google Connected' : 'Firebase Connected (Drive Re-auth Optional)'}
                </p>
                <p className="text-xs text-slate-300 font-mono">{user.email}</p>
              </div>
              {!accessToken && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleGoogleSignIn()}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap"
                >
                  Authorize Drive &amp; Workspace
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleGoogleSignOut()}
                className="px-3 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs text-slate-300 flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignIn()}
              className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              {authBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </section>

      {statusError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200 flex items-center justify-between gap-4"
        >
          <span>{statusError}</span>
          <button
            type="button"
            onClick={() => setStatusError(null)}
            className="text-red-300 underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {statusSuccess && (
        <div className="px-4 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{statusSuccess}</span>
        </div>
      )}

      {chatNeedsSetup && (
        <div className="px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
          <p className="font-semibold">Google Chat App Setup Required</p>
          <p>
            Google Chat requires a Business or Enterprise Workspace account and a configured Chat
            App in Google Cloud Console before messages can be posted.
          </p>
          <a
            href={CHAT_APP_CONSOLE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-amber-300 underline font-medium"
          >
            Open Google Chat Configuration in Cloud Console
          </a>
        </div>
      )}

      {/* 2-Step Guided Google Drive Importer (Players -> Teams) */}
      <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStep('players');
                setTeamDrafts(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                step === 'players'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#090C12] border border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              <span>1. প্লেয়ার তথ্য (Players)</span>
              {playersImportedDone && <Check className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('teams');
                setPlayerDrafts(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                step === 'teams'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#090C12] border border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              <span>2. টিম তথ্য (Teams)</span>
              {teamsImportedDone && <Check className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleOpenPicker()}
              className="px-3.5 py-2 rounded-lg bg-[#090C12] border border-amber-400/40 hover:border-amber-400 text-xs font-semibold text-amber-300 flex items-center gap-1.5 whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Google Picker</span>
            </button>
            <button
              type="button"
              disabled={loadingDrive}
              onClick={() => void handleLoadDriveFiles()}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              {loadingDrive ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>Browse My Drive</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Drive Search + File List + Classroom */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={
                    step === 'players'
                      ? 'Search Drive files for players...'
                      : 'Search Drive files for teams...'
                  }
                  value={driveQuery}
                  onChange={(e) => setDriveQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleLoadDriveFiles();
                  }}
                  className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#090C12] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleLoadDriveFiles()}
                className="h-9 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-semibold"
              >
                Find
              </button>
            </div>

            {driveFiles.length > 0 ? (
              <div className="max-h-60 overflow-y-auto divide-y divide-white/10 border border-white/10 rounded-lg bg-[#090C12]">
                {driveFiles.map((file) => {
                  const isSheet = isGoogleSpreadsheetMime(file.mimeType);
                  const isSelected = selectedFile?.id === file.id;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => void handleSelectDriveFile(file)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-white/[0.04] transition-colors ${
                        isSelected ? 'bg-amber-500/10' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileSpreadsheet
                          className={`w-4 h-4 shrink-0 ${
                            isSheet ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate">{file.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {isSheet ? 'Google Sheet' : 'CSV / JSON'}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] text-amber-400 font-semibold shrink-0">
                        Load
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-[#090C12] border border-white/10 text-xs text-slate-400 text-center">
                Click <strong className="text-slate-200">Browse My Drive</strong> or{' '}
                <strong className="text-amber-300">Google Picker</strong> to select your{' '}
                {step === 'players' ? 'Players Sheet/CSV/JSON' : 'Teams Sheet/CSV/JSON'}.
              </div>
            )}

            {/* Google Sheet Tab Picker */}
            {sheetTabs.length > 0 && selectedFile && (
              <div className="p-3 rounded-lg bg-[#090C12] border border-emerald-500/30 space-y-2">
                <label className="block text-xs font-semibold text-emerald-300">
                  Sheet Tab in "{selectedFile.name}"
                </label>
                <select
                  value={selectedTabTitle}
                  onChange={(e) => void handleSwitchSheetTab(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                >
                  {sheetTabs.map((t) => (
                    <option key={t.sheetId} value={t.title}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Google Classroom Quick Import for Step 1 Players */}
            {step === 'players' && (
              <div className="p-3.5 rounded-lg bg-[#090C12] border border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-semibold text-white">
                      Google Classroom Roster Import
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={loadingClassroom}
                    onClick={() => void handleFetchClassroomCourses()}
                    className="text-xs text-amber-400 hover:text-amber-300 underline"
                  >
                    {loadingClassroom ? 'Loading...' : 'Load Courses'}
                  </button>
                </div>

                {courses.length > 0 && (
                  <div className="space-y-2">
                    <select
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs text-white"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {c.section ? ` (${c.section})` : ''}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={classroomBasePrice}
                        onChange={(e) => setClassroomBasePrice(e.target.value)}
                        placeholder="Default Base Price"
                        className="w-32 h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs font-mono text-white"
                      />
                      <button
                        type="button"
                        disabled={loadingClassroom}
                        onClick={() => void handleImportClassroomStudents()}
                        className="flex-1 h-9 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold"
                      >
                        Import Students as Players
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Live Preview & Confirm Import */}
          <div className="lg:col-span-7 bg-[#090C12] border border-white/10 rounded-xl p-4 flex flex-col justify-between">
            {loadingFileData ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                <span>Reading file from Google Drive...</span>
              </div>
            ) : step === 'players' && playerDrafts ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white">
                    Step 1 Preview ·{' '}
                    <span className="font-mono text-amber-400">{playerDrafts.length}</span> Players
                  </p>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111622] border border-white/10">
                    {(['merge', 'replace'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setImportMode(m)}
                        className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
                          importMode === m
                            ? m === 'replace'
                              ? 'bg-red-500 text-white'
                              : 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {m === 'merge' ? 'Merge New' : 'Replace All'}
                      </button>
                    ))}
                  </div>
                </div>

                {warnings.length > 0 && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
                    {warnings.slice(0, 3).join(' ')}
                  </p>
                )}

                <div className="max-h-64 overflow-y-auto divide-y divide-white/10 border border-white/10 rounded-lg">
                  {playerDrafts.map((p, i) => (
                    <div key={`${p.name}-${i}`} className="px-3.5 py-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">{p.name}</p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {p.batch} · {p.category}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-amber-400 shrink-0">
                        {formatCurrency(p.basePrice, currency)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={submittingImport}
                    onClick={() => void handleConfirmStepImport()}
                    className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    <span>
                      {submittingImport
                        ? 'Importing...'
                        : `Import ${playerDrafts.length} Players & Continue →`}
                    </span>
                  </button>
                </div>
              </div>
            ) : step === 'teams' && teamDrafts ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white">
                    Step 2 Preview ·{' '}
                    <span className="font-mono text-amber-400">{teamDrafts.length}</span> Teams
                  </p>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111622] border border-white/10">
                    {(['merge', 'replace'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setImportMode(m)}
                        className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
                          importMode === m
                            ? m === 'replace'
                              ? 'bg-red-500 text-white'
                              : 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {m === 'merge' ? 'Merge New' : 'Replace Teams'}
                      </button>
                    ))}
                  </div>
                </div>

                {warnings.length > 0 && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
                    {warnings.slice(0, 3).join(' ')}
                  </p>
                )}

                <div className="max-h-64 overflow-y-auto divide-y divide-white/10 border border-white/10 rounded-lg">
                  {teamDrafts.map((t, i) => (
                    <div key={`${t.name}-${i}`} className="px-3.5 py-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamBadge team={t} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {t.name} ({t.shortCode})
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            Max {t.maxSquadSize} · PIN: {t.managerPin || 'Auto'}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-emerald-400 shrink-0">
                        {formatCurrency(t.purseTotal, currency)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={submittingImport}
                    onClick={() => void handleConfirmStepImport()}
                    className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs"
                  >
                    {submittingImport
                      ? 'Saving Teams...'
                      : `Confirm Team Import (${teamDrafts.length})`}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-14 text-center space-y-3">
                <FileSpreadsheet className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-medium text-slate-300">
                  {step === 'players'
                    ? 'Step 1: Select a Player Sheet / CSV / JSON from Drive'
                    : 'Step 2: Select a Team Sheet / CSV / JSON from Drive'}
                </p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {step === 'players'
                    ? 'Required columns: name, batch, category, basePrice (optional: photo, jerseyNumber).'
                    : 'Required columns: name (or teamName), shortCode, purseTotal, maxSquadSize.'}
                </p>
                <button
                  type="button"
                  onClick={() => handleDownloadSampleCsv(step)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 text-xs text-slate-200 hover:text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    Download Sample {step === 'players' ? 'Players' : 'Teams'} CSV Template
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Cloud Firestore Snapshots & Workspace Coordination */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Firebase Firestore Archives */}
        <section className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-display font-bold text-white">
                Firebase Cloud Archives
              </h4>
              <p className="text-xs text-slate-400">
                Save or restore complete auction rosters, teams, and sold results across devices.
              </p>
            </div>
            <button
              type="button"
              disabled={savingCloud}
              onClick={() => void handleSaveToFirestore()}
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              {savingCloud ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CloudUpload className="w-3.5 h-3.5" />
              )}
              <span>Save Snapshot</span>
            </button>
          </div>

          {!user ? (
            <p className="text-xs text-slate-400 py-6 text-center bg-[#090C12] rounded-lg border border-white/10">
              Sign in with Google above to view and save cloud auction archives.
            </p>
          ) : loadingArchives ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              <span>Loading cloud archives...</span>
            </div>
          ) : archives.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center bg-[#090C12] rounded-lg border border-white/10">
              No saved cloud snapshots yet. Click Save Snapshot to store the current state.
            </p>
          ) : (
            <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[#090C12]">
              {archives.map((arc) => {
                const isConfirming = confirmRestoreArchiveId === arc.id;
                return (
                  <div key={arc.id} className="p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {arc.tournamentName}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {arc.totalTeams} teams · {arc.soldPlayers}/{arc.totalPlayers} sold ·{' '}
                          {arc.updatedAtLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={loadingArchiveId === arc.id}
                          onClick={() =>
                            isConfirming
                              ? void handleLoadArchive(arc)
                              : setConfirmRestoreArchiveId(arc.id)
                          }
                          className={`px-2.5 py-1.5 rounded-md text-xs flex items-center gap-1 transition-colors ${
                            isConfirming
                              ? 'bg-red-600 hover:bg-red-500 text-white font-semibold'
                              : 'bg-slate-800 hover:bg-slate-700 text-white'
                          }`}
                        >
                          <CloudDownload
                            className={`w-3.5 h-3.5 ${isConfirming ? 'text-white' : 'text-amber-400'}`}
                          />
                          <span>
                            {loadingArchiveId === arc.id
                              ? 'Restoring...'
                              : isConfirming
                                ? 'Confirm Restore'
                                : 'Restore'}
                          </span>
                        </button>
                        {isConfirming ? (
                          <button
                            type="button"
                            onClick={() => setConfirmRestoreArchiveId(null)}
                            className="px-2 py-1.5 rounded-md border border-white/15 text-xs text-slate-300 hover:text-white"
                          >
                            Cancel
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete archive ${arc.tournamentName}`}
                            onClick={() =>
                              void deleteSavedAuctionArchive(arc.id).then(() =>
                                refreshArchives(user),
                              )
                            }
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    {isConfirming && (
                      <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-md px-2.5 py-1.5">
                        This replaces the current live roster and teams with this cloud snapshot
                        ({arc.soldPlayers}/{arc.totalPlayers} sold results preserved).
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Google Meet, Calendar & Chat Coordination */}
        <section className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-5 space-y-5">
          <div>
            <h4 className="text-sm font-display font-bold text-white">
              Broadcast Room Coordination (Meet, Calendar &amp; Chat)
            </h4>
            <p className="text-xs text-slate-400">
              Create a live manager huddle, add the auction session to Calendar, or post live updates.
            </p>
          </div>

          {/* Google Meet */}
          <div className="p-3.5 rounded-lg bg-[#090C12] border border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-emerald-400" />
                <span>Google Meet Auction Briefing Room</span>
              </p>
              {meetSpace ? (
                <a
                  href={meetSpace.meetingUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-amber-400 underline font-mono break-all"
                >
                  {meetSpace.meetingUri}
                </a>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Instant room link for team captains &amp; organizers
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={busyMeet}
              onClick={() => void handleCreateMeet()}
              className="px-3 py-1.5 rounded-md bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-xs font-semibold whitespace-nowrap"
            >
              {busyMeet ? 'Creating...' : meetSpace ? 'New Meet Link' : 'Create Meet Room'}
            </button>
          </div>

          {/* Google Calendar */}
          <form
            onSubmit={handleCreateCalendarEvent}
            className="p-3.5 rounded-lg bg-[#090C12] border border-white/10 space-y-2.5"
          >
            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Schedule Auction on Google Calendar</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={calTitle}
                onChange={(e) => setCalTitle(e.target.value)}
                className="h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs text-white"
              />
              <input
                type="datetime-local"
                required
                value={calDateTime}
                onChange={(e) => setCalDateTime(e.target.value)}
                className="h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs font-mono text-white"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              {calResult?.htmlLink ? (
                <a
                  href={calResult.htmlLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-emerald-400 underline"
                >
                  Open Scheduled Event →
                </a>
              ) : (
                <span className="text-[11px] text-slate-500">Creates a 2-hour primary calendar event</span>
              )}
              <button
                type="submit"
                disabled={busyCal}
                className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
              >
                {busyCal ? 'Scheduling...' : 'Add to Calendar'}
              </button>
            </div>
          </form>

          {/* Google Chat */}
          <form
            onSubmit={handleSendChatAnnouncement}
            className="p-3.5 rounded-lg bg-[#090C12] border border-white/10 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                <span>Post Live Update to Google Chat</span>
              </p>
              <button
                type="button"
                disabled={busyChat}
                onClick={() => void handleLoadChatSpaces()}
                className="text-xs text-amber-400 hover:text-amber-300 underline"
              >
                Load Spaces
              </button>
            </div>
            {chatSpaces.length > 0 && (
              <select
                value={selectedSpace}
                onChange={(e) => setSelectedSpace(e.target.value)}
                className="w-full h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs text-white"
              >
                {chatSpaces.map((sp) => (
                  <option key={sp.name} value={sp.name}>
                    {sp.displayName || sp.name}
                  </option>
                ))}
              </select>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                placeholder="Write auction update..."
                className="flex-1 h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs text-white"
              />
              <button
                type="submit"
                disabled={busyChat || !selectedSpace}
                className="px-3 h-9 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-semibold whitespace-nowrap"
              >
                Send
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
