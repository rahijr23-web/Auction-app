import { useRef, useState } from 'react';
import { AlertTriangle, Check, Download, FileSpreadsheet, FileUp, Trash2 } from 'lucide-react';
import {
  parseRegistrationPayload,
  SAMPLE_CSV_TEMPLATE,
  SAMPLE_JSON_TEMPLATE,
  type ImportedPlayerDraft,
} from '../utils/playerImporter';
import { PlayerAvatar } from './PlayerAvatar';
import { formatCurrency } from '../types/auction';

interface PlayerImporterPanelProps {
  currencySymbol: string;
  onImport: (players: ImportedPlayerDraft[], mode: 'merge' | 'replace') => Promise<boolean>;
}

export function PlayerImporterPanel({ currencySymbol, onImport }: PlayerImporterPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [draftPlayers, setDraftPlayers] = useState<ImportedPlayerDraft[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const runParse = (content: string, hintName?: string) => {
    setParseError(null);
    setImportSuccess(null);
    try {
      const result = parseRegistrationPayload(content, hintName);
      setDraftPlayers(result.players);
      setWarnings(result.warnings);
    } catch (err) {
      setDraftPlayers(null);
      setWarnings([]);
      setParseError(err instanceof Error ? err.message : 'Unable to parse input.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setRawText(text);
    runParse(text, file.name);
    e.target.value = '';
  };

  const handleDownloadTemplate = (kind: 'json' | 'csv') => {
    const content = kind === 'json' ? SAMPLE_JSON_TEMPLATE : SAMPLE_CSV_TEMPLATE;
    const mime = kind === 'json' ? 'application/json' : 'text/csv;charset=utf-8';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zbsm_players_template.${kind}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = async () => {
    if (!draftPlayers || draftPlayers.length === 0) return;
    setIsSubmitting(true);
    const ok = await onImport(draftPlayers, importMode);
    setIsSubmitting(false);
    if (ok) {
      setImportSuccess(
        `Successfully ${importMode === 'replace' ? 'replaced roster with' : 'merged'} ${draftPlayers.length} player(s).`,
      );
      setDraftPlayers(null);
      setWarnings([]);
      setRawText('');
      setFileName(undefined);
    }
  };

  return (
    <div className="bg-[#111622] border border-white/10 rounded-xl p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h3 className="text-lg font-display font-bold text-white">
            JSON / CSV Registration Importer
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Load player profiles exported from your external registration form (supports name,
            photo URL, batch, category, base price, jersey, and notes).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setFileName('sample.json');
              setRawText(SAMPLE_JSON_TEMPLATE);
              runParse(SAMPLE_JSON_TEMPLATE, 'sample.json');
            }}
            className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-amber-400/50 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors"
          >
            Load Sample JSON
          </button>
          <button
            type="button"
            onClick={() => {
              setFileName('sample.csv');
              setRawText(SAMPLE_CSV_TEMPLATE);
              runParse(SAMPLE_CSV_TEMPLATE, 'sample.csv');
            }}
            className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-amber-400/50 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors"
          >
            Load Sample CSV
          </button>
          <button
            type="button"
            onClick={() => handleDownloadTemplate('csv')}
            className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV Template</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadTemplate('json')}
            className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON Template</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload + Paste Zone */}
        <div className="lg:col-span-5 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv,text/csv,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-6 px-4 rounded-xl border border-dashed border-white/20 hover:border-amber-400/60 bg-[#090C12] flex flex-col items-center justify-center gap-2 text-center transition-colors"
          >
            <FileUp className="w-6 h-6 text-amber-400" />
            <span className="text-sm font-semibold text-white">
              {fileName ? `Selected: ${fileName}` : 'Upload .JSON or .CSV file'}
            </span>
            <span className="text-xs text-slate-400">
              Auto-maps columns: name, photo, batch, category, basePrice
            </span>
          </button>

          <div>
            <label
              htmlFor="raw-import-textarea"
              className="block text-xs font-medium text-slate-300 mb-2"
            >
              Or Paste Raw JSON / CSV Data
            </label>
            <textarea
              id="raw-import-textarea"
              rows={7}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setImportSuccess(null);
              }}
              placeholder={'name,photo,batch,category,basePrice\nTanvir Hasan,https://...,Batch 18,Batsman,3000'}
              className="w-full p-3 rounded-lg bg-[#090C12] border border-white/15 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={!rawText.trim()}
              onClick={() => runParse(rawText, fileName)}
              className="flex-1 h-10 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-400" />
              <span>Parse &amp; Preview</span>
            </button>
            {rawText && (
              <button
                type="button"
                onClick={() => {
                  setRawText('');
                  setFileName(undefined);
                  setDraftPlayers(null);
                  setWarnings([]);
                  setParseError(null);
                }}
                aria-label="Clear import input"
                className="h-10 px-3 rounded-lg border border-white/15 text-slate-400 hover:text-white hover:border-white/30 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {parseError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
            >
              {parseError}
            </div>
          )}

          {importSuccess && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{importSuccess}</span>
            </div>
          )}
        </div>

        {/* Parsed Preview Table */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-[#090C12] border border-white/10 rounded-xl p-4">
          {!draftPlayers ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
              <FileSpreadsheet className="w-8 h-8 text-slate-600 mb-3" />
              <p className="text-sm font-medium text-slate-300">No Import Preview Loaded</p>
              <p className="mt-1 text-xs text-slate-500 max-w-sm">
                Upload a CSV/JSON file or click Load Sample JSON/CSV to inspect validated player
                profiles before syncing to the live auction pool.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-white">
                  Validated Preview · <span className="font-mono text-amber-400">{draftPlayers.length}</span>{' '}
                  Players Ready
                </p>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111622] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      importMode === 'merge'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Merge New
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      importMode === 'replace'
                        ? 'bg-red-500 text-white font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Replace Roster
                  </button>
                </div>
              </div>

              {warnings.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{warnings.length} Mapping Note(s)</span>
                  </div>
                  <p className="text-amber-200/80">{warnings.slice(0, 3).join(' ')}</p>
                </div>
              )}

              <div className="max-h-72 overflow-y-auto border border-white/10 rounded-lg divide-y divide-white/10">
                {draftPlayers.map((p, i) => (
                  <div key={`${p.name}-${i}`} className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{p.name}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {p.batch} · {p.category}
                          {p.jerseyNumber ? ` · #${p.jerseyNumber}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-mono font-semibold text-amber-400 shrink-0 tabular-nums">
                      {formatCurrency(p.basePrice, currencySymbol)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-400">
                  {importMode === 'replace'
                    ? 'Replace clears current players and resets active stage.'
                    : 'Merge adds non-duplicate players to existing pool.'}
                </p>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmImport}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap transition-colors shrink-0"
                >
                  {isSubmitting ? 'Syncing...' : `Confirm Import (${draftPlayers.length})`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
