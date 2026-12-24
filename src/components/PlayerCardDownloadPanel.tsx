import { useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  IdCard,
  ImagePlus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { formatCurrency, type AuctionSettings, type PlayerProfile } from '../types/auction';
import {
  formatCardPlayerId,
  formatCardRole,
  resolveLeagueBranding,
} from '../utils/branding';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { PlayerAvatar } from './PlayerAvatar';
import {
  downloadPlayerProfileCardPng,
  PlayerProfileCard,
} from './PlayerProfileCard';

interface PlayerCardDownloadPanelProps {
  settings: AuctionSettings;
  players: PlayerProfile[];
  onGoToRoster: () => void;
}

const ROLE_OPTIONS = ['ALLROUNDER', 'BATSMAN', 'BOWLER', 'WICKETKEEPER'] as const;

export function PlayerCardDownloadPanel({
  settings,
  players,
  onGoToRoster,
}: PlayerCardDownloadPanelProps) {
  const branding = resolveLeagueBranding(settings, null);
  const currency = settings.currencySymbol || '৳';

  const [mode, setMode] = useState<'approved' | 'custom'>('approved');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerProfile | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [downloadErr, setDownloadErr] = useState<string | null>(null);

  // Modal quick overrides for the selected approved player
  const [modalRole, setModalRole] = useState('ALLROUNDER');
  const [modalPlayerId, setModalPlayerId] = useState('#ZBSM01');
  const [modalBasePrice, setModalBasePrice] = useState('');
  const modalCardRef = useRef<HTMLDivElement | null>(null);

  // Custom Card Generator form state
  const [customLeagueName, setCustomLeagueName] = useState(branding.leagueName);
  const [customLeagueLogo, setCustomLeagueLogo] = useState(branding.leagueLogo);
  const [customPhoto, setCustomPhoto] = useState('');
  const [customName, setCustomName] = useState('MOBAROK AKONDO');
  const [customRole, setCustomRole] = useState<string>('ALLROUNDER');
  const [customId, setCustomId] = useState('#ZBSM24');
  const [customPrice, setCustomPrice] = useState(`${currency}5,000`);
  const customCardRef = useRef<HTMLDivElement | null>(null);

  const pendingCount = useMemo(
    () => players.filter((p) => p.status === 'pool').length,
    [players],
  );

  const approvedPlayers = useMemo(
    () => players.filter((p) => p.status !== 'pool'),
    [players],
  );

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return approvedPlayers;
    return approvedPlayers.filter((p, idx) => {
      const idLabel = formatCardPlayerId(p, idx).toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        formatCardRole(p.category).toLowerCase().includes(q) ||
        idLabel.includes(q)
      );
    });
  }, [approvedPlayers, searchQuery]);

  const openPlayerModal = (player: PlayerProfile, index: number) => {
    setSelectedPlayer(player);
    setModalRole(formatCardRole(player.category));
    setModalPlayerId(formatCardPlayerId(player, index));
    setModalBasePrice(formatCurrency(player.basePrice, currency));
    setDownloadMsg(null);
    setDownloadErr(null);
  };

  const handleDownloadFromRef = async (refEl: HTMLElement | null, name: string) => {
    if (!refEl || downloading) return;
    setDownloading(true);
    setDownloadMsg(null);
    setDownloadErr(null);
    try {
      const filename = await downloadPlayerProfileCardPng(refEl, name);
      setDownloadMsg(`Downloaded ${filename} (960 × 1200 high-resolution PNG).`);
    } catch (err) {
      setDownloadErr(
        err instanceof Error ? err.message : 'Unable to export PNG card. Please try again.',
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleCustomImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    maxDim: number,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDownloadErr(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, maxDim, 0.88);
      setter(dataUrl);
    } catch (err) {
      setDownloadErr(err instanceof Error ? err.message : 'Could not read image.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <div className="bg-[#111622] border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <IdCard className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-display font-bold text-white">
              Player Card Download &amp; Generator
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {approvedPlayers.length} approved player{approvedPlayers.length === 1 ? '' : 's'} ready
              for one-click poster export.
              {pendingCount > 0 && (
                <>
                  {' '}
                  <button
                    type="button"
                    onClick={onGoToRoster}
                    className="text-amber-400 hover:text-amber-300 underline font-semibold"
                  >
                    {pendingCount} pending approval
                  </button>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-[#090C12] border border-white/10 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('approved')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'approved'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Approved Players ({approvedPlayers.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setCustomLeagueName(branding.leagueName);
              setCustomLeagueLogo(branding.leagueLogo);
              setDownloadMsg(null);
              setDownloadErr(null);
              setMode('custom');
            }}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'custom'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Custom Generator
          </button>
        </div>
      </div>

      {mode === 'approved' ? (
        <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search approved players by name, role, or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <p className="text-xs text-slate-400">
              Click any player to preview and download their poster PNG
            </p>
          </div>

          {filteredPlayers.length === 0 ? (
            <div className="py-12 text-center space-y-3 border border-dashed border-white/10 rounded-xl">
              <p className="text-sm text-slate-300 font-semibold">
                {approvedPlayers.length === 0
                  ? 'No approved players yet.'
                  : 'No approved players match your search.'}
              </p>
              {approvedPlayers.length === 0 && (
                <button
                  type="button"
                  onClick={onGoToRoster}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs"
                >
                  Approve Pending Players in Roster
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredPlayers.map((player, idx) => {
                const playerIdLabel = formatCardPlayerId(player, idx);
                const roleLabel = formatCardRole(player.category);
                return (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => openPlayerModal(player, idx)}
                    className="group p-4 rounded-xl bg-[#090C12] border border-white/10 hover:border-sky-400/60 text-left flex items-center gap-3.5 transition-all"
                  >
                    <PlayerAvatar name={player.name} photo={player.photo} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate group-hover:text-sky-300 transition-colors">
                        {player.name}
                      </p>
                      <p className="text-xs text-sky-400 font-medium truncate mt-0.5">
                        {roleLabel}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 mt-1">
                        {playerIdLabel} · {formatCurrency(player.basePrice, currency)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* Standalone Custom Card Generator (exact PDF form + preview) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#111622] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-white/10">
              <SlidersHorizontal className="w-4 h-4 text-sky-400" />
              <h3 className="text-base font-display font-bold text-white">
                Player Profile Card Form
              </h3>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                League Name
              </label>
              <input
                type="text"
                value={customLeagueName}
                onChange={(e) => setCustomLeagueName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="px-3 py-2.5 rounded-lg bg-[#090C12] hover:bg-slate-800 border border-white/15 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                <ImagePlus className="w-3.5 h-3.5 text-sky-400" />
                <span>{customLeagueLogo ? 'Change Logo' : 'League Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleCustomImage(e, setCustomLeagueLogo, 320)}
                  className="hidden"
                />
              </label>
              <label className="px-3 py-2.5 rounded-lg bg-[#090C12] hover:bg-slate-800 border border-white/15 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                <span>{customPhoto ? 'Change Photo' : 'Player Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleCustomImage(e, setCustomPhoto, 480)}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Player Name
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Role / Style
              </label>
              <select
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Player ID
                </label>
                <input
                  type="text"
                  value={customId}
                  onChange={(e) => setCustomId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Base Price
                </label>
                <input
                  type="text"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            {downloadMsg && (
              <p className="text-xs text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{downloadMsg}</span>
              </p>
            )}
            {downloadErr && <p className="text-xs text-red-300">{downloadErr}</p>}

            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownloadFromRef(customCardRef.current, customName)}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-blue-600 to-sky-400 hover:opacity-95 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-opacity"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Exporting PNG...' : 'Download Card as PNG'}</span>
            </button>
          </div>

          <div className="lg:col-span-7 bg-[#111622] border border-white/10 rounded-xl p-6 flex flex-col items-center gap-3">
            <div className="w-full flex justify-center overflow-hidden">
              <div className="origin-top scale-[0.64] sm:scale-[0.82] xl:scale-[0.95] -mb-[216px] sm:-mb-[108px] xl:-mb-[30px]">
                <PlayerProfileCard
                  ref={customCardRef}
                  leagueName={customLeagueName}
                  leagueLogo={customLeagueLogo}
                  cardHeaderTitle={branding.cardHeaderTitle}
                  stampText={branding.cardStampText}
                  playerPhoto={customPhoto}
                  playerName={customName}
                  roleLabel={customRole}
                  playerIdLabel={customId}
                  basePriceLabel={customPrice}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Card Preview Modal for Any Approved Player */}
      {selectedPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedPlayer(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#111622] border border-white/15 rounded-2xl p-5 sm:p-6 space-y-5 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <h3 className="text-base font-display font-bold text-white">
                  {selectedPlayer.name} — Profile Card
                </h3>
                <p className="text-xs text-slate-400">
                  Synced with global League Branding · High-resolution PNG export (960 × 1200)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayer(null)}
                aria-label="Close card preview"
                className="p-2 rounded-lg border border-white/15 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Role Label
                </label>
                <input
                  type="text"
                  value={modalRole}
                  onChange={(e) => setModalRole(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#090C12] border border-white/15 text-xs uppercase text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Player ID
                </label>
                <input
                  type="text"
                  value={modalPlayerId}
                  onChange={(e) => setModalPlayerId(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#090C12] border border-white/15 text-xs font-mono uppercase text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Base Price
                </label>
                <input
                  type="text"
                  value={modalBasePrice}
                  onChange={(e) => setModalBasePrice(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#090C12] border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div className="w-full flex justify-center overflow-hidden py-1">
              <div className="origin-top scale-[0.58] sm:scale-[0.76] -mb-[252px] sm:-mb-[144px]">
                <PlayerProfileCard
                  ref={modalCardRef}
                  leagueName={branding.leagueName}
                  leagueLogo={branding.leagueLogo}
                  cardHeaderTitle={branding.cardHeaderTitle}
                  stampText={branding.cardStampText}
                  playerPhoto={selectedPlayer.photo}
                  playerName={selectedPlayer.name}
                  roleLabel={modalRole}
                  playerIdLabel={modalPlayerId}
                  basePriceLabel={modalBasePrice}
                />
              </div>
            </div>

            {downloadMsg && (
              <div className="px-3.5 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{downloadMsg}</span>
              </div>
            )}
            {downloadErr && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200"
              >
                {downloadErr}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setSelectedPlayer(null)}
                className="px-4 py-2.5 rounded-lg border border-white/15 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Close
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() =>
                  void handleDownloadFromRef(modalCardRef.current, selectedPlayer.name)
                }
                className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-sky-400 hover:opacity-95 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 transition-opacity"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'Exporting PNG...' : 'Download PNG'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
