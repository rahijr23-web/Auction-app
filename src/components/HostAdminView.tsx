import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Cloud,
  Copy,
  Dices,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  Gavel,
  IdCard,
  ImageDown,
  KeyRound,
  Lock,
  Palette,
  LogOut,
  Maximize2,
  Pause,
  Pencil,
  Phone,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  Trophy,
  Undo2,
  Unlock,
  Upload,
  Users,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  computeMaxBidForTeam,
  formatCurrency,
  getTeamSquadCount,
  type AuctionSnapshot,
  type PlayerProfile,
  type Team,
} from '../types/auction';
import { Auction3DShowcase } from './Auction3DShowcase';
import { AudioTranscribePanel } from './AudioTranscribePanel';
import { GoogleDriveImportPanel } from './GoogleDriveImportPanel';
import { LeagueBrandingPanel } from './LeagueBrandingPanel';
import { OfficialSquadCardModal } from './OfficialSquadCardModal';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerCardDownloadPanel } from './PlayerCardDownloadPanel';
import { PlayerImporterPanel } from './PlayerImporterPanel';
import { PostAuctionExportPanel } from './PostAuctionExportPanel';
import { TeamBadge } from './TeamBadge';
import { ThreeDotMenu } from './ThreeDotMenu';
import type { ImportedPlayerDraft } from '../utils/playerImporter';
import { saveStoredLeagueBranding } from '../utils/branding';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { exportAllRegisteredPlayersPdf } from '../utils/registrationPdfExporter';
import { playAuctionSound } from '../utils/soundEffects';

interface HostAdminViewProps {
  snapshot: AuctionSnapshot;
  connectionState: string;
  errorMessage: string | null;
  authToken?: string;
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
  onLogout: () => void;
  onClearError: () => void;
  onOpenRegistrationPortal?: () => void;
}

type HostTab = 'stage' | 'roster' | 'cards' | 'teams' | 'branding' | 'drive' | 'studio' | 'export' | 'pins';

const TEAM_COLOR_PRESETS = ['#EAB308', '#3B82F6', '#10B981', '#F43F5E', '#8B5CF6', '#F97316', '#06B6D4'];

export function HostAdminView({
  snapshot,
  connectionState,
  errorMessage,
  authToken,
  onAction,
  onLogout,
  onClearError,
  onOpenRegistrationPortal,
}: HostAdminViewProps) {
  const [activeTab, setActiveTab] = useState<HostTab>('stage');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pool' | 'available' | 'sold' | 'unsold'>('all');

  // Player Registration state
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerBatch, setNewPlayerBatch] = useState("Batch '20");
  const [newPlayerCategory, setNewPlayerCategory] = useState('All-Rounder');
  const [newPlayerBasePrice, setNewPlayerBasePrice] = useState('2000');
  const [newPlayerPhoto, setNewPlayerPhoto] = useState('');
  const [newPlayerAutoApprove, setNewPlayerAutoApprove] = useState(true);

  // Team Registration / Add Team Form state
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState('');
  const [teamShort, setTeamShort] = useState('');
  const [teamColor, setTeamColor] = useState(TEAM_COLOR_PRESETS[0]);
  const [teamLogo, setTeamLogo] = useState('');
  const [teamPurse, setTeamPurse] = useState('50000');
  const [teamMaxSquad, setTeamMaxSquad] = useState('15');
  const [teamPin, setTeamPin] = useState('');
  const [savingTeam, setSavingTeam] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // PIN & Settings Form state
  const [hostPinDraft, setHostPinDraft] = useState(snapshot.pins?.hostPin ?? '2026');
  const [stagePinDraft, setStagePinDraft] = useState(snapshot.pins?.stagePin ?? '8888');
  const [viewerPinDraft, setViewerPinDraft] = useState(snapshot.pins?.viewerPin ?? '1111');
  const [tournamentDraft, setTournamentDraft] = useState(snapshot.settings.tournamentName);
  const [timerDraft, setTimerDraft] = useState(String(snapshot.settings.defaultTimerSeconds));
  const [currencyDraft, setCurrencyDraft] = useState(snapshot.settings.currencySymbol);
  const [incrementsDraft, setIncrementsDraft] = useState(snapshot.settings.bidIncrements.join(', '));
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hidePrivateInfo, setHidePrivateInfo] = useState(true);
  const [queueBatchFilter, setQueueBatchFilter] = useState('all');
  const [queueCategoryFilter, setQueueCategoryFilter] = useState('all');
  const [selectedIncrement, setSelectedIncrement] = useState<number>(
    snapshot.settings.bidIncrements[0] || 500,
  );
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinPreviewPlayer, setSpinPreviewPlayer] = useState<PlayerProfile | null>(null);
  const [bidResetDraft, setBidResetDraft] = useState(
    String(snapshot.settings.bidResetSeconds ?? 12),
  );
  const [editingStepsInline, setEditingStepsInline] = useState(false);
  const [inlineStepsText, setInlineStepsText] = useState(
    snapshot.settings.bidIncrements.join(', '),
  );
  const [previewTeamCardId, setPreviewTeamCardId] = useState<string | null>(null);
  const [copiedRegLink, setCopiedRegLink] = useState(false);
  const [exportingRosterPdf, setExportingRosterPdf] = useState(false);

  const registrationShareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?register=1` : '/?register=1';

  const handleCopyRegistrationLink = async () => {
    try {
      await navigator.clipboard.writeText(registrationShareUrl);
      setCopiedRegLink(true);
      setSavedFeedback('Registration portal link copied to clipboard.');
      window.setTimeout(() => {
        setCopiedRegLink(false);
        setSavedFeedback(null);
      }, 2500);
    } catch {
      setSavedFeedback('Select and copy the registration URL shown in Roster & Import.');
      window.setTimeout(() => setSavedFeedback(null), 3000);
    }
  };

  const handleExportAllPlayersPdf = async () => {
    if (exportingRosterPdf || snapshot.players.length === 0) return;
    setExportingRosterPdf(true);
    setUploadError(null);
    try {
      await exportAllRegisteredPlayersPdf(
        snapshot.players,
        snapshot.settings.tournamentName,
        snapshot.settings.currencySymbol,
      );
      setSavedFeedback('Exported All Registered Players A4 PDF sheet.');
      window.setTimeout(() => setSavedFeedback(null), 3000);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to export registered players PDF.',
      );
    } finally {
      setExportingRosterPdf(false);
    }
  };

  const { settings, teams, players, auction, presence, activityLog } = snapshot;
  const currency = settings.currencySymbol;

  const prevBidIdRef = useRef<string | undefined>(auction.bids[0]?.id);
  const prevStatusRef = useRef(auction.status);

  useEffect(() => {
    const topBidId = auction.bids[0]?.id;
    if (topBidId && topBidId !== prevBidIdRef.current) {
      playAuctionSound('bid', soundEnabled);
    }
    prevBidIdRef.current = topBidId;
  }, [auction.bids, soundEnabled]);

  useEffect(() => {
    if (auction.status !== prevStatusRef.current) {
      if (auction.status === 'sold_stamp') playAuctionSound('sold', soundEnabled);
      else if (auction.status === 'unsold_stamp') playAuctionSound('unsold', soundEnabled);
      prevStatusRef.current = auction.status;
    }
  }, [auction.status, soundEnabled]);

  useEffect(() => {
    if (auction.status === 'bidding' && auction.timerSeconds > 0 && auction.timerSeconds <= 5) {
      playAuctionSound('tick', soundEnabled);
    }
  }, [auction.status, auction.timerSeconds, soundEnabled]);

  useEffect(() => {
    setTournamentDraft(settings.tournamentName);
    setTimerDraft(String(settings.defaultTimerSeconds));
    setBidResetDraft(String(settings.bidResetSeconds ?? 12));
    setCurrencyDraft(settings.currencySymbol);
    const joined = settings.bidIncrements.join(', ');
    setIncrementsDraft(joined);
    setInlineStepsText(joined);
  }, [
    settings.tournamentName,
    settings.defaultTimerSeconds,
    settings.bidResetSeconds,
    settings.currencySymbol,
    settings.bidIncrements,
  ]);

  const activeIncrement = settings.bidIncrements.includes(selectedIncrement)
    ? selectedIncrement
    : settings.bidIncrements[0] || 500;

  const currentPlayer = useMemo(
    () => players.find((p) => p.id === auction.currentPlayerId) ?? null,
    [players, auction.currentPlayerId],
  );
  const leadingTeam = useMemo(
    () => teams.find((t) => t.id === auction.highestBidderTeamId) ?? null,
    [teams, auction.highestBidderTeamId],
  );

  const availableQueue = useMemo(
    () => players.filter((p) => p.status === 'available'),
    [players],
  );

  const availableBatches = useMemo(
    () => Array.from(new Set(availableQueue.map((p) => p.batch))).sort(),
    [availableQueue],
  );
  const availableCategories = useMemo(
    () => Array.from(new Set(availableQueue.map((p) => p.category))).sort(),
    [availableQueue],
  );

  const filteredQueue = useMemo(() => {
    return availableQueue.filter((p) => {
      if (queueBatchFilter !== 'all' && p.batch !== queueBatchFilter) return false;
      if (queueCategoryFilter !== 'all' && p.category !== queueCategoryFilter) return false;
      return true;
    });
  }, [availableQueue, queueBatchFilter, queueCategoryFilter]);

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return players.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.batch.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.mobileNumber && p.mobileNumber.toLowerCase().includes(q)) ||
        (p.registrationCode && p.registrationCode.toLowerCase().includes(q)) ||
        (p.jerseyName && p.jerseyName.toLowerCase().includes(q)) ||
        (p.jerseyNumber && p.jerseyNumber.toLowerCase().includes(q))
      );
    });
  }, [players, searchQuery, statusFilter]);

  const nextMinBid = currentPlayer
    ? auction.highestBidderTeamId
      ? auction.currentBid + activeIncrement
      : currentPlayer.basePrice
    : 0;

  const handleFloorBid = async (team: Team, increment?: number) => {
    if (!currentPlayer) return;
    const amount =
      auction.highestBidderTeamId === null
        ? currentPlayer.basePrice
        : auction.currentBid + (increment ?? activeIncrement);
    await onAction('bid:place', { teamId: team.id, amount });
  };

  const handleRandomSpin = () => {
    if (isSpinning || filteredQueue.length === 0) return;
    setIsSpinning(true);
    let step = 0;
    const totalSteps = 10;
    const intervalId = window.setInterval(() => {
      const pick = filteredQueue[Math.floor(Math.random() * filteredQueue.length)];
      setSpinPreviewPlayer(pick);
      playAuctionSound('spin', soundEnabled);
      step += 1;
      if (step >= totalSteps) {
        window.clearInterval(intervalId);
        setIsSpinning(false);
        setSpinPreviewPlayer(null);
        void onAction('auction:spin_random', {
          batch: queueBatchFilter,
          category: queueCategoryFilter,
        });
      }
    }, 95);
  };

  const handleImportPlayers = async (
    imported: ImportedPlayerDraft[],
    mode: 'merge' | 'replace',
  ): Promise<boolean> => {
    return onAction('players:import', { players: imported, mode });
  };

  const handleAddSinglePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    setUploadError(null);
    const ok = await onAction('players:add', {
      name: newPlayerName.trim(),
      batch: newPlayerBatch.trim(),
      category: newPlayerCategory.trim(),
      basePrice: Number(newPlayerBasePrice) || 1000,
      photo: newPlayerPhoto.trim(),
      status: newPlayerAutoApprove ? 'available' : 'pool',
    });
    if (ok) {
      setNewPlayerName('');
      setNewPlayerPhoto('');
      setSavedFeedback(
        newPlayerAutoApprove
          ? 'Player added directly to live auction pool.'
          : 'Player registered with pending status—toggle approval to enter live pool.',
      );
      window.setTimeout(() => setSavedFeedback(null), 3000);
    }
  };

  const loadTeamIntoForm = (team: Team) => {
    setEditingTeamId(team.id);
    setTeamName(team.name);
    setTeamShort(team.shortCode);
    setTeamColor(team.color);
    setTeamLogo(team.logo || '');
    setTeamPurse(String(team.purseTotal));
    setTeamMaxSquad(String(team.maxSquadSize));
    setTeamPin(team.managerPin || '');
  };

  const resetTeamForm = () => {
    setEditingTeamId(null);
    setTeamName('');
    setTeamShort('');
    setTeamColor(TEAM_COLOR_PRESETS[teams.length % TEAM_COLOR_PRESETS.length]);
    setTeamLogo('');
    setTeamPurse('50000');
    setTeamMaxSquad('15');
    setTeamPin('');
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingTeam) return;
    setUploadError(null);
    setSavingTeam(true);
    const savedTeamName = teamName.trim();
    const wasEditing = Boolean(editingTeamId);
    try {
      const ok = await onAction('teams:upsert', {
        id: editingTeamId || undefined,
        name: savedTeamName,
        shortCode: teamShort,
        color: teamColor,
        logo: teamLogo.trim(),
        purseTotal: Number(teamPurse) || 50000,
        maxSquadSize: Number(teamMaxSquad) || 15,
        managerPin: teamPin.trim(),
      });
      if (ok) {
        resetTeamForm();
        setSavedFeedback(
          wasEditing
            ? `Updated team "${savedTeamName}".`
            : `Registered team "${savedTeamName}".`,
        );
        window.setTimeout(() => setSavedFeedback(null), 3000);
      }
    } finally {
      setSavingTeam(false);
    }
  };

  const handlePlayerPhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 320);
      setNewPlayerPhoto(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process photo.');
    }
    e.target.value = '';
  };

  const handleTeamLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 256);
      setTeamLogo(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process team logo.');
    }
    e.target.value = '';
  };

  const handleSavePins = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onAction('pins:update', {
      hostPin: hostPinDraft,
      stagePin: stagePinDraft,
      viewerPin: viewerPinDraft,
    });
    if (ok) {
      setSavedFeedback('Role PIN codes updated.');
      window.setTimeout(() => setSavedFeedback(null), 3000);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedIncrements = incrementsDraft
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    const ok = await onAction('settings:update', {
      tournamentName: tournamentDraft,
      defaultTimerSeconds: Number(timerDraft) || 25,
      bidResetSeconds: Number(bidResetDraft) || 12,
      currencySymbol: currencyDraft,
      bidIncrements: parsedIncrements.length > 0 ? parsedIncrements : [500, 1000, 2000],
    });
    if (ok) {
      setSavedFeedback('Auction settings saved.');
      window.setTimeout(() => setSavedFeedback(null), 3000);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const pendingCount = players.filter((p) => p.status === 'pool').length;
  const soldCount = players.filter((p) => p.status === 'sold').length;
  const unsoldCount = players.filter((p) => p.status === 'unsold').length;

  useEffect(() => {
    saveStoredLeagueBranding({
      leagueName: settings.tournamentName || 'ZBSM ELITE CUP 2026',
      leagueLogo: settings.leagueLogo || '',
      cardHeaderTitle: settings.cardHeaderTitle || 'PLAYER PROFILE',
      cardStampText: settings.cardStampText || 'PLAYER CONFIRMED',
    });
  }, [
    settings.tournamentName,
    settings.leagueLogo,
    settings.cardHeaderTitle,
    settings.cardStampText,
  ]);

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract (2-tier responsive on mobile so nav tabs never clip) */}
      <header className="sticky top-0 z-30 bg-[#090C12]/95 backdrop-blur border-b border-white/10 px-4 sm:px-6 py-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 gap-y-2.5 lg:gap-8">
        <div className="flex items-center gap-2.5 min-w-0 max-w-[195px] sm:max-w-[270px] lg:max-w-none shrink-0">
          {settings.leagueLogo && (
            <img
              src={settings.leagueLogo}
              alt="League Logo"
              className="w-7 h-7 object-contain rounded shrink-0"
            />
          )}
          <span className="text-sm sm:text-base font-display font-bold tracking-tight text-white whitespace-nowrap truncate">
            {settings.tournamentName}
          </span>
        </div>

        <nav
          className="order-3 w-full lg:order-none lg:w-auto lg:flex-1 lg:justify-center border-t border-white/10 pt-2 lg:border-t-0 lg:pt-0 flex items-center gap-5 lg:gap-5 overflow-x-auto"
          aria-label="Host Sections"
        >
          {(
            [
              ['stage', 'Stage Control'],
              ['roster', 'Roster & Import'],
              ['cards', 'Player Card Download'],
              ['teams', 'Teams & Purses'],
              ['branding', 'League Settings'],
              ['drive', 'Drive & Cloud'],
              ['studio', '3D & Audio'],
              ['export', 'Export & Summary'],
              ['pins', 'Access PINs'],
            ] as Array<[HostTab, string]>
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`py-1 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tabId
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="order-2 lg:order-none flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="px-3 sm:px-3.5 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Switch Role
          </button>
          <ThreeDotMenu
            label="Host workspace options"
            items={[
              ...(filteredQueue.length > 0 && !isSpinning
                ? [
                    {
                      id: 'spin-random',
                      label: 'Spin Next Random Player',
                      icon: Dices,
                      onClick: () => {
                        setActiveTab('stage');
                        handleRandomSpin();
                      },
                    },
                  ]
                : []),
              ...(currentPlayer && (auction.status === 'bidding' || auction.status === 'paused')
                ? [
                    {
                      id: 'toggle-pause',
                      label: auction.status === 'paused' ? 'Resume Lot Timer' : 'Pause Lot Timer',
                      icon: auction.status === 'paused' ? Play : Pause,
                      onClick: () => void onAction('auction:toggle_pause'),
                    },
                    {
                      id: 'reset-timer',
                      label: 'Reset Lot Timer',
                      icon: RotateCcw,
                      onClick: () => void onAction('auction:reset_timer'),
                    },
                  ]
                : []),
              ...(auction.bids.length > 0
                ? [
                    {
                      id: 'undo-bid',
                      label: 'Undo Last Bid',
                      icon: Undo2,
                      onClick: () => {
                        playAuctionSound('undo', soundEnabled);
                        void onAction('auction:undo_bid');
                      },
                    },
                  ]
                : []),
              ...(unsoldCount > 0
                ? [
                    {
                      id: 'reopen-unsold',
                      label: `Re-open Unsold (${unsoldCount})`,
                      icon: RefreshCw,
                      onClick: () => void onAction('auction:requeue_unsold'),
                    },
                  ]
                : []),
              ...(currentPlayer
                ? [
                    {
                      id: 'clear-stage',
                      label: 'Clear Auction Stage',
                      icon: XCircle,
                      onClick: () => void onAction('auction:clear_stage'),
                    },
                  ]
                : []),
              {
                id: 'add-team',
                label: 'Add / Register Team',
                icon: Plus,
                dividerBefore: true,
                onClick: () => {
                  resetTeamForm();
                  setActiveTab('teams');
                },
              },
              {
                id: 'add-player',
                label: 'Register / Import Players',
                icon: Users,
                onClick: () => setActiveTab('roster'),
              },
              {
                id: 'copy-registration-link',
                label: 'Copy Player Registration Link',
                icon: Copy,
                onClick: () => void handleCopyRegistrationLink(),
              },
              ...(onOpenRegistrationPortal
                ? [
                    {
                      id: 'open-registration-portal',
                      label: 'Open Registration Portal',
                      icon: ExternalLink,
                      onClick: onOpenRegistrationPortal,
                    },
                  ]
                : []),
              {
                id: 'toggle-auto-lock',
                label: `Auto-Lock at 0s: ${settings.autoHammerOnExpiry ?? true ? 'On' : 'Off'}`,
                icon: CheckCircle2,
                dividerBefore: true,
                onClick: () =>
                  void onAction('settings:update', {
                    autoHammerOnExpiry: !(settings.autoHammerOnExpiry ?? true),
                  }),
              },
              {
                id: 'toggle-manager-bid',
                label: settings.allowManagerSelfBid
                  ? 'Lock Manager Self-Bidding'
                  : 'Unlock Manager Self-Bidding',
                icon: settings.allowManagerSelfBid ? Lock : Unlock,
                onClick: () =>
                  void onAction('settings:update', {
                    allowManagerSelfBid: !settings.allowManagerSelfBid,
                  }),
              },
              {
                id: 'toggle-sound',
                label: soundEnabled ? 'Mute Stage Audio' : 'Enable Stage Audio',
                icon: soundEnabled ? VolumeX : Volume2,
                onClick: () => setSoundEnabled((s) => !s),
              },
              {
                id: 'fullscreen',
                label: 'Toggle Fullscreen',
                icon: Maximize2,
                onClick: toggleFullscreen,
              },
              {
                id: 'nav-stage',
                label: 'Stage Control',
                icon: Gavel,
                dividerBefore: true,
                onClick: () => setActiveTab('stage'),
              },
              {
                id: 'nav-roster',
                label: 'Roster & Import',
                icon: Users,
                onClick: () => setActiveTab('roster'),
              },
              {
                id: 'nav-cards',
                label: 'Player Card Download',
                icon: IdCard,
                onClick: () => setActiveTab('cards'),
              },
              {
                id: 'nav-teams',
                label: 'Teams & Purses',
                icon: Trophy,
                onClick: () => setActiveTab('teams'),
              },
              {
                id: 'nav-branding',
                label: 'League Settings',
                icon: Palette,
                onClick: () => setActiveTab('branding'),
              },
              {
                id: 'nav-drive',
                label: 'Google Drive & Cloud Sync',
                icon: Cloud,
                onClick: () => setActiveTab('drive'),
              },
              {
                id: 'nav-studio',
                label: '3D Trophy & Audio Studio',
                icon: Box,
                onClick: () => setActiveTab('studio'),
              },
              {
                id: 'nav-export',
                label: 'Export & Summary',
                icon: ImageDown,
                onClick: () => setActiveTab('export'),
              },
              {
                id: 'nav-pins',
                label: 'Access PINs & Settings',
                icon: KeyRound,
                onClick: () => setActiveTab('pins'),
              },
              {
                id: 'reset-all-prompt',
                label: 'Reset All Sales & Purses',
                icon: Trash2,
                danger: true,
                onClick: () => {
                  setConfirmResetAll(true);
                  setActiveTab('pins');
                },
              },
              {
                id: 'logout',
                label: 'Switch Role',
                icon: LogOut,
                dividerBefore: true,
                onClick: onLogout,
              },
            ]}
          />
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6 space-y-6">
        {/* Contextual Sub-header Strip (no pills, clean unboxed metadata) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-semibold text-amber-400">Host Admin Console</span>
            <span aria-hidden="true">·</span>
            <span className={connectionState === 'connected' ? 'text-emerald-400' : 'text-amber-400'}>
              {connectionState === 'connected' ? 'Live Sync Active' : 'Reconnecting'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Connected: {presence.host} Host / {presence.manager} Managers / {presence.stage} Stage /{' '}
              {presence.viewer} Viewers
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 font-mono tabular-nums">
            <span>Pool: {players.length}</span>
            {pendingCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('pool');
                  setActiveTab('roster');
                }}
                className="text-amber-400 hover:text-amber-300 underline font-sans font-semibold"
              >
                {pendingCount} Pending Approval
              </button>
            )}
            <span>Live Pool: {availableQueue.length}</span>
            <span>Sold: {soldCount}</span>
            <span>Unsold: {unsoldCount}</span>
            <button
              type="button"
              onClick={() => setHidePrivateInfo((v) => !v)}
              aria-pressed={hidePrivateInfo}
              className={`ml-2 px-2.5 py-1 rounded-md border flex items-center gap-1.5 font-sans transition-colors ${
                hidePrivateInfo
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                  : 'border-white/15 hover:border-white/30 text-slate-300'
              }`}
            >
              {hidePrivateInfo ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                  <span>প্রাইভেট তথ্য লুকাও</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                  <span>প্রাইভেট তথ্য দেখানো হচ্ছে</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="ml-2 px-2.5 py-1 rounded-md border border-white/15 hover:border-white/30 text-slate-200 flex items-center gap-1.5 font-sans"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Sound On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                  <span>Muted</span>
                </>
              )}
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-200"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onClearError}
              className="text-xs font-medium text-red-300 hover:text-white underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {savedFeedback && (
          <div className="px-4 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-200">
            {savedFeedback}
          </div>
        )}

        {/* TAB 1: LIVE STAGE CONTROL */}
        {activeTab === 'stage' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Cols: Active Lot + Floor Bidding + Hammer */}
            <div className="lg:col-span-8 space-y-6">
              <section className="bg-[#111622] border border-white/10 rounded-xl p-6">
                {isSpinning && spinPreviewPlayer ? (
                  <div className="py-12 text-center space-y-4">
                    <div className="flex justify-center">
                      <PlayerAvatar
                        name={spinPreviewPlayer.name}
                        photo={spinPreviewPlayer.photo}
                        size="lg"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-amber-400">Spinning Lot Wheel...</p>
                      <h2 className="mt-1 text-2xl font-display font-bold text-white">
                        {spinPreviewPlayer.name}
                      </h2>
                      <p className="mt-1 text-xs text-slate-400">
                        {spinPreviewPlayer.batch} · {spinPreviewPlayer.category}
                      </p>
                    </div>
                  </div>
                ) : !currentPlayer ? (
                  <div className="py-12 text-center space-y-5">
                    <Gavel className="w-10 h-10 text-amber-400 mx-auto" />
                    <div>
                      <h2 className="text-xl font-display font-bold text-white">
                        Stage Ready for Next Lot
                      </h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Spin a random player from your filtered pool or pick manually from the
                        Available Queue.
                      </p>
                    </div>
                    {filteredQueue.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={handleRandomSpin}
                          className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center gap-2 transition-colors"
                        >
                          <Dices className="w-4 h-4" />
                          <span>Random Spin Next Player</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('auction:select_player', { playerId: filteredQueue[0].id })
                          }
                          className="px-5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-white font-semibold text-sm transition-colors"
                        >
                          Put Next in Order ({filteredQueue[0].name})
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Player Header + Timer */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-white/10">
                      <div className="flex items-center gap-5 min-w-0">
                        <PlayerAvatar
                          name={currentPlayer.name}
                          photo={currentPlayer.photo}
                          size="lg"
                        />
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400">
                            Lot #{currentPlayer.lotOrder} · {currentPlayer.batch} ·{' '}
                            {currentPlayer.category}
                            {!hidePrivateInfo && currentPlayer.age ? ` · Age ${currentPlayer.age}` : ''}
                          </p>
                          <h2 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white truncate">
                            {currentPlayer.name}
                          </h2>
                          {!hidePrivateInfo &&
                            (currentPlayer.jerseyNumber ||
                              currentPlayer.jerseyName ||
                              currentPlayer.jerseySize ||
                              currentPlayer.registrationCode) && (
                              <p className="mt-1 text-xs font-mono text-amber-300/90">
                                {[
                                  currentPlayer.jerseyNumber ? `#${currentPlayer.jerseyNumber}` : null,
                                  currentPlayer.jerseyName || null,
                                  currentPlayer.jerseySize ? `Size ${currentPlayer.jerseySize}` : null,
                                  currentPlayer.registrationCode || null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          {!hidePrivateInfo && currentPlayer.mobileNumber && (
                            <p className="mt-0.5 text-xs font-mono text-emerald-300/90 flex items-center gap-1">
                              <Phone className="w-3 h-3 shrink-0" />
                              <span>{currentPlayer.mobileNumber}</span>
                            </p>
                          )}
                          <p className="mt-1 text-sm text-slate-300 font-mono tabular-nums">
                            Base Price: {formatCurrency(currentPlayer.basePrice, currency)}
                          </p>
                          {!hidePrivateInfo && currentPlayer.notes && (
                            <p className="mt-1 text-xs text-slate-400 truncate">
                              {currentPlayer.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                        <div className="text-right">
                          <p className="text-xs text-slate-400">Lot Timer</p>
                          <p
                            className={`text-4xl font-mono font-bold tabular-nums ${
                              auction.timerSeconds <= 5
                                ? 'text-red-400'
                                : auction.status === 'paused'
                                  ? 'text-amber-300'
                                  : 'text-white'
                            }`}
                          >
                            {auction.timerSeconds}s
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {auction.status === 'bidding' || auction.status === 'paused' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onAction('auction:toggle_pause')}
                                className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-white/30 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
                              >
                                {auction.status === 'paused' ? (
                                  <>
                                    <Play className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Start</span>
                                  </>
                                ) : (
                                  <>
                                    <Pause className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Pause</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onAction('auction:extend_timer', { seconds: 10 })}
                                className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-amber-400/50 text-xs font-mono font-semibold text-amber-300 flex items-center gap-1 whitespace-nowrap"
                              >
                                <span>+10s</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onAction('auction:reset_timer')}
                                className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Reset</span>
                              </button>
                            </>
                          ) : null}
                          <ThreeDotMenu
                            label="Active lot controls"
                            items={[
                              ...(auction.status === 'bidding' || auction.status === 'paused'
                                ? [
                                    {
                                      id: 'lot-pause-resume',
                                      label:
                                        auction.status === 'paused'
                                          ? 'Resume Timer'
                                          : 'Pause Timer',
                                      icon: auction.status === 'paused' ? Play : Pause,
                                      onClick: () => void onAction('auction:toggle_pause'),
                                    },
                                    {
                                      id: 'lot-extend-timer',
                                      label: 'Extend Timer (+10s)',
                                      icon: Plus,
                                      onClick: () =>
                                        void onAction('auction:extend_timer', { seconds: 10 }),
                                    },
                                    {
                                      id: 'lot-reset-timer',
                                      label: 'Reset Lot Timer',
                                      icon: RotateCcw,
                                      onClick: () => void onAction('auction:reset_timer'),
                                    },
                                    {
                                      id: 'lot-undo-bid',
                                      label: 'Undo Last Bid',
                                      icon: Undo2,
                                      disabled: auction.bids.length === 0,
                                      onClick: () => {
                                        playAuctionSound('undo', soundEnabled);
                                        void onAction('auction:undo_bid');
                                      },
                                    },
                                    {
                                      id: 'lot-hammer-sold',
                                      label: 'Hammer SOLD',
                                      icon: CheckCircle2,
                                      disabled: !leadingTeam,
                                      dividerBefore: true,
                                      onClick: () => void onAction('auction:mark_sold'),
                                    },
                                    {
                                      id: 'lot-hammer-unsold',
                                      label: 'Hammer UNSOLD',
                                      icon: XCircle,
                                      onClick: () => void onAction('auction:mark_unsold'),
                                    },
                                  ]
                                : []),
                              ...(unsoldCount > 0
                                ? [
                                    {
                                      id: 'lot-reopen-unsold',
                                      label: `Re-open Unsold (${unsoldCount})`,
                                      icon: RefreshCw,
                                      dividerBefore: true,
                                      onClick: () => void onAction('auction:requeue_unsold'),
                                    },
                                  ]
                                : []),
                              {
                                id: 'lot-clear-stage',
                                label: 'Clear Stage',
                                icon: XCircle,
                                danger: true,
                                onClick: () => void onAction('auction:clear_stage'),
                              },
                            ]}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Current Bid & Leading Team Readout */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                        <p className="text-xs text-slate-400">
                          {auction.highestBidderTeamId ? 'Current Highest Bid' : 'Opening Ask'}
                        </p>
                        <p className="mt-1 text-3xl font-mono font-bold text-amber-400 tabular-nums">
                          {formatCurrency(
                            auction.highestBidderTeamId
                              ? auction.currentBid
                              : currentPlayer.basePrice,
                            currency,
                          )}
                        </p>
                        <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                          Next step from {formatCurrency(nextMinBid, currency)}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-[#090C12] border border-white/10 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400">Leading Franchise</p>
                          <p className="mt-1 text-xl font-display font-bold text-white truncate">
                            {leadingTeam ? leadingTeam.name : 'No Bids Placed Yet'}
                          </p>
                          <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                            {leadingTeam
                              ? `Purse ${formatCurrency(leadingTeam.purseRemaining, currency)} · ${getTeamSquadCount(leadingTeam.id, players)}/${leadingTeam.maxSquadSize}`
                              : auction.status === 'sold_stamp'
                                ? 'Hammered SOLD'
                                : auction.status === 'unsold_stamp'
                                  ? 'Marked UNSOLD'
                                  : auction.status === 'paused'
                                    ? 'Bidding Paused'
                                    : 'Live Bidding Open'}
                          </p>
                        </div>
                        {leadingTeam && <TeamBadge team={leadingTeam} size="md" />}
                      </div>
                    </div>

                    {/* Host Floor Bid Console (Bid on behalf of any team) */}
                    {(auction.status === 'bidding' || auction.status === 'paused') && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-xs font-semibold text-slate-300">
                              Bid Increment Step:
                            </h3>
                            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#090C12] border border-white/10">
                              {settings.bidIncrements.map((inc) => (
                                <button
                                  key={inc}
                                  type="button"
                                  onClick={() => setSelectedIncrement(inc)}
                                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold whitespace-nowrap transition-colors ${
                                    activeIncrement === inc
                                      ? 'bg-amber-500 text-slate-950'
                                      : 'text-slate-400 hover:text-white'
                                  }`}
                                >
                                  +{formatCurrency(inc, currency)}
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setInlineStepsText(settings.bidIncrements.join(', '));
                                setEditingStepsInline((v) => !v);
                              }}
                              className="text-xs text-slate-400 hover:text-white underline whitespace-nowrap"
                            >
                              {editingStepsInline ? 'Close' : 'Edit Steps'}
                            </button>
                          </div>

                          <div className="flex items-center gap-4">
                            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={settings.autoHammerOnExpiry ?? true}
                                onChange={(e) =>
                                  onAction('settings:update', {
                                    autoHammerOnExpiry: e.target.checked,
                                  })
                                }
                                className="w-3.5 h-3.5 accent-amber-500"
                              />
                              <span>Auto-lock at 0s</span>
                            </label>

                            {auction.bids.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  playAuctionSound('undo', soundEnabled);
                                  void onAction('auction:undo_bid');
                                }}
                                className="text-xs font-medium text-amber-400 hover:text-amber-300 flex items-center gap-1"
                              >
                                <Undo2 className="w-3.5 h-3.5" />
                                <span>Undo Last Bid</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {editingStepsInline && (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              const parsed = inlineStepsText
                                .split(',')
                                .map((s) => Math.round(Number(s.trim())))
                                .filter((n) => Number.isFinite(n) && n > 0)
                                .slice(0, 5);
                              if (parsed.length > 0) {
                                const ok = await onAction('settings:update', {
                                  bidIncrements: parsed,
                                });
                                if (ok) {
                                  setIncrementsDraft(parsed.join(', '));
                                  setSelectedIncrement(parsed[0]);
                                  setEditingStepsInline(false);
                                }
                              }
                            }}
                            className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-[#090C12] border border-white/10"
                          >
                            <label className="text-xs text-slate-400 whitespace-nowrap">
                              Steps:
                            </label>
                            <input
                              type="text"
                              value={inlineStepsText}
                              onChange={(e) => setInlineStepsText(e.target.value)}
                              placeholder="500, 1000, 2000, 5000"
                              className="flex-1 min-w-[180px] h-8 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                            />
                            <button
                              type="submit"
                              className="h-8 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap"
                            >
                              Apply Steps
                            </button>
                          </form>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {teams.map((team) => {
                            const isLeading = auction.highestBidderTeamId === team.id;
                            const maxAllowed = computeMaxBidForTeam(
                              team,
                              players,
                              settings.reserveMinBasePerSlot,
                            );
                            const squadCount = getTeamSquadCount(team.id, players);
                            const isFull = squadCount >= team.maxSquadSize;
                            const nextBidAmt =
                              auction.highestBidderTeamId === null
                                ? currentPlayer.basePrice
                                : auction.currentBid + activeIncrement;
                            const cantAfford = nextBidAmt > maxAllowed;
                            const disabled = isLeading || isFull || cantAfford;

                            return (
                              <div
                                key={team.id}
                                className="p-3.5 rounded-xl bg-[#090C12] border border-white/10 flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <TeamBadge team={team} size="sm" />
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-white truncate">
                                      {team.name}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-400 font-mono tabular-nums truncate">
                                      Purse {formatCurrency(team.purseRemaining, currency)} ·{' '}
                                      {squadCount}/{team.maxSquadSize}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => handleFloorBid(team, activeIncrement)}
                                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-40 disabled:hover:bg-slate-800 disabled:hover:text-slate-300 text-xs font-mono font-semibold text-white transition-colors whitespace-nowrap"
                                  >
                                    {isLeading
                                      ? 'Leading'
                                      : isFull
                                        ? 'Full'
                                        : formatCurrency(nextBidAmt, currency)}
                                  </button>
                                  <ThreeDotMenu
                                    label={`Control options for ${team.name}`}
                                    items={[
                                      {
                                        id: 'bid-step',
                                        label: `Place Bid (${formatCurrency(nextBidAmt, currency)})`,
                                        icon: Gavel,
                                        disabled,
                                        onClick: () => void handleFloorBid(team, activeIncrement),
                                      },
                                      {
                                        id: 'edit-team',
                                        label: 'Edit Team, Logo & Purse',
                                        icon: Pencil,
                                        onClick: () => {
                                          loadTeamIntoForm(team);
                                          setActiveTab('teams');
                                        },
                                      },
                                      {
                                        id: 'squad-card',
                                        label: 'Official Squad Card',
                                        icon: ImageDown,
                                        onClick: () => setPreviewTeamCardId(team.id),
                                      },
                                      ...(teams.length > 2
                                        ? [
                                            {
                                              id: 'delete-team',
                                              label: 'Delete Team',
                                              icon: Trash2,
                                              danger: true,
                                              onClick: () =>
                                                void onAction('teams:delete', { teamId: team.id }),
                                            },
                                          ]
                                        : []),
                                    ]}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Hammer Controls */}
                    <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        {auction.status === 'bidding' || auction.status === 'paused' ? (
                          <>
                            <button
                              type="button"
                              disabled={!leadingTeam}
                              onClick={() => onAction('auction:mark_sold')}
                              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-sm flex items-center gap-2 whitespace-nowrap transition-colors"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Hammer SOLD</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onAction('auction:mark_unsold')}
                              className="px-5 py-2.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white font-semibold text-sm flex items-center gap-2 whitespace-nowrap transition-colors"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Hammer UNSOLD</span>
                            </button>
                          </>
                        ) : (
                          <>
                            {filteredQueue.length > 0 && (
                              <button
                                type="button"
                                onClick={handleRandomSpin}
                                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center gap-2 whitespace-nowrap transition-colors"
                              >
                                <Dices className="w-4 h-4" />
                                <span>Spin Next Player</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (filteredQueue.length > 0) {
                                  void onAction('auction:select_player', {
                                    playerId: filteredQueue[0].id,
                                  });
                                } else {
                                  void onAction('auction:clear_stage');
                                }
                              }}
                              className="px-5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-white font-semibold text-sm whitespace-nowrap transition-colors"
                            >
                              {filteredQueue.length > 0
                                ? `Next: ${filteredQueue[0].name}`
                                : 'Clear Stage'}
                            </button>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onAction('auction:clear_stage')}
                        className="px-4 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap transition-colors"
                      >
                        Clear Stage
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Recent Bid Trail for Current Lot */}
              {auction.bids.length > 0 && (
                <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-display font-bold text-white">
                    Current Lot Bid History
                  </h3>
                  <div className="divide-y divide-white/10">
                    {auction.bids.slice(0, 6).map((b) => (
                      <div key={b.id} className="py-2.5 flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-2.5 h-2.5 rounded-sm"
                            style={{ backgroundColor: b.teamColor }}
                          />
                          <span className="font-medium text-white">{b.teamName}</span>
                          <span className="text-xs text-slate-400">
                            · {b.placedByRole === 'manager' ? 'Manager Desk' : 'Host Floor'}
                          </span>
                        </div>
                        <span className="font-mono font-semibold text-amber-400 tabular-nums">
                          {formatCurrency(b.amount, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              {/* Teams, Logos & Purses Control Overview */}
              <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white">
                      Teams, Logos &amp; Purses ({teams.length})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Live franchise budgets, logos, and squad capacity at a glance.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        resetTeamForm();
                        setActiveTab('teams');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Team</span>
                    </button>
                    <ThreeDotMenu
                      label="Team & purse control options"
                      items={[
                        {
                          id: 'ctrl-add-team',
                          label: 'Add / Register New Team',
                          icon: Plus,
                          onClick: () => {
                            resetTeamForm();
                            setActiveTab('teams');
                          },
                        },
                        {
                          id: 'ctrl-manage-teams',
                          label: 'Manage All Teams & Purses',
                          icon: Trophy,
                          onClick: () => setActiveTab('teams'),
                        },
                        {
                          id: 'ctrl-export-cards',
                          label: 'Export & Squad Cards',
                          icon: ImageDown,
                          onClick: () => setActiveTab('export'),
                        },
                        {
                          id: 'ctrl-reset-purses',
                          label: 'Reset All Sales & Purses',
                          icon: Trash2,
                          danger: true,
                          onClick: () => {
                            setConfirmResetAll(true);
                            setActiveTab('pins');
                          },
                        },
                      ]}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {teams.map((team) => {
                    const squadCount = getTeamSquadCount(team.id, players);
                    const isOnline = presence.teamManagersOnline.includes(team.id);
                    const isLeading = auction.highestBidderTeamId === team.id;
                    const spent = Math.max(0, team.purseTotal - team.purseRemaining);
                    const spentPct =
                      team.purseTotal > 0
                        ? Math.min(100, Math.round((spent / team.purseTotal) * 100))
                        : 0;
                    return (
                      <div
                        key={team.id}
                        className={`p-3.5 rounded-xl bg-[#090C12] border space-y-2.5 ${
                          isLeading ? 'border-amber-400/60' : 'border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <TeamBadge team={team} size="md" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                {team.name}
                              </p>
                              <p className="text-[11px] font-mono text-slate-400 truncate">
                                {team.shortCode} ·{' '}
                                <span className={isOnline ? 'text-emerald-400' : 'text-slate-500'}>
                                  {isOnline ? 'Online' : 'Offline'}
                                </span>
                                {isLeading ? ' · Leading' : ''}
                              </p>
                            </div>
                          </div>

                          <ThreeDotMenu
                            label={`Manage ${team.name}`}
                            items={[
                              {
                                id: 'edit-team-logo-purse',
                                label: 'Edit Team, Logo & Purse',
                                icon: Pencil,
                                onClick: () => {
                                  loadTeamIntoForm(team);
                                  setActiveTab('teams');
                                },
                              },
                              {
                                id: 'view-squad-card',
                                label: 'Official Squad Card',
                                icon: ImageDown,
                                onClick: () => setPreviewTeamCardId(team.id),
                              },
                              {
                                id: 'add-another-team',
                                label: 'Add New Team',
                                icon: Plus,
                                onClick: () => {
                                  resetTeamForm();
                                  setActiveTab('teams');
                                },
                              },
                              ...(teams.length > 2
                                ? [
                                    {
                                      id: 'delete-team',
                                      label: 'Delete Team',
                                      icon: Trash2,
                                      danger: true,
                                      onClick: () =>
                                        void onAction('teams:delete', { teamId: team.id }),
                                    },
                                  ]
                                : []),
                            ]}
                          />
                        </div>

                        <div className="flex items-center justify-between text-xs font-mono tabular-nums pt-1 border-t border-white/10">
                          <div>
                            <span className="text-slate-400 font-sans mr-1.5">Purse:</span>
                            <span className="font-bold text-amber-400">
                              {formatCurrency(team.purseRemaining, currency)}
                            </span>
                            <span className="text-slate-500 ml-1">
                              / {formatCurrency(team.purseTotal, currency)}
                            </span>
                          </div>
                          <span className="text-slate-200 font-semibold">
                            {squadCount}/{team.maxSquadSize}
                          </span>
                        </div>

                        <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${spentPct}%`, backgroundColor: team.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Right 4 Cols: Available Queue + Activity Log */}
            <div className="lg:col-span-4 space-y-6">
              <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-display font-bold text-white">
                    Available Queue ({filteredQueue.length})
                  </h3>
                  <div className="flex items-center gap-3">
                    {filteredQueue.length > 0 && (
                      <button
                        type="button"
                        disabled={isSpinning}
                        onClick={handleRandomSpin}
                        className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 whitespace-nowrap"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span>{isSpinning ? 'Spinning...' : 'Spin Random'}</span>
                      </button>
                    )}
                    {unsoldCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onAction('auction:requeue_unsold')}
                        className="text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
                      >
                        Re-open Unsold ({unsoldCount})
                      </button>
                    )}
                  </div>
                </div>

                {/* Batch & Category Filters */}
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Filter queue by batch"
                    value={queueBatchFilter}
                    onChange={(e) => setQueueBatchFilter(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-[#090C12] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                  >
                    <option value="all">All Batches</option>
                    {availableBatches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter queue by category"
                    value={queueCategoryFilter}
                    onChange={(e) => setQueueCategoryFilter(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-[#090C12] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                  >
                    <option value="all">All Categories</option>
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredQueue.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No available players match the active filters.
                  </p>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-white/10">
                    {filteredQueue.map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                              {p.name}
                              {!hidePrivateInfo && p.age ? (
                                <span className="ml-2 text-[11px] font-mono text-slate-400 font-normal">
                                  Age {p.age}
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-slate-400 truncate">
                              {[
                                p.batch,
                                p.category,
                                !hidePrivateInfo && p.jerseyNumber ? `#${p.jerseyNumber}` : null,
                                !hidePrivateInfo && p.jerseyName ? p.jerseyName : null,
                                !hidePrivateInfo && p.jerseySize ? `Size ${p.jerseySize}` : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}{' '}
                              ·{' '}
                              <span className="font-mono">
                                {formatCurrency(p.basePrice, currency)}
                              </span>
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAction('auction:select_player', { playerId: p.id })}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-semibold whitespace-nowrap transition-colors shrink-0"
                        >
                          On Block
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-display font-bold text-white">Auction Activity Log</h3>
                <div className="max-h-64 overflow-y-auto divide-y divide-white/10">
                  {activityLog.slice(0, 20).map((entry) => (
                    <div key={entry.id} className="py-2 text-xs">
                      <span className="text-slate-500 font-mono mr-2">
                        {new Date(entry.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                      <span
                        className={
                          entry.type === 'sold'
                            ? 'text-emerald-300 font-medium'
                            : entry.type === 'unsold'
                              ? 'text-red-300'
                              : 'text-slate-300'
                        }
                      >
                        {hidePrivateInfo
                          ? entry.message
                              .replace(/\s*\[[^\]]+\]/g, '')
                              .replace(/,\s*#[^\s)]+(?:\s+[A-Z0-9]+)?/gi, '')
                              .replace(/(\+?88)?01[3-9]\d{8}/g, '[hidden]')
                          : entry.message}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: ROSTER, REGISTRATION & IMPORTER */}
        {activeTab === 'roster' && (
          <div className="space-y-6">
            {/* Shareable Standalone Player Registration Portal Card */}
            <section className="bg-[#111622] border border-amber-400/25 rounded-xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <h3 className="text-sm font-display font-bold text-white">
                      Shareable Player Registration Portal
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400">
                    Separate public link where players register their name, photo, category, jersey size &amp; number, and confirmation mobile number without accessing the auction area.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer shrink-0 select-none">
                  <input
                    type="checkbox"
                    checked={settings.registrationOpen ?? true}
                    onChange={(e) =>
                      void onAction('settings:update', { registrationOpen: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span className={settings.registrationOpen ?? true ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                    {settings.registrationOpen ?? true ? 'Accepting Registrations' : 'Registration Closed'}
                  </span>
                </label>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="text"
                  readOnly
                  aria-label="Shareable player registration link"
                  value={registrationShareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-xs font-mono text-amber-200 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => void handleCopyRegistrationLink()}
                  className="h-10 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedRegLink ? 'Copied!' : 'Copy Registration Link'}</span>
                </button>
                {onOpenRegistrationPortal && (
                  <button
                    type="button"
                    onClick={onOpenRegistrationPortal}
                    className="h-10 px-4 rounded-lg border border-white/15 hover:border-white/30 text-slate-200 hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                    <span>Open Registration Page</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={exportingRosterPdf || players.length === 0}
                  onClick={() => void handleExportAllPlayersPdf()}
                  className="h-10 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{exportingRosterPdf ? 'Generating PDF...' : 'Export All Players (PDF)'}</span>
                </button>
              </div>

              {/* 100+ Player Capacity Tracker & 1-Click Full Exports */}
              <div className="pt-3 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300 font-semibold">
                      Registration Capacity:{' '}
                      <span className="font-mono text-amber-400 tabular-nums">
                        {players.length} / {settings.maxRegistrations ?? 100}
                      </span>{' '}
                      players
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                      <span>Max Limit:</span>
                      <select
                        value={settings.maxRegistrations ?? 100}
                        onChange={(e) =>
                          void onAction('settings:update', {
                            maxRegistrations: Number(e.target.value),
                          })
                        }
                        className="h-7 px-2 rounded bg-[#090C12] border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-amber-400"
                      >
                        {[50, 100, 150, 200, 300, 500].map((cap) => (
                          <option key={cap} value={cap}>
                            {cap} players
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#090C12] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (players.length / Math.max(1, settings.maxRegistrations ?? 100)) * 100,
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {authToken && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={players.length === 0}
                      onClick={() => {
                        void fetch('/api/export/roster.csv', {
                          headers: { Authorization: `Bearer ${authToken}` },
                        })
                          .then(async (r) => {
                            if (!r.ok) return;
                            const blob = await r.blob();
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'zbsm-full-roster.csv';
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            URL.revokeObjectURL(url);
                          })
                          .catch(() => {});
                      }}
                      className="h-9 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/30 disabled:opacity-40 text-emerald-300 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>Excel / CSV ({players.length})</span>
                    </button>
                    <button
                      type="button"
                      disabled={players.length === 0}
                      onClick={() => {
                        void fetch('/api/export/backup.json', {
                          headers: { Authorization: `Bearer ${authToken}` },
                        })
                          .then(async (r) => {
                            if (!r.ok) return;
                            const blob = await r.blob();
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'zbsm-full-backup.json';
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            URL.revokeObjectURL(url);
                          })
                          .catch(() => {});
                      }}
                      className="h-9 px-3 rounded-lg bg-[#090C12] hover:bg-slate-800 border border-white/15 disabled:opacity-40 text-slate-200 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <FileDown className="w-3.5 h-3.5 text-sky-400" />
                      <span>Full Backup (.JSON)</span>
                    </button>
                  </div>
                )}
              </div>
            </section>

            <PlayerImporterPanel currencySymbol={currency} onImport={handleImportPlayers} />

            {/* Player Registration Form (supports photo upload/URL, playing role, pending approval toggle) */}
            <form
              onSubmit={handleAddSinglePlayer}
              className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-display font-bold text-white">
                    Player Registration Form
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Register players individually with batch, playing role, base price, and photo.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPlayerAutoApprove}
                    onChange={(e) => setNewPlayerAutoApprove(e.target.checked)}
                    className="w-3.5 h-3.5 accent-amber-500"
                  />
                  <span>Approve immediately into live auction pool</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Player Full Name"
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  className="lg:col-span-2 h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  required
                  placeholder="Batch / Year (e.g. Batch '20)"
                  value={newPlayerBatch}
                  onChange={(e) => setNewPlayerBatch(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
                <select
                  aria-label="Playing Role"
                  value={newPlayerCategory}
                  onChange={(e) => setNewPlayerCategory(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="Batsman">Batsman</option>
                  <option value="Opening Batsman">Opening Batsman</option>
                  <option value="Bowler">Bowler</option>
                  <option value="Fast Bowler">Fast Bowler</option>
                  <option value="Spin Bowler">Spin Bowler</option>
                  <option value="All-Rounder">All-Rounder</option>
                  <option value="Wicketkeeper">Wicketkeeper</option>
                </select>
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="Base Price"
                  value={newPlayerBasePrice}
                  onChange={(e) => setNewPlayerBasePrice(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{newPlayerAutoApprove ? 'Add to Pool' : 'Register (Pending)'}</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <input
                  type="text"
                  placeholder="Optional Photo URL (https://...) or upload an image file"
                  value={newPlayerPhoto}
                  onChange={(e) => setNewPlayerPhoto(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-lg bg-[#090C12] border border-white/15 text-xs text-slate-300 focus:outline-none focus:border-amber-400"
                />
                <label className="h-9 px-3.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePlayerPhotoFile}
                    className="hidden"
                  />
                </label>
                {newPlayerPhoto && (
                  <div className="flex items-center gap-2 shrink-0">
                    <PlayerAvatar name={newPlayerName || 'P'} photo={newPlayerPhoto} size="sm" />
                    <button
                      type="button"
                      onClick={() => setNewPlayerPhoto('')}
                      className="text-xs text-slate-400 hover:text-red-400"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {uploadError && (
                <p className="text-xs text-red-400">{uploadError}</p>
              )}
            </form>

            {/* Full Player Roster & Approval Control Table */}
            <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search player, batch, or role..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={exportingRosterPdf || players.length === 0}
                    onClick={() => void handleExportAllPlayersPdf()}
                    className="px-3.5 py-2 rounded-lg border border-white/15 hover:border-amber-400/50 disabled:opacity-50 text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5 text-amber-400" />
                    <span>{exportingRosterPdf ? 'Exporting PDF...' : 'Export Roster PDF'}</span>
                  </button>
                  {pendingCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void onAction('players:approve_all')}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                    >
                      Approve All Pending ({pendingCount})
                    </button>
                  )}

                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#090C12] border border-white/10 overflow-x-auto">
                    {(
                      [
                        ['all', 'All'],
                        ['pool', `Pending (${pendingCount})`],
                        ['available', 'Live Pool'],
                        ['sold', 'Sold'],
                        ['unsold', 'Unsold'],
                      ] as const
                    ).map(([st, label]) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                          statusFilter === st
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-slate-400">
                      <th className="py-3 px-2 font-medium">Player</th>
                      <th className="py-3 px-2 font-medium">Batch / Role</th>
                      <th className="py-3 px-2 font-medium text-right">Base Price</th>
                      <th className="py-3 px-2 font-medium">Approval / Status</th>
                      <th className="py-3 px-2 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-sm">
                    {filteredPlayers.map((p: PlayerProfile) => {
                      const buyer = teams.find((t) => t.id === p.soldToTeamId);
                      const isApprovedForPool = p.status === 'available';
                      const canToggleApproval = p.status === 'pool' || p.status === 'available';
                      return (
                        <tr key={p.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-3">
                              <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                              <div className="min-w-0">
                                <p className="font-medium text-white">
                                  {p.name}
                                  {p.age ? (
                                    <span className="ml-2 text-[11px] font-mono text-slate-400 font-normal">
                                      Age {p.age}
                                    </span>
                                  ) : null}
                                </p>
                                {(p.jerseyNumber || p.jerseyName || p.jerseySize || p.registrationCode) && (
                                  <p className="text-[11px] font-mono text-slate-400">
                                    {[
                                      p.jerseyNumber ? `#${p.jerseyNumber}` : null,
                                      p.jerseyName ? p.jerseyName : null,
                                      p.jerseySize ? `Size ${p.jerseySize}` : null,
                                      p.registrationCode || null,
                                    ]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </p>
                                )}
                                {p.mobileNumber && (
                                  <p className="text-[11px] font-mono text-emerald-300/90 flex items-center gap-1 mt-0.5">
                                    <Phone className="w-3 h-3 shrink-0" />
                                    <span>{p.mobileNumber}</span>
                                  </p>
                                )}
                                {p.notes && (
                                  <p className="text-xs text-slate-500 max-w-xs truncate">
                                    {p.notes}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-xs text-slate-300">
                            {p.batch} · {p.category}
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-200">
                            {formatCurrency(p.basePrice, currency)}
                          </td>
                          <td className="py-3 px-2 text-xs">
                            {p.status === 'sold' ? (
                              <span className="text-emerald-400 font-medium">
                                Sold to {buyer?.shortCode || 'Team'} ·{' '}
                                <span className="font-mono">
                                  {formatCurrency(p.soldPrice || 0, currency)}
                                </span>
                              </span>
                            ) : p.status === 'live' ? (
                              <span className="text-amber-400 font-semibold">Live on Stage</span>
                            ) : p.status === 'unsold' ? (
                              <span className="text-red-400">Unsold</span>
                            ) : (
                              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={isApprovedForPool}
                                  disabled={!canToggleApproval}
                                  onChange={(e) =>
                                    void onAction('players:toggle_approval', {
                                      playerId: p.id,
                                      approved: e.target.checked,
                                    })
                                  }
                                  className="w-4 h-4 accent-emerald-500"
                                />
                                <span
                                  className={
                                    isApprovedForPool
                                      ? 'text-emerald-400 font-medium'
                                      : 'text-amber-300 font-medium'
                                  }
                                >
                                  {isApprovedForPool ? 'Approved (Live Pool)' : 'Pending Approval'}
                                </span>
                              </label>
                            )}
                          </td>
                          <td className="py-3 px-2 text-right">
                            <div className="inline-flex items-center gap-2">
                              {p.status === 'pool' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onAction('players:toggle_approval', {
                                      playerId: p.id,
                                      approved: true,
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-md bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-xs font-semibold whitespace-nowrap transition-colors"
                                >
                                  Approve
                                </button>
                              )}
                              {p.status === 'available' || p.status === 'unsold' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onAction('auction:select_player', { playerId: p.id });
                                    setActiveTab('stage');
                                  }}
                                  className="px-2.5 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-semibold whitespace-nowrap transition-colors"
                                >
                                  Put on Block
                                </button>
                              ) : null}
                              <ThreeDotMenu
                                label={`Actions for ${p.name}`}
                                items={[
                                  ...(p.status === 'available' || p.status === 'unsold'
                                    ? [
                                        {
                                          id: 'put-on-block',
                                          label: 'Put on Auction Block',
                                          icon: Play,
                                          onClick: () => {
                                            void onAction('auction:select_player', { playerId: p.id });
                                            setActiveTab('stage');
                                          },
                                        },
                                      ]
                                    : []),
                                  ...(p.status === 'pool'
                                    ? [
                                        {
                                          id: 'approve',
                                          label: 'Approve into Live Pool',
                                          icon: CheckCircle2,
                                          onClick: () =>
                                            void onAction('players:toggle_approval', {
                                              playerId: p.id,
                                              approved: true,
                                            }),
                                        },
                                      ]
                                    : []),
                                  ...(p.status === 'available'
                                    ? [
                                        {
                                          id: 'move-pending',
                                          label: 'Move to Pending Pool',
                                          icon: Pause,
                                          onClick: () =>
                                            void onAction('players:toggle_approval', {
                                              playerId: p.id,
                                              approved: false,
                                            }),
                                        },
                                      ]
                                    : []),
                                  ...(p.status === 'sold' || p.status === 'unsold'
                                    ? [
                                        {
                                          id: 'reset-status',
                                          label: 'Reset to Available',
                                          icon: RotateCcw,
                                          onClick: () =>
                                            void onAction('players:reset_status', { playerId: p.id }),
                                        },
                                      ]
                                    : []),
                                  {
                                    id: 'delete-player',
                                    label: 'Delete Player',
                                    icon: Trash2,
                                    danger: true,
                                    onClick: () =>
                                      void onAction('players:delete', { playerId: p.id }),
                                  },
                                ]}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: TEAMS & PURSES */}
        {activeTab === 'teams' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveTeam}
              className="lg:col-span-4 bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-display font-bold text-white">
                  {editingTeamId ? 'Edit Franchise Team' : 'Add Franchise Team'}
                </h3>
                {editingTeamId && (
                  <button
                    type="button"
                    onClick={resetTeamForm}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Team Name</label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Batch '18 Strikers"
                  className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Short Code (3-4)</label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    value={teamShort}
                    onChange={(e) => setTeamShort(e.target.value.toUpperCase())}
                    placeholder="STR"
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Manager PIN</label>
                  <input
                    type="text"
                    value={teamPin}
                    onChange={(e) => setTeamPin(e.target.value)}
                    placeholder="Auto if blank"
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Total Purse</label>
                  <input
                    type="number"
                    min={1000}
                    required
                    value={teamPurse}
                    onChange={(e) => setTeamPurse(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Max Squad Size</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={teamMaxSquad}
                    onChange={(e) => setTeamMaxSquad(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Team Logo URL or Upload (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={teamLogo}
                    onChange={(e) => setTeamLogo(e.target.value)}
                    placeholder="https://... or upload logo"
                    className="flex-1 h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <label className="h-10 px-3 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
                    <Upload className="w-3.5 h-3.5 text-amber-400" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleTeamLogoFile}
                      className="hidden"
                    />
                  </label>
                </div>
                {(teamLogo || teamShort) && (
                  <div className="mt-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <TeamBadge
                        team={{
                          name: teamName || 'Team',
                          shortCode: teamShort || 'TM',
                          color: teamColor,
                          logo: teamLogo || undefined,
                        }}
                        size="sm"
                      />
                      <span className="text-xs text-slate-400">Crest Preview</span>
                    </div>
                    {teamLogo && (
                      <button
                        type="button"
                        onClick={() => setTeamLogo('')}
                        className="text-xs text-slate-400 hover:text-red-400"
                      >
                        Remove Logo
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Franchise Color</label>
                <div className="flex items-center gap-2">
                  {TEAM_COLOR_PRESETS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setTeamColor(c)}
                      aria-label={`Select color ${c}`}
                      className={`w-7 h-7 rounded-md border-2 transition-transform ${
                        teamColor === c ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingTeam}
                className="w-full h-10 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition-colors"
              >
                {savingTeam
                  ? 'Saving...'
                  : editingTeamId
                    ? 'Save Team Changes'
                    : 'Register & Add Team'}
              </button>
            </form>

            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
              {teams.map((team) => {
                const squad = players.filter(
                  (p) => p.status === 'sold' && p.soldToTeamId === team.id,
                );
                const isOnline = presence.teamManagersOnline.includes(team.id);
                return (
                  <div
                    key={team.id}
                    className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <TeamBadge team={team} size="md" />
                        <div className="min-w-0">
                          <h4 className="text-base font-display font-bold text-white truncate">
                            {team.name}
                          </h4>
                          <p className="text-xs text-slate-400 font-mono flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span>{team.shortCode}</span>
                            <span aria-hidden="true">·</span>
                            <span>PIN: {team.managerPin || '—'}</span>
                            <span aria-hidden="true">·</span>
                            <span className={isOnline ? 'text-emerald-400' : 'text-slate-500'}>
                              {isOnline ? 'Manager Online' : 'Offline'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => loadTeamIntoForm(team)}
                          className="px-2.5 py-1.5 rounded-md border border-white/15 hover:border-white/30 text-xs text-slate-300"
                        >
                          Edit
                        </button>
                        <ThreeDotMenu
                          label={`Options for ${team.name}`}
                          items={[
                            {
                              id: 'edit-team',
                              label: 'Edit Team, Logo & Purse',
                              icon: Pencil,
                              onClick: () => loadTeamIntoForm(team),
                            },
                            {
                              id: 'squad-card-modal',
                              label: 'Official Squad Card',
                              icon: ImageDown,
                              onClick: () => setPreviewTeamCardId(team.id),
                            },
                            {
                              id: 'open-export',
                              label: 'Open Export & Summary',
                              icon: Trophy,
                              onClick: () => setActiveTab('export'),
                            },
                            ...(teams.length > 2
                              ? [
                                  {
                                    id: 'delete-team',
                                    label: 'Delete Team',
                                    icon: Trash2,
                                    danger: true,
                                    onClick: () =>
                                      void onAction('teams:delete', { teamId: team.id }),
                                  },
                                ]
                              : []),
                          ]}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
                      <div>
                        <span className="text-slate-400 block">Remaining Purse</span>
                        <span className="text-base font-mono font-bold text-amber-400 tabular-nums">
                          {formatCurrency(team.purseRemaining, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Squad Filled</span>
                        <span className="text-base font-mono font-bold text-white tabular-nums">
                          {squad.length} / {team.maxSquadSize}
                        </span>
                      </div>
                    </div>

                    {squad.length > 0 && (
                      <div className="pt-3 border-t border-white/10 space-y-1.5">
                        <p className="text-xs font-medium text-slate-400">Acquired Players</p>
                        {squad.map((sp) => (
                          <div key={sp.id} className="flex items-center justify-between text-xs">
                            <span className="text-slate-200 truncate">
                              {sp.name} · <span className="text-slate-500">{sp.category}</span>
                            </span>
                            <span className="font-mono text-emerald-400 tabular-nums">
                              {formatCurrency(sp.soldPrice || 0, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3B: GOOGLE DRIVE, WORKSPACE & FIRESTORE SYNC */}
        {activeTab === 'drive' && (
          <GoogleDriveImportPanel snapshot={snapshot} onAction={onAction} />
        )}

        {/* TAB 3C: 3D CHAMPIONSHIP TROPHY & AUDIO TRANSCRIPTION STUDIO */}
        {activeTab === 'studio' && (
          <div className="space-y-6">
            <Auction3DShowcase
              embedded
              tournamentName={settings.tournamentName}
              currencySymbol={currency}
              leadingTeamName={leadingTeam?.name}
              currentBid={auction.currentBid}
              currentPlayerName={currentPlayer?.name}
            />
            <AudioTranscribePanel
              tournamentName={settings.tournamentName}
              currentPlayerName={currentPlayer?.name}
            />
          </div>
        )}

        {/* TAB: PLAYER CARD DOWNLOAD & GENERATOR */}
        {activeTab === 'cards' && (
          <PlayerCardDownloadPanel
            settings={settings}
            players={players}
            onGoToRoster={() => setActiveTab('roster')}
          />
        )}

        {/* TAB: GLOBAL LEAGUE BRANDING SETTINGS */}
        {activeTab === 'branding' && (
          <LeagueBrandingPanel settings={settings} onAction={onAction} />
        )}

        {/* TAB 4: POST-AUCTION SUMMARY & FIXTURE EXPORT */}
        {activeTab === 'export' && (
          <PostAuctionExportPanel snapshot={snapshot} onAction={onAction} />
        )}

        {/* TAB 5: ACCESS PINS & SYSTEM SETTINGS */}
        {activeTab === 'pins' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSavePins}
              className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5"
            >
              <div>
                <h3 className="text-base font-display font-bold text-white">
                  Role Access PIN Codes
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Update PINs to isolate Host, Stage Display, and Public Viewer consoles. Team
                  Manager PINs are managed individually inside Teams &amp; Purses.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Host Admin PIN</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={hostPinDraft}
                    onChange={(e) => setHostPinDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Stage Display PIN</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={stagePinDraft}
                    onChange={(e) => setStagePinDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Public Viewer PIN</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={viewerPinDraft}
                    onChange={(e) => setViewerPinDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap transition-colors"
              >
                Update Role PINs
              </button>
            </form>

            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5"
            >
              <div>
                <h3 className="text-base font-display font-bold text-white">
                  Tournament &amp; Bidding Rules
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Changes sync immediately across all connected Manager, Stage, and Viewer screens.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1.5">Tournament Title</label>
                  <input
                    type="text"
                    required
                    value={tournamentDraft}
                    onChange={(e) => setTournamentDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Currency Symbol</label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    value={currencyDraft}
                    onChange={(e) => setCurrencyDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Starting Lot Timer (sec)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={timerDraft}
                    onChange={(e) => setTimerDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Anti-Snipe Rule
                  </label>
                  <div className="h-10 px-3 rounded-lg bg-[#090C12] border border-white/10 text-xs font-mono text-emerald-400 flex items-center">
                    +5s per bid (max 60s)
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Quick Bid Steps
                  </label>
                  <input
                    type="text"
                    value={incrementsDraft}
                    onChange={(e) => setIncrementsDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="text-sm text-slate-200">
                    Automatically lock in signing (or pass Unsold) when timer reaches 0s
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.autoHammerOnExpiry ?? true}
                    onChange={(e) =>
                      onAction('settings:update', { autoHammerOnExpiry: e.target.checked })
                    }
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="text-sm text-slate-200">
                    Allow Team Managers to bid live from their own devices
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.allowManagerSelfBid}
                    onChange={(e) =>
                      onAction('settings:update', { allowManagerSelfBid: e.target.checked })
                    }
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="text-sm text-slate-200">
                    Reserve minimum base price for remaining unfilled squad slots
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.reserveMinBasePerSlot}
                    onChange={(e) =>
                      onAction('settings:update', { reserveMinBasePerSlot: e.target.checked })
                    }
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs whitespace-nowrap transition-colors"
                >
                  Save Tournament Rules
                </button>

                {!confirmResetAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(true)}
                    className="text-xs font-medium text-red-400 hover:text-red-300"
                  >
                    Reset All Sales &amp; Purses
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void onAction('auction:reset_all');
                        setConfirmResetAll(false);
                      }}
                      className="px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
                    >
                      Confirm Full Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetAll(false)}
                      className="px-3 py-1.5 rounded-md border border-white/15 text-xs text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </form>

            {/* Live Connected Teams Overview */}
            <div className="lg:col-span-12 bg-[#111622] border border-white/10 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-amber-400" />
                <div>
                  <p className="text-sm font-semibold text-white">Live Role Connections</p>
                  <p className="text-xs text-slate-400">
                    Host: {presence.host} · Team Managers: {presence.manager} · Stage Screens:{' '}
                    {presence.stage} · Public Viewers: {presence.viewer}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                {teams.map((t) => {
                  const online = presence.teamManagersOnline.includes(t.id);
                  return (
                    <span key={t.id} className="text-slate-300">
                      <span className="font-mono font-semibold">{t.shortCode}</span>:{' '}
                      <span className={online ? 'text-emerald-400' : 'text-slate-500'}>
                        {online ? 'Connected' : 'Offline'}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {previewTeamCardId && (() => {
        const activeTeam = teams.find((t) => t.id === previewTeamCardId);
        if (!activeTeam) return null;
        return (
          <OfficialSquadCardModal
            team={activeTeam}
            snapshot={snapshot}
            canEdit
            onSaveSquadUpdates={(tName, updates) =>
              onAction('players:batch_update_squad', { teamName: tName, updates })
            }
            onClose={() => setPreviewTeamCardId(null)}
          />
        );
      })()}
    </div>
  );
}
