import { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileSpreadsheet,
  ImageDown,
  Trophy,
} from 'lucide-react';
import { formatCurrency, type AuctionSnapshot } from '../types/auction';
import {
  buildFixtureExportPayload,
  buildTeamsRostersCsv,
  buildTeamsSummaryCsv,
  downloadTeamSquadCardPng,
  getTeamSquad,
  slugifyFilename,
  triggerTextDownload,
} from '../utils/auctionExporter';
import { PlayerAvatar } from './PlayerAvatar';
import { TeamBadge } from './TeamBadge';
import { OfficialSquadCardModal } from './OfficialSquadCardModal';
import { ThreeDotMenu } from './ThreeDotMenu';

interface PostAuctionExportPanelProps {
  snapshot: AuctionSnapshot;
  onAction?: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

export function PostAuctionExportPanel({ snapshot, onAction }: PostAuctionExportPanelProps) {
  const [copiedJson, setCopiedJson] = useState(false);
  const [showJsonPreview, setShowJsonPreview] = useState(false);
  const [downloadingAllCards, setDownloadingAllCards] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [selectedCardTeamId, setSelectedCardTeamId] = useState<string | null>(null);

  const { settings, teams, players } = snapshot;
  const currency = settings.currencySymbol;

  const fixturePayload = useMemo(() => buildFixtureExportPayload(snapshot), [snapshot]);
  const prettyJson = useMemo(() => JSON.stringify(fixturePayload, null, 2), [fixturePayload]);

  const baseSlug = slugifyFilename(settings.tournamentName);

  const flashNotice = (msg: string) => {
    setExportNotice(msg);
    window.setTimeout(() => setExportNotice(null), 3500);
  };

  const handleDownloadJson = () => {
    triggerTextDownload(
      `${baseSlug}-fixture-export.json`,
      prettyJson,
      'application/json;charset=utf-8',
    );
    flashNotice('Fixture-ready JSON exported with all teams, squads, and budgets.');
  };

  const handleDownloadRosterCsv = () => {
    const csv = buildTeamsRostersCsv(snapshot);
    triggerTextDownload(`${baseSlug}-final-rosters.csv`, csv, 'text/csv;charset=utf-8');
    flashNotice('Full team rosters & prices CSV downloaded.');
  };

  const handleDownloadSummaryCsv = () => {
    const csv = buildTeamsSummaryCsv(snapshot);
    triggerTextDownload(`${baseSlug}-team-budgets.csv`, csv, 'text/csv;charset=utf-8');
    flashNotice('Team budget summary CSV downloaded.');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(prettyJson);
      setCopiedJson(true);
      flashNotice('Fixture JSON copied to clipboard.');
      window.setTimeout(() => setCopiedJson(false), 2500);
    } catch {
      flashNotice('Clipboard unavailable—use Download Fixture JSON instead.');
    }
  };

  const handleDownloadAllCards = async () => {
    if (downloadingAllCards) return;
    setDownloadingAllCards(true);
    try {
      for (const team of teams) {
        await downloadTeamSquadCardPng(team, snapshot);
        await new Promise((resolve) => window.setTimeout(resolve, 180));
      }
      flashNotice(`Downloaded ${teams.length} team squad cards (.png).`);
    } finally {
      setDownloadingAllCards(false);
    }
  };

  const handleCopyTeamRoster = async (teamId: string) => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    const squad = getTeamSquad(team.id, players);
    const lines = [
      `${team.name} (${team.shortCode}) — ${squad.length}/${team.maxSquadSize} Players`,
      `Remaining Purse: ${formatCurrency(team.purseRemaining, currency)}`,
      ...squad.map(
        (p, idx) =>
          `${idx + 1}. ${p.name} (${p.batch} · ${p.playingStyle || p.category}) — ${formatCurrency(p.soldPrice || 0, currency)}`,
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      flashNotice(`Copied ${team.name} squad roster to clipboard.`);
    } catch {
      flashNotice('Clipboard unavailable—open Official Squad Card to download PNG.');
    }
  };

  const { tournament } = fixturePayload;
  const auctionComplete = tournament.availablePlayers === 0 && tournament.soldPlayers > 0;

  return (
    <div className="space-y-6">
      {/* Top Export Command Bar & Auction Completion KPIs */}
      <section className="bg-[#111622] border border-white/10 rounded-xl p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <h2 className="text-xl font-display font-bold text-white">
                Post-Auction Summary &amp; Fixture Export
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {auctionComplete
                ? 'All queued players resolved. Finalized squads and budgets are ready for the Match Fixture app.'
                : `${tournament.availablePlayers} player(s) still available in pool — you can preview or export current squads anytime.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export Fixture JSON</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadRosterCsv}
              className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Rosters CSV</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSummaryCsv}
              className="px-4 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-slate-200 font-semibold text-xs flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-slate-400" />
              <span>Budget Summary CSV</span>
            </button>
            <button
              type="button"
              disabled={downloadingAllCards}
              onClick={handleDownloadAllCards}
              className="px-4 py-2.5 rounded-lg border border-white/15 hover:border-amber-400/50 text-slate-200 hover:text-white disabled:opacity-50 font-semibold text-xs flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <ImageDown className="w-4 h-4 text-amber-400" />
              <span>{downloadingAllCards ? 'Generating...' : 'All Squad Cards (.PNG)'}</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="px-4 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
            {exportNotice}
          </div>
        )}

        {/* Tournament Totals Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
            <p className="text-xs text-slate-400">Finalized Teams</p>
            <p className="mt-1 text-2xl font-mono font-bold text-white tabular-nums">
              {tournament.totalTeams}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Ready for fixtures</p>
          </div>
          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
            <p className="text-xs text-slate-400">Players Signed</p>
            <p className="mt-1 text-2xl font-mono font-bold text-emerald-400 tabular-nums">
              {tournament.soldPlayers} / {tournament.totalPlayers}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              {tournament.unsoldPlayers} unsold · {tournament.availablePlayers} remaining
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
            <p className="text-xs text-slate-400">Total Purse Spent</p>
            <p className="mt-1 text-2xl font-mono font-bold text-amber-400 tabular-nums">
              {formatCurrency(tournament.totalPurseSpent, currency)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              of {formatCurrency(tournament.totalPursePool, currency)} pool
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
            <p className="text-xs text-slate-400">Unspent Remaining</p>
            <p className="mt-1 text-2xl font-mono font-bold text-white tabular-nums">
              {formatCurrency(tournament.totalPurseRemaining, currency)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Across all franchises</p>
          </div>
        </div>

        {/* Fixture Schema Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-400">
            Fixture JSON schema (<span className="font-mono text-slate-300">zbsm-auction-export/v1</span>) excludes private PINs and packages every squad, player metadata, and remaining purse cleanly.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCopyJson}
              className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              {copiedJson ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied JSON</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Fixture JSON</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowJsonPreview((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5 text-amber-400" />
              <span>{showJsonPreview ? 'Hide JSON Preview' : 'Preview JSON'}</span>
            </button>
          </div>
        </div>

        {showJsonPreview && (
          <pre className="p-4 rounded-xl bg-[#090C12] border border-white/10 text-xs font-mono text-slate-300 max-h-80 overflow-auto leading-relaxed">
            {prettyJson}
          </pre>
        )}
      </section>

      {/* Finalized Team Squad & Budget Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {teams.map((team) => {
          const squad = getTeamSquad(team.id, players);
          const purseSpent = Math.max(0, team.purseTotal - team.purseRemaining);
          const spentRatio =
            team.purseTotal > 0 ? Math.min(100, Math.round((purseSpent / team.purseTotal) * 100)) : 0;

          return (
            <article
              key={team.id}
              className="bg-[#111622] border border-white/10 rounded-xl overflow-hidden flex flex-col"
            >
              {/* Colored top rule */}
              <div className="h-1.5 w-full" style={{ backgroundColor: team.color }} />

              <div className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <TeamBadge team={team} size="md" />
                    <div className="min-w-0">
                      <h3 className="text-lg font-display font-bold text-white truncate">
                        {team.name}
                      </h3>
                      <p className="text-xs text-slate-400 tabular-nums">
                        {squad.length} / {team.maxSquadSize} Players Signed ·{' '}
                        {Math.max(0, team.maxSquadSize - squad.length)} Open
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedCardTeamId(team.id)}
                      className="px-3 py-2 rounded-lg bg-[#090C12] hover:bg-slate-800 border border-white/15 hover:border-amber-400/50 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <ImageDown className="w-3.5 h-3.5 text-amber-400" />
                      <span>Official Squad Card</span>
                    </button>
                    <ThreeDotMenu
                      label={`Squad card options for ${team.name}`}
                      items={[
                        {
                          id: 'preview-edit-card',
                          label: 'Preview & Edit Squad Card',
                          icon: ImageDown,
                          onClick: () => setSelectedCardTeamId(team.id),
                        },
                        {
                          id: 'download-png',
                          label: 'Download PNG Card',
                          icon: Download,
                          onClick: () => void downloadTeamSquadCardPng(team, snapshot),
                        },
                        {
                          id: 'copy-roster',
                          label: 'Copy Squad Roster',
                          icon: Copy,
                          onClick: () => void handleCopyTeamRoster(team.id),
                        },
                      ]}
                    />
                  </div>
                </div>

                {/* Budget Spent vs Remaining Summary */}
                <div className="p-4 rounded-xl bg-[#090C12] border border-white/10 space-y-3">
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="block text-slate-400">Spent</span>
                      <span className="mt-0.5 block text-sm sm:text-base font-mono font-bold text-amber-400 tabular-nums">
                        {formatCurrency(purseSpent, currency)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Remaining</span>
                      <span className="mt-0.5 block text-sm sm:text-base font-mono font-bold text-emerald-400 tabular-nums">
                        {formatCurrency(team.purseRemaining, currency)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-slate-400">Total Purse</span>
                      <span className="mt-0.5 block text-sm sm:text-base font-mono font-bold text-white tabular-nums">
                        {formatCurrency(team.purseTotal, currency)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${spentRatio}%`,
                          backgroundColor: team.color,
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                      {spentRatio}% of auction purse utilized
                    </p>
                  </div>
                </div>

                {/* Final Acquired Squad Roster */}
                <div className="space-y-2 flex-1">
                  <p className="text-xs font-medium text-slate-400">Finalized Squad Roster</p>
                  {squad.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 border border-dashed border-white/10 rounded-lg text-center">
                      No players signed for {team.name} yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/10 border border-white/10 rounded-xl bg-[#090C12] max-h-72 overflow-y-auto">
                      {squad.map((p, idx) => (
                        <div
                          key={p.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-[11px] font-mono text-slate-500 w-5 shrink-0 tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                  {p.name}
                                  {p.jerseyNumber ? (
                                    <span className="text-xs text-slate-400 font-mono ml-1.5">
                                      #{p.jerseyNumber}
                                      {p.jerseySize ? ` · ${p.jerseySize}` : ''}
                                    </span>
                                  ) : p.jerseySize ? (
                                    <span className="text-xs text-slate-400 font-mono ml-1.5">
                                      {p.jerseySize}
                                    </span>
                                  ) : null}
                                </p>
                                <p className="text-xs text-slate-400 truncate">
                                  {p.batch} · {p.category}
                                  {p.playingStyle ? ` · ${p.playingStyle}` : ''}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs sm:text-sm font-mono font-semibold text-emerald-400 tabular-nums shrink-0">
                              {formatCurrency(p.soldPrice || 0, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {selectedCardTeamId && (() => {
          const activeTeam = teams.find((t) => t.id === selectedCardTeamId);
          if (!activeTeam) return null;
          return (
            <OfficialSquadCardModal
              team={activeTeam}
              snapshot={snapshot}
              canEdit={Boolean(onAction)}
              onSaveSquadUpdates={
                onAction
                  ? (teamName, updates) =>
                      onAction('players:batch_update_squad', { teamName, updates })
                  : undefined
              }
              onClose={() => setSelectedCardTeamId(null)}
            />
          );
        })()}
      </div>
    );
  }
