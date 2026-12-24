import { useEffect, useState } from 'react';
import { CheckCircle2, ImagePlus, RotateCcw, Save, Trash2 } from 'lucide-react';
import type { AuctionSettings } from '../types/auction';
import {
  DEFAULT_LEAGUE_BRANDING,
  resolveLeagueBranding,
  saveStoredLeagueBranding,
} from '../utils/branding';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { PlayerProfileCard } from './PlayerProfileCard';

interface LeagueBrandingPanelProps {
  settings: AuctionSettings;
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

export function LeagueBrandingPanel({ settings, onAction }: LeagueBrandingPanelProps) {
  const initial = resolveLeagueBranding(settings, null);
  const [leagueName, setLeagueName] = useState(initial.leagueName);
  const [leagueLogo, setLeagueLogo] = useState(initial.leagueLogo);
  const [cardHeaderTitle, setCardHeaderTitle] = useState(initial.cardHeaderTitle);
  const [cardStampText, setCardStampText] = useState(initial.cardStampText);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLeagueName(settings.tournamentName || DEFAULT_LEAGUE_BRANDING.leagueName);
    setLeagueLogo(settings.leagueLogo || '');
    setCardHeaderTitle(settings.cardHeaderTitle || DEFAULT_LEAGUE_BRANDING.cardHeaderTitle);
    setCardStampText(settings.cardStampText || DEFAULT_LEAGUE_BRANDING.cardStampText);
  }, [
    settings.tournamentName,
    settings.leagueLogo,
    settings.cardHeaderTitle,
    settings.cardStampText,
  ]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 320, 0.88);
      setLeagueLogo(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process league logo.');
    }
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanName = leagueName.trim() || DEFAULT_LEAGUE_BRANDING.leagueName;
    const cleanHeader = cardHeaderTitle.trim() || DEFAULT_LEAGUE_BRANDING.cardHeaderTitle;
    const cleanStamp = cardStampText.trim() || DEFAULT_LEAGUE_BRANDING.cardStampText;

    setSaving(true);
    try {
      const ok = await onAction('settings:update', {
        tournamentName: cleanName,
        leagueLogo,
        cardHeaderTitle: cleanHeader,
        cardStampText: cleanStamp,
      });
      if (ok) {
        saveStoredLeagueBranding({
          leagueName: cleanName,
          leagueLogo,
          cardHeaderTitle: cleanHeader,
          cardStampText: cleanStamp,
        });
        setNotice(
          'League branding saved! App headers, registration portal, and all Player Profile Cards now reflect these changes instantly.',
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setLeagueName(DEFAULT_LEAGUE_BRANDING.leagueName);
    setCardHeaderTitle(DEFAULT_LEAGUE_BRANDING.cardHeaderTitle);
    setCardStampText(DEFAULT_LEAGUE_BRANDING.cardStampText);
    setError(null);
    setNotice(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={(e) => void handleSave(e)}
        className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5"
      >
        <div className="pb-4 border-b border-white/10 space-y-1">
          <h2 className="text-lg font-display font-bold text-white">
            Global League Branding Settings
          </h2>
          <p className="text-xs text-slate-400">
            Update the league logo, name, and poster labels once. Changes automatically sync to
            app headers, the public registration portal, and every Player Profile Card.
          </p>
        </div>

        {/* League Logo Upload */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-200">
            League Logo (Stored as persistent Base64 Data URL)
          </label>
          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10 flex flex-wrap items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-[#0d1f42] border border-sky-400/40 flex items-center justify-center p-2 shrink-0 overflow-hidden">
              {leagueLogo ? (
                <img
                  src={leagueLogo}
                  alt="League logo preview"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <span className="text-[10px] font-bold text-sky-300 text-center leading-tight">
                  NO LOGO
                </span>
              )}
            </div>

            <div className="flex-1 min-w-[180px] space-y-2">
              <p className="text-xs text-slate-400">
                Upload a transparent PNG or square emblem. Never uses expiring blob links.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{leagueLogo ? 'Change Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleLogoUpload(e)}
                    className="hidden"
                  />
                </label>
                {leagueLogo && (
                  <button
                    type="button"
                    onClick={() => setLeagueLogo('')}
                    className="px-3 py-2 rounded-lg border border-white/15 hover:border-red-400/50 text-xs text-slate-300 hover:text-red-300 inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* League Name */}
        <div>
          <label
            htmlFor="brand-league-name"
            className="block text-xs font-semibold text-slate-200 mb-1.5"
          >
            League / Tournament Name
          </label>
          <input
            id="brand-league-name"
            type="text"
            maxLength={80}
            value={leagueName}
            onChange={(e) => setLeagueName(e.target.value)}
            placeholder="ZBSM ELITE CUP 2026"
            className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
          />
        </div>

        {/* Card Header Title & Stamp Text */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="brand-card-header"
              className="block text-xs font-semibold text-slate-200 mb-1.5"
            >
              Card Header Title
            </label>
            <input
              id="brand-card-header"
              type="text"
              maxLength={40}
              value={cardHeaderTitle}
              onChange={(e) => setCardHeaderTitle(e.target.value)}
              placeholder="PLAYER PROFILE"
              className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm uppercase text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label
              htmlFor="brand-stamp-text"
              className="block text-xs font-semibold text-slate-200 mb-1.5"
            >
              Stamp / Seal Badge Text
            </label>
            <input
              id="brand-stamp-text"
              type="text"
              maxLength={36}
              value={cardStampText}
              onChange={(e) => setCardStampText(e.target.value)}
              placeholder="PLAYER CONFIRMED"
              className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm uppercase text-white focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        {notice && (
          <div className="px-3.5 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Text Defaults</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Branding...' : 'Save Global Branding'}</span>
          </button>
        </div>
      </form>

      {/* Live Reactive Poster Preview */}
      <div className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-6 flex flex-col items-center gap-4">
        <div className="w-full flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <p className="text-sm font-display font-bold text-white">Live Poster Card Preview</p>
          <span className="text-[11px] font-mono text-sky-400">480 × 600 · 4:5</span>
        </div>

        <div className="w-full flex justify-center overflow-hidden">
          <div className="origin-top scale-[0.62] sm:scale-[0.76] xl:scale-[0.86] -mb-[228px] sm:-mb-[144px] xl:-mb-[84px]">
            <PlayerProfileCard
              leagueName={leagueName}
              leagueLogo={leagueLogo}
              cardHeaderTitle={cardHeaderTitle}
              stampText={cardStampText}
              playerName="MOBAROK AKONDO"
              roleLabel="ALLROUNDER"
              playerIdLabel="#ZBSM24"
              basePriceLabel={`${settings.currencySymbol || '৳'}5,000`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
