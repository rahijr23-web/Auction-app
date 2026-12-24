import { useMemo, useState } from 'react';
import { Box, Eye, LogOut, Maximize2, Search, Trophy, Users } from 'lucide-react';
import { formatCurrency, getTeamSquadCount, type AuctionSnapshot } from '../types/auction';
import { Auction3DShowcase } from './Auction3DShowcase';
import { PlayerAvatar } from './PlayerAvatar';
import { TeamBadge } from './TeamBadge';
import { ThreeDotMenu } from './ThreeDotMenu';

interface PublicViewerViewProps {
  snapshot: AuctionSnapshot;
  connectionState: string;
  onLogout: () => void;
}

type ViewerTab = 'live' | 'pool' | 'teams';

export function PublicViewerView({
  snapshot,
  connectionState,
  onLogout,
}: PublicViewerViewProps) {
  const [activeTab, setActiveTab] = useState<ViewerTab>('live');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'sold' | 'unsold'>('all');
  const [show3DModal, setShow3DModal] = useState(false);

  const { settings, teams, players, auction } = snapshot;
  const currency = settings.currencySymbol;

  const currentPlayer = useMemo(
    () => players.find((p) => p.id === auction.currentPlayerId) ?? null,
    [players, auction.currentPlayerId],
  );
  const leadingTeam = useMemo(
    () => teams.find((t) => t.id === auction.highestBidderTeamId) ?? null,
    [teams, auction.highestBidderTeamId],
  );

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return players.filter((p) => {
      if (p.status === 'pool') return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.batch.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [players, searchQuery, statusFilter]);

  const recentSales = useMemo(
    () => players.filter((p) => p.status === 'sold').slice(-8).reverse(),
    [players],
  );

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
          aria-label="Viewer Sections"
        >
          {(
            [
              ['live', 'Live Stage'],
              ['pool', 'Player Pool'],
              ['teams', 'Teams & Purses'],
            ] as Array<[ViewerTab, string]>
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
            label="Spectator view options"
            items={[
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
                id: 'nav-live',
                label: 'Live Stage',
                icon: Eye,
                dividerBefore: true,
                onClick: () => setActiveTab('live'),
              },
              {
                id: 'nav-pool',
                label: 'Player Pool',
                icon: Users,
                onClick: () => setActiveTab('pool'),
              },
              {
                id: 'nav-teams',
                label: 'Teams & Purses',
                icon: Trophy,
                onClick: () => setActiveTab('teams'),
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

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Eye className="w-3.5 h-3.5 text-slate-400" />
            <span>Read-Only Spectator View</span>
            <span aria-hidden="true">·</span>
            <span className={connectionState === 'connected' ? 'text-emerald-400' : 'text-amber-400'}>
              {connectionState === 'connected' ? 'Live Sync Active' : 'Reconnecting'}
            </span>
          </div>
          <div className="font-mono tabular-nums">
            Total {players.filter((p) => p.status !== 'pool').length} · Sold{' '}
            {players.filter((p) => p.status === 'sold').length} · Available{' '}
            {players.filter((p) => p.status === 'available').length}
          </div>
        </div>

        {activeTab === 'live' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 bg-[#111622] border border-white/10 rounded-xl p-6">
              {!currentPlayer ? (
                <div className="py-14 text-center space-y-2">
                  <p className="text-lg font-display font-bold text-white">
                    Between Lots — Standby
                  </p>
                  <p className="text-sm text-slate-400">
                    Next player will appear here automatically as soon as the Host opens bidding.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/10">
                    <div className="flex items-center gap-4 min-w-0">
                      <PlayerAvatar
                        name={currentPlayer.name}
                        photo={currentPlayer.photo}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <p className="text-xs text-slate-400">
                          Lot #{currentPlayer.lotOrder} · {currentPlayer.batch} ·{' '}
                          {currentPlayer.category}
                        </p>
                        <h2 className="mt-1 text-2xl font-display font-bold text-white truncate">
                          {currentPlayer.name}
                        </h2>
                        <p className="mt-1 text-xs font-mono text-slate-300 tabular-nums">
                          Base {formatCurrency(currentPlayer.basePrice, currency)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-400">Clock</p>
                      <p className="text-3xl font-mono font-bold text-white tabular-nums">
                        {auction.timerSeconds}s
                      </p>
                    </div>
                  </div>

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
                    </div>

                    <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                      <p className="text-xs text-slate-400">Leading Franchise</p>
                      <p className="mt-1 text-xl font-display font-bold text-white">
                        {leadingTeam ? leadingTeam.name : 'No Bids Yet'}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {auction.status === 'sold_stamp'
                          ? 'Confirmed SOLD'
                          : auction.status === 'unsold_stamp'
                            ? 'Marked UNSOLD'
                            : auction.status === 'paused'
                              ? 'Paused'
                              : 'Bidding Open'}
                      </p>
                    </div>
                  </div>

                  {auction.bids.length > 0 && (
                    <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[#090C12]">
                      {auction.bids.slice(0, 5).map((b) => (
                        <div
                          key={b.id}
                          className="px-3.5 py-2.5 flex items-center justify-between text-xs"
                        >
                          <span className="text-slate-200 font-medium">{b.teamName}</span>
                          <span className="font-mono font-semibold text-amber-400 tabular-nums">
                            {formatCurrency(b.amount, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
              <h3 className="text-base font-display font-bold text-white">Recent Completed Sales</h3>
              {recentSales.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  No players sold yet in this session.
                </p>
              ) : (
                <div className="divide-y divide-white/10">
                  {recentSales.map((p) => {
                    const buyer = teams.find((t) => t.id === p.soldToTeamId);
                    return (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{p.name}</p>
                            <p className="text-xs text-slate-400 truncate">
                              {buyer?.name || 'Team'} · {p.category}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-mono font-semibold text-emerald-400 tabular-nums shrink-0">
                          {formatCurrency(p.soldPrice || 0, currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'pool' && (
          <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search players..."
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
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap ${
                      statusFilter === st ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-white/10">
              {filteredPlayers.map((p) => {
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
          </section>
        )}

        {activeTab === 'teams' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teams.map((t) => {
              const squad = players.filter((p) => p.status === 'sold' && p.soldToTeamId === t.id);
              return (
                <div
                  key={t.id}
                  className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <TeamBadge team={t} size="md" />
                      <div>
                        <h3 className="text-base font-display font-bold text-white">{t.name}</h3>
                        <p className="text-xs text-slate-400 font-mono">
                          Squad: {getTeamSquadCount(t.id, players)} / {t.maxSquadSize}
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

                  {squad.length > 0 && (
                    <div className="pt-3 border-t border-white/10 space-y-1.5">
                      {squad.map((sp) => (
                        <div key={sp.id} className="flex items-center justify-between text-xs">
                          <span className="text-slate-200">{sp.name}</span>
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
        )}
      </main>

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
