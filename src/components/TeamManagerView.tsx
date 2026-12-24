import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  Gavel,
  ImageDown,
  Lock,
  LogOut,
  Maximize2,
  Phone,
  Search,
  ShieldAlert,
  Shirt,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  computeMaxBidForTeam,
  computeMinBaseReserve,
  formatCurrency,
  getTeamSquadCount,
  type AuctionSnapshot,
} from '../types/auction';
import { PlayerAvatar } from './PlayerAvatar';
import { TeamBadge } from './TeamBadge';
import { ThreeDotMenu } from './ThreeDotMenu';
import { playAuctionSound } from '../utils/soundEffects';
import { OfficialSquadCardModal } from './OfficialSquadCardModal';

interface TeamManagerViewProps {
  teamId: string;
  snapshot: AuctionSnapshot;
  connectionState: string;
  errorMessage: string | null;
  authToken?: string;
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
  onLogout: () => void;
  onClearError: () => void;
}

type ManagerTab = 'desk' | 'squad' | 'pool' | 'standings';

export function TeamManagerView({
  teamId,
  snapshot,
  connectionState,
  errorMessage,
  authToken,
  onAction,
  onLogout,
  onClearError,
}: TeamManagerViewProps) {
  const [activeTab, setActiveTab] = useState<ManagerTab>('desk');
  const [customBid, setCustomBid] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [poolFilter, setPoolFilter] = useState<'all' | 'available' | 'sold' | 'unsold'>('all');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showSquadCardModal, setShowSquadCardModal] = useState(false);
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [csvNotice, setCsvNotice] = useState<string | null>(null);

  const handleCopyPhone = (playerId: string, phone: string) => {
    navigator.clipboard
      ?.writeText(phone)
      .then(() => {
        setCopiedPhoneId(playerId);
        window.setTimeout(() => {
          setCopiedPhoneId((prev) => (prev === playerId ? null : prev));
        }, 2000);
      })
      .catch(() => {});
  };

  const downloadMySquadCsv = async () => {
    if (!authToken || exportingCsv) return;
    setExportingCsv(true);
    setCsvNotice(null);
    try {
      const r = await fetch('/api/export/roster.csv?scope=my_squad', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!r.ok) {
        setCsvNotice('Could not download Excel/CSV sheet. Please try again.');
        return;
      }
      const blob = await r.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = 'zbsm-my-squad.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
      setCsvNotice('My Squad Excel/CSV downloaded successfully.');
      window.setTimeout(() => setCsvNotice(null), 3500);
    } catch {
      setCsvNotice('Network error while downloading Excel/CSV sheet.');
    } finally {
      setExportingCsv(false);
    }
  };

  const { settings, teams, players, auction } = snapshot;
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
    setCustomBid('');
  }, [auction.currentPlayerId]);

  const myTeam = useMemo(() => teams.find((t) => t.id === teamId) ?? null, [teams, teamId]);
  const currentPlayer = useMemo(
    () => players.find((p) => p.id === auction.currentPlayerId) ?? null,
    [players, auction.currentPlayerId],
  );
  const leadingTeam = useMemo(
    () => teams.find((t) => t.id === auction.highestBidderTeamId) ?? null,
    [teams, auction.highestBidderTeamId],
  );

  const mySquad = useMemo(
    () => players.filter((p) => p.status === 'sold' && p.soldToTeamId === teamId),
    [players, teamId],
  );

  const filteredPool = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return players.filter((p) => {
      if (p.status === 'pool') return false;
      if (poolFilter !== 'all' && p.status !== poolFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.batch.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [players, searchQuery, poolFilter]);

  if (!myTeam) {
    return (
      <div className="min-h-screen bg-[#090C12] text-slate-100 flex items-center justify-center p-6">
        <div className="bg-[#111622] border border-white/10 rounded-xl p-6 max-w-md text-center space-y-4">
          <p className="text-base font-semibold text-white">Team Assignment Unavailable</p>
          <p className="text-xs text-slate-400">
            Your franchise team may have been updated by the Host Admin.
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs"
          >
            Return to Role Login
          </button>
        </div>
      </div>
    );
  }

  const openSlots = Math.max(0, myTeam.maxSquadSize - mySquad.length);
  const minBaseUnit = computeMinBaseReserve(players);
  const reserveHeld =
    settings.reserveMinBasePerSlot && openSlots > 1 ? (openSlots - 1) * minBaseUnit : 0;
  const maxAllowedBid = computeMaxBidForTeam(
    myTeam,
    players,
    settings.reserveMinBasePerSlot,
  );
  const squadFull = openSlots === 0;
  const isLeading = auction.highestBidderTeamId === myTeam.id;
  const isBiddingOpen = auction.status === 'bidding';
  const isOpeningBid = auction.highestBidderTeamId === null;
  const nextStepIncrement = settings.bidIncrements[0] || 500;
  const nextOneTapAmount = currentPlayer
    ? isOpeningBid
      ? currentPlayer.basePrice
      : auction.currentBid + nextStepIncrement
    : 0;
  const isOneTapBlockedByReserve = Boolean(
    currentPlayer &&
      isBiddingOpen &&
      !isLeading &&
      !squadFull &&
      settings.allowManagerSelfBid &&
      nextOneTapAmount > maxAllowedBid,
  );

  let bidBlockReason: string | null = null;
  if (!settings.allowManagerSelfBid) {
    bidBlockReason = 'Live manager bidding is temporarily locked by Host Admin.';
  } else if (!currentPlayer) {
    bidBlockReason = 'Waiting for Host Admin to place a player on the block.';
  } else if (!isBiddingOpen) {
    bidBlockReason =
      auction.status === 'paused'
        ? 'Auction timer is currently paused by Host.'
        : auction.status === 'sold_stamp'
          ? 'Lot hammered SOLD. Waiting for next player.'
          : auction.status === 'unsold_stamp'
            ? 'Lot passed UNSOLD. Waiting for next player.'
            : 'Bidding is not active right now.';
  } else if (isLeading) {
    bidBlockReason = 'Your franchise currently holds the highest bid.';
  } else if (squadFull) {
    bidBlockReason = `Your squad is full (${mySquad.length}/${myTeam.maxSquadSize}).`;
  }

  const placeBid = (amount: number): Promise<boolean> => {
    return onAction('bid:place', { teamId: myTeam.id, amount });
  };

  const customBidNum = Math.round(Number(customBid));
  const minCustomBid = currentPlayer
    ? isOpeningBid
      ? currentPlayer.basePrice
      : auction.currentBid + 1
    : 1;
  const customBidInvalid =
    !customBid ||
    !Number.isFinite(customBidNum) ||
    customBidNum < minCustomBid ||
    customBidNum > maxAllowedBid;

  const handleCustomBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (customBidInvalid || bidBlockReason) return;
    const ok = await placeBid(customBidNum);
    if (ok) setCustomBid('');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar */}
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
          className="order-3 w-full lg:order-none lg:w-auto lg:flex-1 lg:justify-center border-t border-white/10 pt-2 lg:border-t-0 lg:pt-0 flex items-center gap-5 lg:gap-6 overflow-x-auto"
          aria-label="Manager Sections"
        >
          {(
            [
              ['desk', 'Bidding Desk'],
              ['squad', 'My Squad'],
              ['pool', 'Player Pool'],
              ['standings', 'Teams'],
            ] as Array<[ManagerTab, string]>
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
            label="Manager desk options"
            items={[
              {
                id: 'toggle-sound',
                label: soundEnabled ? 'Mute Sound Alerts' : 'Enable Sound Alerts',
                icon: soundEnabled ? VolumeX : Volume2,
                onClick: () => setSoundEnabled((s) => !s),
              },
              {
                id: 'squad-card',
                label: 'Official Squad Card',
                icon: ImageDown,
                onClick: () => setShowSquadCardModal(true),
              },
              {
                id: 'fullscreen',
                label: 'Toggle Fullscreen',
                icon: Maximize2,
                onClick: toggleFullscreen,
              },
              {
                id: 'nav-desk',
                label: 'Bidding Desk',
                icon: Gavel,
                dividerBefore: true,
                onClick: () => setActiveTab('desk'),
              },
              {
                id: 'nav-squad',
                label: 'My Squad',
                icon: Users,
                onClick: () => setActiveTab('squad'),
              },
              {
                id: 'nav-pool',
                label: 'Player Pool',
                icon: Search,
                onClick: () => setActiveTab('pool'),
              },
              {
                id: 'nav-standings',
                label: 'All Teams',
                icon: Trophy,
                onClick: () => setActiveTab('standings'),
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

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Franchise Identity & Purse Strip */}
        <div className="bg-[#111622] border border-white/10 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <TeamBadge team={myTeam} size="lg" />
            <div className="min-w-0">
              <p className="text-xs text-slate-400">
                Team Manager Desk ·{' '}
                <span className={connectionState === 'connected' ? 'text-emerald-400' : 'text-amber-400'}>
                  {connectionState === 'connected' ? 'Live Sync' : 'Reconnecting'}
                </span>
              </p>
              <h1 className="text-xl font-display font-bold text-white truncate">{myTeam.name}</h1>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-5 sm:gap-8">
            <div>
              <p className="text-xs text-slate-400">Remaining Purse</p>
              <p className="mt-0.5 text-lg sm:text-xl font-mono font-bold text-amber-400 tabular-nums">
                {formatCurrency(myTeam.purseRemaining, currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Slot Reserve Held</p>
              <p className="mt-0.5 text-lg sm:text-xl font-mono font-bold text-slate-200 tabular-nums">
                {formatCurrency(reserveHeld, currency)}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {reserveHeld > 0
                  ? `${openSlots - 1} open × ${formatCurrency(minBaseUnit, currency)}`
                  : 'No slot hold'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Max Safe Bid</p>
              <p
                className={`mt-0.5 text-lg sm:text-xl font-mono font-bold tabular-nums ${
                  maxAllowedBid <= 0 ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {formatCurrency(maxAllowedBid, currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Open Slots</p>
              <p className="mt-0.5 text-lg sm:text-xl font-mono font-bold text-white tabular-nums">
                {openSlots} left
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {mySquad.length} / {myTeam.maxSquadSize} signed
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-white/15 hover:border-white/30 text-slate-200"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
            </button>
          </div>
        </div>

        {auction.status === 'sold_stamp' &&
          auction.lastStampTeamId === myTeam.id &&
          currentPlayer && (
            <div className="px-4 py-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <p className="text-sm font-semibold text-white">
                  Signing Locked: {currentPlayer.name} joined {myTeam.name} for{' '}
                  <span className="font-mono text-emerald-300">
                    {formatCurrency(auction.lastStampAmount, currency)}
                  </span>
                </p>
              </div>
              <span className="text-xs text-emerald-300 font-mono">Purse Updated</span>
            </div>
          )}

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

        {/* TAB 1: BIDDING DESK */}
        {activeTab === 'desk' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 bg-[#111622] border border-white/10 rounded-xl p-6">
              {!currentPlayer ? (
                <div className="py-16 text-center space-y-3">
                  <Gavel className="w-10 h-10 text-slate-500 mx-auto" />
                  <h2 className="text-xl font-display font-bold text-white">
                    Waiting for Next Player Lot
                  </h2>
                  <p className="text-sm text-slate-400">
                    The Auction Host will place the next player on the stage shortly.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                    <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                      <PlayerAvatar
                        name={currentPlayer.name}
                        photo={currentPlayer.photo}
                        size="lg"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-400 leading-relaxed break-words">
                          Lot #{currentPlayer.lotOrder} · {currentPlayer.batch} ·{' '}
                          {currentPlayer.category}
                        </p>
                        <h2 className="mt-1 text-xl sm:text-2xl font-display font-bold text-white leading-tight break-words">
                          {currentPlayer.name}
                        </h2>
                        <p className="mt-1 text-xs font-mono text-slate-300 tabular-nums">
                          Base Price: {formatCurrency(currentPlayer.basePrice, currency)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:block sm:text-right pt-3 sm:pt-0 border-t border-white/10 sm:border-t-0 shrink-0">
                      <p className="text-xs text-slate-400">
                        +5s Anti-Snipe · {settings.autoHammerOnExpiry ?? true ? 'Auto-Lock' : 'Timer'}
                      </p>
                      <p
                        className={`text-3xl sm:text-4xl font-mono font-bold tabular-nums leading-none sm:mt-1 ${
                          auction.timerSeconds <= 5 ? 'text-red-400' : 'text-white'
                        }`}
                      >
                        {auction.timerSeconds}s
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                      <p className="text-xs text-slate-400">
                        {isOpeningBid ? 'Base Ask' : 'Current Highest Bid'}
                      </p>
                      <p className="mt-1 text-3xl font-mono font-bold text-amber-400 tabular-nums">
                        {formatCurrency(
                          isOpeningBid ? currentPlayer.basePrice : auction.currentBid,
                          currency,
                        )}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                      <p className="text-xs text-slate-400">Leading Franchise</p>
                      <p className="mt-1 text-xl font-display font-bold text-white">
                        {leadingTeam ? leadingTeam.name : 'Open Floor'}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {isLeading
                          ? 'Your team leads this lot'
                          : leadingTeam
                            ? 'Outbid to take the lead'
                            : 'Be the first to place opening bid'}
                      </p>
                    </div>
                  </div>

                  {auction.bids.length > 0 && (
                    <div className="pt-2 space-y-2">
                      <p className="text-xs font-medium text-slate-400">Recent Bids</p>
                      <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[#090C12]">
                        {auction.bids.slice(0, 4).map((b) => (
                          <div
                            key={b.id}
                            className="px-3.5 py-2 flex items-center justify-between text-xs"
                          >
                            <span className="text-slate-200 font-medium">{b.teamName}</span>
                            <span className="font-mono font-semibold text-amber-400 tabular-nums">
                              {formatCurrency(b.amount, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Right 5 Cols: Strictly Scoped Team Bid Console */}
            <section className="lg:col-span-5 bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-display font-bold text-white">
                    Bid Paddle · {myTeam.shortCode}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Authorized exclusively for {myTeam.name}. Auto-locks when purse reserve is
                    required for remaining slots.
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-300 tabular-nums shrink-0">
                  Max {formatCurrency(maxAllowedBid, currency)}
                </span>
              </div>

              {bidBlockReason ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[60px] px-5 py-3.5 rounded-xl bg-slate-800/80 text-slate-500 font-display font-bold text-base flex items-center justify-center gap-2.5 cursor-not-allowed border border-white/5"
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>
                      {isLeading
                        ? 'HOLDING HIGHEST BID'
                        : squadFull
                          ? 'SQUAD FULL · BID LOCKED'
                          : 'BID NOW'}
                    </span>
                  </button>
                  <div className="p-4 rounded-xl bg-[#090C12] border border-white/10 flex items-start gap-3">
                    <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-300 leading-relaxed">{bidBlockReason}</p>
                  </div>
                </div>
              ) : (
                currentPlayer && (
                  <div className="space-y-4">
                    {/* Prominent One-Tap Primary BID NOW Button */}
                    <button
                      type="button"
                      disabled={isOneTapBlockedByReserve}
                      onClick={() => placeBid(nextOneTapAmount)}
                      className={`w-full min-h-[64px] px-5 py-3.5 rounded-xl font-display font-bold transition-all flex items-center justify-between gap-4 ${
                        isOneTapBlockedByReserve
                          ? 'bg-slate-800 text-slate-500 border border-red-500/30 cursor-not-allowed'
                          : 'bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 shadow-lg shadow-amber-500/15'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-left">
                        {isOneTapBlockedByReserve ? (
                          <Lock className="w-5 h-5 shrink-0 text-red-400" />
                        ) : (
                          <Gavel className="w-5 h-5 shrink-0" />
                        )}
                        <span>
                          <span className="block text-base leading-tight">
                            {isOneTapBlockedByReserve ? 'BID LOCKED' : 'BID NOW'}
                          </span>
                          <span className="block text-[11px] font-sans font-semibold opacity-80 mt-0.5">
                            {isOpeningBid
                              ? 'Opening Base Bid'
                              : `Next Step (+${formatCurrency(nextStepIncrement, currency)})`}
                          </span>
                        </span>
                      </span>
                      <span className="text-xl sm:text-2xl font-mono font-bold tabular-nums shrink-0">
                        {formatCurrency(nextOneTapAmount, currency)}
                      </span>
                    </button>

                    {isOneTapBlockedByReserve && (
                      <div
                        role="status"
                        className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5"
                      >
                        <Lock className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-red-200 leading-relaxed">
                          Auto-Disabled: Next bid (
                          <span className="font-mono font-semibold">
                            {formatCurrency(nextOneTapAmount, currency)}
                          </span>
                          ) exceeds your Max Safe Bid (
                          <span className="font-mono font-semibold">
                            {formatCurrency(maxAllowedBid, currency)}
                          </span>
                          )
                          {reserveHeld > 0
                            ? ` after reserving ${formatCurrency(reserveHeld, currency)} for ${openSlots - 1} remaining open slot(s).`
                            : ' with your remaining purse.'}
                        </p>
                      </div>
                    )}

                    {/* Higher Jump Increments */}
                    {!isOpeningBid && settings.bidIncrements.length > 1 && (
                      <div className="space-y-2">
                        <p className="text-xs text-slate-400">Quick Jump Increments</p>
                        <div className="grid grid-cols-2 gap-2.5">
                          {settings.bidIncrements.slice(1).map((inc) => {
                            const targetAmt = auction.currentBid + inc;
                            const tooHigh = targetAmt > maxAllowedBid;
                            return (
                              <button
                                key={inc}
                                type="button"
                                disabled={tooHigh}
                                onClick={() => placeBid(targetAmt)}
                                className="min-h-[52px] px-3.5 py-2.5 rounded-xl bg-[#090C12] hover:bg-slate-800/80 border border-white/15 hover:border-amber-400/60 disabled:opacity-40 disabled:hover:border-white/15 disabled:cursor-not-allowed text-white text-left transition-colors"
                              >
                                <span className="block text-[11px] font-semibold text-amber-400">
                                  +{formatCurrency(inc, currency)}
                                </span>
                                <span className="block mt-0.5 text-sm font-mono font-bold tabular-nums">
                                  {formatCurrency(targetAmt, currency)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleCustomBidSubmit} className="pt-3 border-t border-white/10 space-y-2">
                      <label className="block text-xs text-slate-400">
                        Custom Bid (Min{' '}
                        <span className="font-mono text-slate-300">
                          {formatCurrency(minCustomBid, currency)}
                        </span>{' '}
                        · Max Safe{' '}
                        <span className="font-mono text-slate-300">
                          {formatCurrency(maxAllowedBid, currency)}
                        </span>
                        )
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={minCustomBid}
                          max={maxAllowedBid}
                          disabled={maxAllowedBid < minCustomBid}
                          placeholder={
                            maxAllowedBid < minCustomBid
                              ? 'Reserve limit reached'
                              : String(nextOneTapAmount)
                          }
                          value={customBid}
                          onChange={(e) => setCustomBid(e.target.value)}
                          className="flex-1 h-11 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white disabled:opacity-50 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          disabled={customBidInvalid}
                          className="px-4 h-11 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white whitespace-nowrap"
                        >
                          Submit Bid
                        </button>
                      </div>
                      {customBid && Number.isFinite(customBidNum) && customBidNum > maxAllowedBid && (
                        <p className="text-[11px] text-red-400">
                          Exceeds Max Safe Bid ({formatCurrency(maxAllowedBid, currency)}) due to
                          open slot reserve.
                        </p>
                      )}
                    </form>
                  </div>
                )
              )}
            </section>

            {/* Full-width Live Acquired Squad & Open Roster Slots Panel */}
            <section className="lg:col-span-12 bg-[#111622] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-amber-400 shrink-0" />
                  <h3 className="text-base font-display font-bold text-white">
                    Live Acquired Squad · {mySquad.length}/{myTeam.maxSquadSize} Signed
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-xs text-slate-400 tabular-nums">
                    {openSlots} open roster {openSlots === 1 ? 'slot' : 'slots'} remaining
                    {reserveHeld > 0
                      ? ` · ${formatCurrency(reserveHeld, currency)} reserved (${formatCurrency(minBaseUnit, currency)} min/slot)`
                      : ''}
                  </p>
                  {mySquad.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('squad')}
                      className="text-xs font-semibold text-amber-400 hover:text-amber-300 underline whitespace-nowrap"
                    >
                      View Contact & Jersey Details
                    </button>
                  )}
                </div>
              </div>

              {mySquad.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">
                  No signings locked yet for {myTeam.name}. Win your first lot above—signed players
                  appear here live.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {mySquad.map((p) => {
                    const jerseyTag = [
                      p.jerseyNumber ? `#${p.jerseyNumber}` : null,
                      p.jerseySize ? p.jerseySize : null,
                    ]
                      .filter(Boolean)
                      .join(' · ');
                    return (
                      <div
                        key={p.id}
                        className="p-3.5 rounded-xl bg-[#090C12] border border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">{p.name}</p>
                              <p className="text-xs text-slate-400 truncate">
                                {p.batch} · {p.category}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums shrink-0">
                            {formatCurrency(p.soldPrice || 0, currency)}
                          </span>
                        </div>
                        {(jerseyTag || p.mobileNumber) && (
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-slate-300 font-mono">
                            <span className="truncate">{jerseyTag || 'No jersey info'}</span>
                            {p.mobileNumber && (
                              <a
                                href={`tel:${p.mobileNumber.replace(/[^\d+]/g, '')}`}
                                className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 shrink-0"
                              >
                                <Phone className="w-3 h-3" />
                                <span>{p.mobileNumber}</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: MY SQUAD */}
        {activeTab === 'squad' && (
          <section className="bg-[#111622] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-display font-bold text-white">
                {myTeam.name} Squad ({mySquad.length}/{myTeam.maxSquadSize})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {authToken && (
                  <button
                    type="button"
                    disabled={mySquad.length === 0 || exportingCsv}
                    onClick={() => void downloadMySquadCsv()}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/35 disabled:opacity-40 text-xs font-semibold text-emerald-300 flex items-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>{exportingCsv ? 'Downloading...' : 'Download Excel / CSV'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSquadCardModal(true)}
                  className="px-3.5 py-2 rounded-lg bg-[#090C12] hover:bg-slate-800 border border-white/15 hover:border-amber-400/50 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-2 whitespace-nowrap transition-colors"
                >
                  <ImageDown className="w-4 h-4 text-amber-400" />
                  <span>Official Squad Card (.PNG)</span>
                </button>
              </div>
            </div>
            {csvNotice && (
              <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3.5 py-2">
                {csvNotice}
              </p>
            )}
            {showSquadCardModal && (
              <OfficialSquadCardModal
                team={myTeam}
                snapshot={snapshot}
                canEdit={false}
                onClose={() => setShowSquadCardModal(false)}
              />
            )}
            {mySquad.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">
                No players acquired yet. Win bids on the Bidding Desk to build your squad.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {mySquad.map((p) => {
                  const cleanPhone = p.mobileNumber
                    ? p.mobileNumber.replace(/[^\d+]/g, '')
                    : '';
                  const isCopied = copiedPhoneId === p.id;
                  return (
                    <div
                      key={p.id}
                      className="p-4 rounded-xl bg-[#090C12] border border-white/10 flex flex-col gap-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar name={p.name} photo={p.photo} size="md" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white break-words">
                              {p.name}
                            </p>
                            <p className="text-xs text-slate-400">
                              {p.batch} · {p.category}
                              {p.playingStyle ? ` · ${p.playingStyle}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-mono font-bold text-emerald-400 tabular-nums shrink-0">
                          {formatCurrency(p.soldPrice || 0, currency)}
                        </span>
                      </div>

                      <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs">
                        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                          <div>
                            <p className="text-[11px] text-slate-500">Category</p>
                            <p className="text-slate-200 font-medium">{p.category || '—'}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Age</p>
                            <p className="text-slate-200 font-mono">
                              {p.age ? `${p.age} yrs` : '—'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Jersey Number</p>
                            <p className="text-amber-400 font-mono font-semibold">
                              {p.jerseyNumber ? `#${p.jerseyNumber}` : 'Not set'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Jersey Size</p>
                            <p className="text-slate-200 font-mono">
                              {p.jerseySize || 'Not set'}
                            </p>
                          </div>
                          <div className="col-span-2 flex items-center gap-2 min-w-0">
                            <Shirt className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span className="text-[11px] text-slate-500 shrink-0">
                              Jersey Name:
                            </span>
                            <span className="text-slate-200 font-medium truncate">
                              {p.jerseyName || 'Not set'}
                            </span>
                          </div>
                          {p.registrationCode && (
                            <div className="col-span-2 flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-slate-500">Reg. Code</span>
                              <span className="font-mono text-slate-300">
                                {p.registrationCode}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="pt-2.5 border-t border-white/10">
                          <p className="text-[11px] text-slate-500 mb-1.5">Player Contact</p>
                          {p.mobileNumber ? (
                            <div className="flex items-center gap-2">
                              <a
                                href={`tel:${cleanPhone}`}
                                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-mono font-semibold flex items-center justify-center gap-2 transition-colors"
                              >
                                <Phone className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{p.mobileNumber}</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopyPhone(p.id, p.mobileNumber || '')}
                                aria-label={`Copy ${p.name}'s phone number`}
                                className="px-3 py-2 rounded-lg bg-[#111622] hover:bg-slate-800 border border-white/15 text-slate-200 flex items-center gap-1.5 shrink-0 transition-colors"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                    <span className="text-[11px] text-emerald-400">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span className="text-[11px]">Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-500 italic">
                              No mobile number recorded for this player. Contact Host Admin.
                            </p>
                          )}
                        </div>

                        {p.notes && (
                          <div className="pt-2 border-t border-white/10">
                            <p className="text-[11px] text-slate-500 mb-0.5">Notes</p>
                            <p className="text-slate-300 leading-relaxed break-words">
                              {p.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: PLAYER POOL (PUBLIC INFO ONLY — PRIVATE DETAILS RESTRICTED TO MY SQUAD) */}
        {activeTab === 'pool' && (
          <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search pool..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#090C12] border border-white/10">
                {(['all', 'available', 'sold', 'unsold'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPoolFilter(st)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap ${
                      poolFilter === st ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredPool.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">
                No players match your filter.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {filteredPool.map((p) => {
                  const buyer = teams.find((t) => t.id === p.soldToTeamId);
                  return (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{p.name}</p>
                          <p className="text-xs text-slate-400 truncate">
                            {p.batch} · {p.category} · Base {formatCurrency(p.basePrice, currency)}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono shrink-0">
                        {p.status === 'sold' ? (
                          <span className="text-emerald-400">
                            {buyer?.shortCode} · {formatCurrency(p.soldPrice || 0, currency)}
                          </span>
                        ) : p.status === 'live' ? (
                          <span className="text-amber-400 font-semibold">Live</span>
                        ) : p.status === 'unsold' ? (
                          <span className="text-red-400">Unsold</span>
                        ) : (
                          <span className="text-slate-400">Available</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: STANDINGS */}
        {activeTab === 'standings' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teams.map((t) => {
              const count = getTeamSquadCount(t.id, players);
              return (
                <div
                  key={t.id}
                  className="bg-[#111622] border border-white/10 rounded-xl p-5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <TeamBadge team={t} size="md" />
                    <div>
                      <p className="text-base font-display font-bold text-white">{t.name}</p>
                      <p className="text-xs text-slate-400 font-mono">
                        Squad: {count} / {t.maxSquadSize}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Remaining Purse</p>
                    <p className="text-lg font-mono font-bold text-amber-400 tabular-nums">
                      {formatCurrency(t.purseRemaining, currency)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
