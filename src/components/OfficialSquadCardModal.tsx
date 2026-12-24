import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ImageDown,
  Pencil,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import {
  formatCurrency,
  type AuctionSnapshot,
  type PlayerProfile,
  type Team,
} from '../types/auction';
import {
  exportSquadCardDomToPng,
  getTeamSquad,
  resolveImageToDataUrl,
  slugifyFilename,
} from '../utils/auctionExporter';

const JERSEY_SIZES = ['', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
const CATEGORY_SUGGESTIONS = [
  'Opening Batsman',
  'Batsman',
  'Fast Bowler',
  'Spin Bowler',
  'Bowler',
  'All-Rounder',
  'Wicketkeeper',
];
const LOCAL_OVERRIDES_KEY = 'zbsm_squad_card_overrides_v1';

interface SquadPlayerDraft {
  id: string;
  name: string;
  photo: string;
  batch: string;
  category: string;
  playingStyle: string;
  jerseyNumber: string;
  jerseySize: string;
  soldPrice: number;
}

interface OfficialSquadCardModalProps {
  team: Team;
  snapshot: AuctionSnapshot;
  canEdit: boolean;
  onSaveSquadUpdates?: (
    teamName: string,
    updates: Array<{
      id: string;
      name: string;
      batch: string;
      category: string;
      playingStyle: string;
      jerseyNumber: string;
      jerseySize: string;
      soldPrice: number;
    }>,
  ) => Promise<boolean>;
  onClose: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function buildDrafts(
  squad: PlayerProfile[],
  teamId: string,
  allowLocalOverrides: boolean,
): SquadPlayerDraft[] {
  let savedOverrides: Record<string, Partial<SquadPlayerDraft>> = {};
  if (allowLocalOverrides) {
    try {
      const raw = localStorage.getItem(LOCAL_OVERRIDES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, Record<string, Partial<SquadPlayerDraft>>>;
        savedOverrides = parsed[teamId] || {};
      }
    } catch {
      savedOverrides = {};
    }
  }

  return squad.map((p) => {
    const local = allowLocalOverrides ? savedOverrides[p.id] : undefined;
    return {
      id: p.id,
      name: p.name || local?.name || '',
      photo: p.photo || '',
      batch: p.batch || local?.batch || '',
      category: p.category || local?.category || '',
      playingStyle: p.playingStyle ?? local?.playingStyle ?? p.notes ?? '',
      jerseyNumber: p.jerseyNumber ?? local?.jerseyNumber ?? '',
      jerseySize: p.jerseySize ?? local?.jerseySize ?? '',
      soldPrice: typeof p.soldPrice === 'number' ? p.soldPrice : 0,
    };
  });
}

export function OfficialSquadCardModal({
  team,
  snapshot,
  canEdit,
  onSaveSquadUpdates,
  onClose,
}: OfficialSquadCardModalProps) {
  const squad = useMemo(
    () => getTeamSquad(team.id, snapshot.players),
    [team.id, snapshot.players],
  );
  const currency = snapshot.settings.currencySymbol;

  const [drafts, setDrafts] = useState<SquadPlayerDraft[]>(() => buildDrafts(squad, team.id, canEdit));
  const [isEditing, setIsEditing] = useState(false);
  const [capturingClean, setCapturingClean] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [resolvedImages, setResolvedImages] = useState<Record<string, string>>({});

  const cardRef = useRef<HTMLDivElement | null>(null);

  // Sync drafts if squad changes externally while not actively editing
  useEffect(() => {
    if (!isEditing) {
      setDrafts(buildDrafts(squad, team.id, canEdit));
    }
  }, [squad, team.id, canEdit, isEditing]);

  // Pre-inline team logo and player photos as Base64 Data URLs so PNG export is never blank
  useEffect(() => {
    let active = true;
    const sources: Array<[string, string | undefined]> = [
      [`team:${team.id}`, team.logo],
      ...squad.map((p): [string, string | undefined] => [`plr:${p.id}`, p.photo]),
    ];

    void Promise.all(
      sources.map(async ([key, src]) => {
        const dataUrl = await resolveImageToDataUrl(src);
        return [key, dataUrl] as const;
      }),
    ).then((entries) => {
      if (!active) return;
      const map: Record<string, string> = {};
      for (const [key, dataUrl] of entries) {
        if (dataUrl) map[key] = dataUrl;
      }
      setResolvedImages(map);
    });

    return () => {
      active = false;
    };
  }, [team.id, team.logo, squad]);

  const purseSpent = useMemo(
    () => drafts.reduce((sum, p) => sum + (Number.isFinite(p.soldPrice) ? Math.max(0, p.soldPrice) : 0), 0),
    [drafts],
  );
  const remainingPurse = Math.max(0, team.purseTotal - purseSpent);

  const updateDraft = <K extends keyof SquadPlayerDraft>(
    playerId: string,
    field: K,
    value: SquadPlayerDraft[K],
  ) => {
    setDrafts((prev) =>
      prev.map((item) => (item.id === playerId ? { ...item, [field]: value } : item)),
    );
  };

  const persistLocalOverrides = (rows: SquadPlayerDraft[]) => {
    try {
      const raw = localStorage.getItem(LOCAL_OVERRIDES_KEY);
      const parsed = raw
        ? (JSON.parse(raw) as Record<string, Record<string, Partial<SquadPlayerDraft>>>)
        : {};
      const teamMap: Record<string, Partial<SquadPlayerDraft>> = {};
      for (const r of rows) {
        teamMap[r.id] = {
          name: r.name,
          batch: r.batch,
          category: r.category,
          playingStyle: r.playingStyle,
          jerseyNumber: r.jerseyNumber,
          jerseySize: r.jerseySize,
          soldPrice: r.soldPrice,
        };
      }
      parsed[team.id] = teamMap;
      localStorage.setItem(LOCAL_OVERRIDES_KEY, JSON.stringify(parsed));
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleSaveChanges = async () => {
    if (!canEdit || !onSaveSquadUpdates || drafts.length === 0) return;
    setIsSaving(true);
    setStatusNotice(null);
    try {
      persistLocalOverrides(drafts);
      const ok = await onSaveSquadUpdates(
        team.name,
        drafts.map((d) => ({
          id: d.id,
          name: d.name.trim() || 'Player',
          batch: d.batch.trim() || 'General',
          category: d.category.trim() || 'All-Rounder',
          playingStyle: d.playingStyle.trim(),
          jerseyNumber: d.jerseyNumber.trim(),
          jerseySize: d.jerseySize.trim(),
          soldPrice: Math.max(0, Math.round(Number(d.soldPrice) || 0)),
        })),
      );
      if (ok) {
        setIsEditing(false);
        setStatusNotice('Squad card changes saved & team purse recalculated.');
        window.setTimeout(() => setStatusNotice(null), 3200);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadOfficialPng = async () => {
    if (!cardRef.current || isDownloading) return;
    setIsDownloading(true);
    setStatusNotice(null);
    const wasEditing = isEditing;
    try {
      if (wasEditing) {
        setCapturingClean(true);
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
      }
      const filename = `${slugifyFilename(team.shortCode)}-${slugifyFilename(team.name)}-official-squad-card.png`;
      await exportSquadCardDomToPng(cardRef.current, filename);
      setStatusNotice('High-resolution Official Squad Card (.PNG) downloaded.');
      window.setTimeout(() => setStatusNotice(null), 3200);
    } catch {
      setStatusNotice('PNG export encountered an issue—check image availability and try again.');
    } finally {
      if (wasEditing) {
        setCapturingClean(false);
      }
      setIsDownloading(false);
    }
  };

  const showEditInputs = isEditing && !capturingClean;
  const teamLogoSrc = resolvedImages[`team:${team.id}`] || team.logo || '';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${team.name} Official Squad Card`}
    >
      <div className="w-full max-w-5xl bg-[#0D111A] border border-white/15 rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Top Modal Action Bar */}
        <div className="px-5 py-4 bg-[#111622] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-display font-bold text-white truncate">
              Official Squad Card · {team.name}
            </h2>
            <p className="text-xs text-slate-400">
              Preview, fine-tune player jersey/style/price details, and export at 2× print resolution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canEdit && drafts.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditing((v) => !v)}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    isEditing
                      ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                      : 'border-white/15 hover:border-white/30 text-slate-200 hover:text-white'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{isEditing ? 'Done Editing' : 'Edit Squad Card'}</span>
                </button>

                {isEditing && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDrafts(buildDrafts(squad, team.id, canEdit));
                        setIsEditing(false);
                      }}
                      className="px-3 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Discard</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleSaveChanges()}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                  </>
                )}
              </>
            )}

            <button
              type="button"
              disabled={isDownloading}
              onClick={() => void handleDownloadOfficialPng()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <ImageDown className="w-4 h-4" />
              <span>{isDownloading ? 'Exporting 2x PNG...' : 'Download Official PNG'}</span>
            </button>

            <button
              type="button"
              aria-label="Close squad card preview"
              onClick={onClose}
              className="p-2 rounded-lg border border-white/15 hover:border-white/30 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {statusNotice && (
          <div className="mx-5 mt-4 px-4 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {/* Exportable High-Contrast Official Squad Card Surface */}
        <div className="p-4 sm:p-6 overflow-x-auto">
          <div
            ref={cardRef}
            className="min-w-[780px] bg-[#090C12] rounded-2xl overflow-hidden border border-white/15"
          >
            {/* Team Color Top Rule */}
            <div className="h-2.5 w-full" style={{ backgroundColor: team.color || '#EAB308' }} />

            <div className="p-6 sm:p-8 bg-[#111622] space-y-6">
              {/* Squad Card Header: Team Logo + Tournament & Team Name */}
              <div className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-5 min-w-0">
                  {teamLogoSrc ? (
                    <div
                      className="w-20 h-20 rounded-2xl overflow-hidden bg-[#090C12] border-2 shrink-0 flex items-center justify-center shadow-lg"
                      style={{ borderColor: team.color || '#EAB308' }}
                    >
                      <img
                        src={teamLogoSrc}
                        alt={team.name}
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className="w-20 h-20 rounded-2xl flex items-center justify-center font-mono font-extrabold text-2xl text-slate-950 shrink-0 shadow-lg"
                      style={{ backgroundColor: team.color || '#EAB308' }}
                    >
                      {team.shortCode}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-amber-400 tracking-wide">
                      {snapshot.settings.tournamentName} · Official Squad Card
                    </p>
                    <h3 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white truncate">
                      {team.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400 font-mono">
                      Franchise Code: {team.shortCode} · Total Purse:{' '}
                      {formatCurrency(team.purseTotal, currency)}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3 Financial Summary Header Cards (Live-recalculated during editing) */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                  <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Purse Spent
                  </p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-mono font-bold text-amber-400 tabular-nums">
                    {formatCurrency(purseSpent, currency)}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                  <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Remaining Purse
                  </p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-mono font-bold text-emerald-400 tabular-nums">
                    {formatCurrency(remainingPurse, currency)}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                  <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Final Squad
                  </p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-mono font-bold text-white tabular-nums">
                    {drafts.length} / {team.maxSquadSize}
                  </p>
                </div>
              </div>

              {/* Full Player Details Table */}
              <div className="rounded-xl bg-[#090C12] border border-white/10 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                      <th className="py-3.5 px-4 w-12">#</th>
                      <th className="py-3.5 px-4">Player</th>
                      <th className="py-3.5 px-4 w-36">Jersey</th>
                      <th className="py-3.5 px-4">Category / Style</th>
                      <th className="py-3.5 px-4 text-right w-40">Sold Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-sm">
                    {drafts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                          No players acquired yet for {team.name}.
                        </td>
                      </tr>
                    ) : (
                      drafts.map((player, idx) => {
                        const photoSrc = resolvedImages[`plr:${player.id}`] || player.photo || '';
                        return (
                          <tr
                            key={player.id}
                            className={idx % 2 === 0 ? 'bg-white/[0.015]' : 'bg-transparent'}
                          >
                            {/* # */}
                            <td className="py-3 px-4 font-mono text-xs font-bold text-slate-400 tabular-nums align-middle">
                              {String(idx + 1).padStart(2, '0')}
                            </td>

                            {/* Player (Circular Avatar Photo + Full Name) */}
                            <td className="py-3 px-4 align-middle">
                              <div className="flex items-center gap-3 min-w-0">
                                {photoSrc ? (
                                  <img
                                    src={photoSrc}
                                    alt={player.name}
                                    crossOrigin="anonymous"
                                    referrerPolicy="no-referrer"
                                    className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0 bg-slate-800"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center text-xs font-bold text-slate-200 shrink-0">
                                    {getInitials(player.name)}
                                  </div>
                                )}

                                {showEditInputs ? (
                                  <input
                                    type="text"
                                    aria-label={`Name for player ${idx + 1}`}
                                    value={player.name}
                                    onChange={(e) => updateDraft(player.id, 'name', e.target.value)}
                                    className="w-full h-9 px-2.5 rounded-lg bg-[#111622] border border-white/20 text-sm font-medium text-white focus:outline-none focus:border-amber-400"
                                  />
                                ) : (
                                  <span className="font-semibold text-white truncate">
                                    {player.name}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Jersey (#Number & Size) */}
                            <td className="py-3 px-4 align-middle">
                              {showEditInputs ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    placeholder="#45"
                                    aria-label={`Jersey number for ${player.name}`}
                                    value={player.jerseyNumber}
                                    onChange={(e) =>
                                      updateDraft(player.id, 'jerseyNumber', e.target.value)
                                    }
                                    className="w-16 h-9 px-2 rounded-lg bg-[#111622] border border-white/20 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                                  />
                                  <select
                                    aria-label={`Jersey size for ${player.name}`}
                                    value={player.jerseySize}
                                    onChange={(e) =>
                                      updateDraft(player.id, 'jerseySize', e.target.value)
                                    }
                                    className="w-16 h-9 px-1.5 rounded-lg bg-[#111622] border border-white/20 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                                  >
                                    {JERSEY_SIZES.map((sz) => (
                                      <option key={sz || 'none'} value={sz}>
                                        {sz || 'Size'}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className="font-mono text-xs text-slate-200 tabular-nums">
                                  {player.jerseyNumber ? `#${player.jerseyNumber}` : '—'}
                                  {player.jerseySize ? ` · ${player.jerseySize}` : ''}
                                </span>
                              )}
                            </td>

                            {/* Category / Style */}
                            <td className="py-3 px-4 align-middle">
                              {showEditInputs ? (
                                <div className="space-y-1.5">
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <input
                                      type="text"
                                      placeholder="Batch"
                                      aria-label={`Batch for ${player.name}`}
                                      value={player.batch}
                                      onChange={(e) =>
                                        updateDraft(player.id, 'batch', e.target.value)
                                      }
                                      className="h-8 px-2 rounded-md bg-[#111622] border border-white/20 text-xs text-white focus:outline-none focus:border-amber-400"
                                    />
                                    <input
                                      type="text"
                                      list="zbsm-card-categories"
                                      placeholder="Category"
                                      aria-label={`Category for ${player.name}`}
                                      value={player.category}
                                      onChange={(e) =>
                                        updateDraft(player.id, 'category', e.target.value)
                                      }
                                      className="h-8 px-2 rounded-md bg-[#111622] border border-white/20 text-xs text-white focus:outline-none focus:border-amber-400"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    placeholder="Playing style (e.g. Right-hand aggressive opener)"
                                    aria-label={`Playing style for ${player.name}`}
                                    value={player.playingStyle}
                                    onChange={(e) =>
                                      updateDraft(player.id, 'playingStyle', e.target.value)
                                    }
                                    className="w-full h-8 px-2 rounded-md bg-[#111622] border border-white/20 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                                  />
                                </div>
                              ) : (
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-medium text-slate-200">
                                    {player.batch} · {player.category}
                                  </p>
                                  {player.playingStyle && (
                                    <p className="text-xs text-slate-400 truncate mt-0.5">
                                      {player.playingStyle}
                                    </p>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* Sold Price */}
                            <td className="py-3 px-4 text-right align-middle">
                              {showEditInputs ? (
                                <input
                                  type="number"
                                  min={0}
                                  aria-label={`Sold price for ${player.name}`}
                                  value={player.soldPrice}
                                  onChange={(e) =>
                                    updateDraft(
                                      player.id,
                                      'soldPrice',
                                      Math.max(0, Number(e.target.value) || 0),
                                    )
                                  }
                                  className="w-28 h-9 px-2.5 rounded-lg bg-[#111622] border border-white/20 text-right text-sm font-mono font-bold text-emerald-400 tabular-nums focus:outline-none focus:border-amber-400"
                                />
                              ) : (
                                <span className="font-mono text-sm sm:text-base font-bold text-emerald-400 tabular-nums">
                                  {formatCurrency(player.soldPrice, currency)}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
                <datalist id="zbsm-card-categories">
                  {CATEGORY_SUGGESTIONS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>
                  Generated {new Date().toLocaleDateString()} · Ready for Match Fixture Import
                </span>
                <span className="font-mono font-semibold text-slate-400">{team.shortCode}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
