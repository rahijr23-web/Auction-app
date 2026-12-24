import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, LogOut, Maximize2, Volume2, VolumeX } from 'lucide-react';
import { formatCurrency, getTeamSquadCount, type AuctionSnapshot } from '../types/auction';
import { Auction3DShowcase } from './Auction3DShowcase';
import { ConfettiBurst } from './ConfettiBurst';
import { PlayerAvatar } from './PlayerAvatar';
import { ThreeDotMenu } from './ThreeDotMenu';
import { playAuctionSound } from '../utils/soundEffects';

interface StageDisplayViewProps {
  snapshot: AuctionSnapshot;
  onLogout: () => void;
}

function TeamShieldBadge({
  shortCode,
  color,
  logo,
  size = 'md',
}: {
  shortCode: string;
  color: string;
  logo?: string;
  size?: 'md' | 'lg';
}) {
  const dims = size === 'lg' ? 'w-20 h-24' : 'w-14 h-16';
  const textSize = size === 'lg' ? 'text-lg' : 'text-sm';
  if (logo) {
    const imgBox = size === 'lg' ? 'w-24 h-24 rounded-2xl' : 'w-16 h-16 rounded-xl';
    return (
      <div
        className={`relative overflow-hidden border-2 bg-[#090C12] shrink-0 flex items-center justify-center shadow-lg ${imgBox}`}
        style={{ borderColor: color }}
      >
        <img
          src={logo}
          alt={shortCode}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${dims}`}>
      <svg viewBox="0 0 64 76" className="w-full h-full drop-shadow-lg" aria-hidden="true">
        <path
          d="M32 3L6 13v23c0 17.5 11.2 31.6 26 37 14.8-5.4 26-19.5 26-37V13L32 3z"
          fill={color}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="2.5"
        />
      </svg>
      <span
        className={`relative z-10 font-mono font-extrabold text-slate-950 tracking-tight -mt-1 ${textSize}`}
      >
        {shortCode}
      </span>
    </div>
  );
}

export function StageDisplayView({ snapshot, onLogout }: StageDisplayViewProps) {
  const { settings, teams, players, auction } = snapshot;
  const currency = settings.currencySymbol;
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [show3DModal, setShow3DModal] = useState(false);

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

  const currentPlayer = useMemo(
    () => players.find((p) => p.id === auction.currentPlayerId) ?? null,
    [players, auction.currentPlayerId],
  );

  const leadingTeam = useMemo(
    () => teams.find((t) => t.id === auction.highestBidderTeamId) ?? null,
    [teams, auction.highestBidderTeamId],
  );

  const stampTeam = useMemo(
    () => teams.find((t) => t.id === auction.lastStampTeamId) ?? null,
    [teams, auction.lastStampTeamId],
  );

  const lastSoldPlayer = useMemo(() => {
    const sold = players.filter((p) => p.status === 'sold');
    return sold.length > 0 ? sold[sold.length - 1] : null;
  }, [players]);

  const lastSoldBuyer = useMemo(
    () => (lastSoldPlayer ? teams.find((t) => t.id === lastSoldPlayer.soldToTeamId) ?? null : null),
    [lastSoldPlayer, teams],
  );

  const soldCount = players.filter((p) => p.status === 'sold').length;
  const availableCount = players.filter((p) => p.status === 'available').length;

  // Circular countdown ring geometry
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const timerRatio =
    auction.timerDuration > 0
      ? Math.max(0, Math.min(1, auction.timerSeconds / auction.timerDuration))
      : 0;
  const strokeDashoffset = ringCircumference * (1 - timerRatio);
  const isUrgentTimer = auction.timerSeconds <= 5;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 relative overflow-hidden flex flex-col justify-between">
      {/* Subtle Atmospheric Stage Backdrop */}
      <img
        src="/src/assets/images/auction_stage_backdrop_1797490275782.jpg"
        alt="Stage Arena"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07090E]/85 via-[#07090E]/75 to-[#07090E] pointer-events-none" />

      {/* Confetti Burst on SOLD */}
      <ConfettiBurst
        active={auction.status === 'sold_stamp'}
        accentColor={stampTeam?.color || '#EAB308'}
      />

      {/* Subtle Unobtrusive Corner Controls (Accessible on Touch & Hover) */}
      <div className="fixed top-4 right-4 z-40 flex items-center gap-2 opacity-60 hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={() => setSoundEnabled((s) => !s)}
          className="px-3 py-2 rounded-lg bg-slate-900/90 border border-white/15 text-xs font-medium text-slate-200 hover:text-white flex items-center gap-1.5"
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" />
          )}
          <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
        </button>
        <ThreeDotMenu
          label="Stage display options"
          buttonClassName="p-2 rounded-lg bg-slate-900/90 border border-white/15 text-slate-200 hover:text-white hover:border-white/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          items={[
            {
              id: 'toggle-sound',
              label: soundEnabled ? 'Mute Sound' : 'Unmute Sound',
              icon: soundEnabled ? VolumeX : Volume2,
              onClick: () => setSoundEnabled((s) => !s),
            },
            {
              id: 'trophy-3d',
              label: '3D Trophy Showcase',
              icon: Box,
              onClick: () => setShow3DModal(true),
            },
            {
              id: 'fullscreen',
              label: 'Toggle Fullscreen',
              icon: Maximize2,
              onClick: toggleFullscreen,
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

      {/* Top Broadcast Header */}
      <header className="relative z-10 px-8 lg:px-14 pt-6 pb-4 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-4 min-w-0">
          {settings.leagueLogo && (
            <img
              src={settings.leagueLogo}
              alt="League Logo"
              className="w-14 h-14 object-contain rounded-lg shrink-0"
            />
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-amber-400">
              Official Live Auction Broadcast
            </p>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight truncate">
              {settings.tournamentName}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-10 text-right font-mono tabular-nums">
          <div>
            <p className="text-xs text-slate-400 font-sans">Sold</p>
            <p className="text-2xl font-bold text-emerald-400">{soldCount}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 font-sans">Remaining</p>
            <p className="text-2xl font-bold text-white">{availableCount}</p>
          </div>
        </div>
      </header>

      {/* Center Stage Lot Showcase */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-8 lg:px-14 py-6">
        {!currentPlayer ? (
          <div className="max-w-3xl w-full text-center space-y-6 py-12">
            <p className="text-sm font-medium text-amber-400">Standby</p>
            <h2 className="text-4xl lg:text-6xl font-display font-bold text-white tracking-tight text-balance">
              Awaiting Next Player Lot
            </h2>
            <p className="text-base lg:text-lg text-slate-300">
              {availableCount} registered players ready in the pool across {teams.length} franchises.
            </p>
            {lastSoldPlayer && lastSoldBuyer && (
              <div className="mt-8 inline-flex items-center gap-5 px-6 py-4 rounded-2xl bg-[#0F1420]/90 border border-white/15 text-left">
                <PlayerAvatar name={lastSoldPlayer.name} photo={lastSoldPlayer.photo} size="md" />
                <div>
                  <p className="text-xs text-emerald-400 font-medium">Latest Confirmed Signing</p>
                  <p className="text-base font-display font-bold text-white">
                    {lastSoldPlayer.name} → {lastSoldBuyer.name}
                  </p>
                  <p className="text-sm font-mono font-bold text-amber-400 tabular-nums">
                    {formatCurrency(lastSoldPlayer.soldPrice || 0, currency)}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="relative w-full max-w-6xl bg-[#0F1420]/95 border border-white/15 rounded-2xl p-8 lg:p-11 overflow-hidden">
            {/* SOLD / UNSOLD Stamp & Team Badge Celebration Overlay */}
            {(auction.status === 'sold_stamp' || auction.status === 'unsold_stamp') && (
              <div className="absolute inset-0 z-20 bg-[#07090E]/90 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-8 text-center">
                {auction.status === 'sold_stamp' && stampTeam && (
                  <div
                    className="absolute inset-0 opacity-25 pointer-events-none"
                    style={{
                      background: `radial-gradient(circle at center, ${stampTeam.color}, transparent 70%)`,
                    }}
                  />
                )}
                <div
                  className={`relative z-10 animate-stage-stamp px-12 py-4 rounded-2xl border-4 font-display font-extrabold text-5xl lg:text-7xl tracking-wider ${
                    auction.status === 'sold_stamp'
                      ? 'border-emerald-400 text-emerald-400 bg-emerald-500/10'
                      : 'border-red-400 text-red-400 bg-red-500/10'
                  }`}
                >
                  {auction.status === 'sold_stamp' ? 'SOLD' : 'UNSOLD'}
                </div>

                {auction.status === 'sold_stamp' && stampTeam ? (
                  <div className="relative z-10 mt-8 flex flex-col items-center gap-5">
                    <div className="flex items-center gap-6">
                      <PlayerAvatar
                        name={currentPlayer.name}
                        photo={currentPlayer.photo}
                        size="lg"
                        className="border-2 border-emerald-400/60"
                      />
                      <TeamShieldBadge
                        shortCode={stampTeam.shortCode}
                        color={stampTeam.color}
                        logo={stampTeam.logo}
                        size="lg"
                      />
                    </div>
                    <div>
                      <p className="text-2xl lg:text-4xl font-display font-bold text-white">
                        {currentPlayer.name} joins {stampTeam.name}
                      </p>
                      <p className="mt-2 text-3xl lg:text-5xl font-mono font-bold text-amber-400 tabular-nums">
                        {formatCurrency(auction.lastStampAmount, currency)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="relative z-10 mt-6 text-xl lg:text-2xl font-display font-semibold text-slate-300">
                    {currentPlayer.name} moves to the Unsold Pool
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left 5 Cols: Themed Player Profile Card */}
              <div className="lg:col-span-5 flex flex-col items-center lg:items-start gap-5 p-6 rounded-2xl bg-[#07090E]/85 border border-white/10">
                <div className="relative">
                  <PlayerAvatar
                    name={currentPlayer.name}
                    photo={currentPlayer.photo}
                    size="xl"
                    className="rounded-2xl border-amber-400/30"
                  />
                  {currentPlayer.jerseyNumber && (
                    <div className="absolute -bottom-3 -right-3 px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-mono font-extrabold text-base shadow-lg">
                      #{currentPlayer.jerseyNumber}
                    </div>
                  )}
                </div>

                <div className="text-center lg:text-left w-full pt-2">
                  <p className="text-sm text-amber-400 font-medium">
                    Lot #{currentPlayer.lotOrder} · {currentPlayer.batch} ·{' '}
                    {currentPlayer.category}
                  </p>
                  <h2 className="mt-1.5 text-3xl lg:text-4xl font-display font-bold text-white tracking-tight">
                    {currentPlayer.name}
                  </h2>
                  {currentPlayer.notes && (
                    <p className="mt-2 text-sm text-slate-300">{currentPlayer.notes}</p>
                  )}
                  <div className="mt-4 pt-4 border-t border-white/10 flex items-baseline justify-between gap-4">
                    <span className="text-xs text-slate-400">Base Price</span>
                    <span className="text-xl font-mono font-bold text-slate-100 tabular-nums">
                      {formatCurrency(currentPlayer.basePrice, currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right 7 Cols: Live Bid, Leading Team Shield, Animated Circular Countdown */}
              <div className="lg:col-span-7 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
                  {/* Current Highest Bid */}
                  <div
                    key={`bid-${auction.currentBid}-${auction.highestBidderTeamId ?? 'base'}`}
                    className="sm:col-span-7 animate-bid-flash p-6 rounded-2xl bg-[#07090E] border border-amber-400/40 flex flex-col justify-center"
                  >
                    <p className="text-xs font-medium text-amber-300">
                      {auction.highestBidderTeamId ? 'Current Highest Bid' : 'Opening Ask'}
                    </p>
                    <p className="mt-2 text-5xl lg:text-6xl font-mono font-bold text-amber-400 tabular-nums tracking-tight">
                      {formatCurrency(
                        auction.highestBidderTeamId
                          ? auction.currentBid
                          : currentPlayer.basePrice,
                        currency,
                      )}
                    </p>
                  </div>

                  {/* Large Animated Circular Countdown Ring */}
                  <div className="sm:col-span-5 p-5 rounded-2xl bg-[#07090E] border border-white/10 flex flex-col items-center justify-center">
                    <div className="relative w-28 h-28 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                        <circle
                          cx="60"
                          cy="60"
                          r={ringRadius}
                          fill="none"
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth="8"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r={ringRadius}
                          fill="none"
                          stroke={isUrgentTimer ? '#EF4444' : '#F59E0B'}
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={strokeDashoffset}
                          className="transition-all duration-300"
                        />
                      </svg>
                      <span
                        className={`absolute text-3xl font-mono font-bold tabular-nums ${
                          isUrgentTimer ? 'text-red-400' : 'text-white'
                        }`}
                      >
                        {auction.timerSeconds}s
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      {auction.status === 'paused'
                        ? 'Timer Paused'
                        : auction.timerSeconds === 0
                          ? 'Time Elapsed'
                          : '+5s Anti-Snipe Clock'}
                    </p>
                  </div>
                </div>

                {/* Leading Franchise Banner + Shield Emblem */}
                <div
                  key={`lead-${leadingTeam?.id ?? 'open'}-${auction.currentBid}`}
                  className="animate-bid-flash p-6 rounded-2xl bg-[#07090E] border flex items-center justify-between gap-5"
                  style={{
                    borderColor: leadingTeam ? `${leadingTeam.color}88` : 'rgba(255,255,255,0.1)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">Leading Franchise</p>
                    <p className="mt-1 text-2xl lg:text-4xl font-display font-bold text-white truncate">
                      {leadingTeam ? leadingTeam.name : 'Awaiting Opening Bid'}
                    </p>
                  </div>
                  {leadingTeam && (
                    <TeamShieldBadge
                      shortCode={leadingTeam.shortCode}
                      color={leadingTeam.color}
                      logo={leadingTeam.logo}
                      size="md"
                    />
                  )}
                </div>

                {/* Recent Bid Trail */}
                {auction.bids.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {auction.bids.slice(0, 4).map((b, idx) => (
                      <div
                        key={b.id}
                        className={`px-3.5 py-2.5 rounded-xl border ${
                          idx === 0
                            ? 'bg-amber-500/10 border-amber-400/40'
                            : 'bg-[#07090E]/70 border-white/10'
                        }`}
                      >
                        <p className="text-xs text-slate-300 truncate">{b.teamName}</p>
                        <p className="text-sm font-mono font-bold text-white tabular-nums mt-0.5">
                          {formatCurrency(b.amount, currency)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Franchise Remaining Budget Bar */}
      <footer className="relative z-10 px-4 sm:px-8 lg:px-14 py-4 border-t border-white/10 bg-[#07090E]/95">
        <div
          className={`grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-2 ${
            teams.length <= 2
              ? 'lg:grid-cols-2'
              : teams.length === 3
                ? 'lg:grid-cols-3'
                : teams.length === 4
                  ? 'lg:grid-cols-4'
                  : 'lg:grid-cols-3 xl:grid-cols-6'
          }`}
        >
          {teams.map((t) => {
            const count = getTeamSquadCount(t.id, players);
            const isLeading = leadingTeam?.id === t.id;
            const budgetRatio =
              t.purseTotal > 0 ? Math.max(0, Math.min(100, (t.purseRemaining / t.purseTotal) * 100)) : 0;

            return (
              <div
                key={t.id}
                className={`px-4 py-3 rounded-xl border transition-colors ${
                  isLeading
                    ? 'bg-amber-500/10 border-amber-400/60'
                    : 'bg-[#0F1420] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-display font-bold text-white truncate">
                    {t.name}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {t.shortCode}
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono tabular-nums">
                  <span className="text-sm font-bold text-amber-400">
                    {formatCurrency(t.purseRemaining, currency)}
                  </span>
                  <span className="text-xs text-slate-400">
                    {count}/{t.maxSquadSize}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${budgetRatio}%`, backgroundColor: t.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </footer>

      {show3DModal && (
        <Auction3DShowcase
          tournamentName={settings.tournamentName}
          currencySymbol={currency}
          leadingTeamName={leadingTeam?.name}
          currentBid={auction.currentBid}
          currentPlayerName={currentPlayer?.name}
          onClose={() => setShow3DModal(false)}
        />
      )}
    </div>
  );
}
