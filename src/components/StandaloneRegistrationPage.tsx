import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Phone,
  Printer,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import type { PublicBootstrapInfo } from '../types/auction';
import {
  formatCardPlayerId,
  formatCardRole,
  resolveLeagueBranding,
} from '../utils/branding';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { slugifyFilename } from '../utils/auctionExporter';
import {
  exportElementToA4Pdf,
  formatRegistrationDate,
} from '../utils/registrationPdfExporter';
import { PlayerAvatar } from './PlayerAvatar';
import {
  downloadPlayerProfileCardPng,
  PlayerProfileCard,
} from './PlayerProfileCard';

interface StandaloneRegistrationPageProps {
  bootstrap: PublicBootstrapInfo | null;
  onExitToHome: () => void;
  onExitToLogin: () => void;
}

interface RegistrationReceipt {
  id?: string;
  registrationCode: string;
  registeredAt: number;
  name: string;
  age: number;
  batch: string;
  category: string;
  jerseySize: string;
  jerseyName: string;
  jerseyNumber: string;
  mobileNumber: string;
  photo: string;
  basePrice?: number;
  notes?: string;
}

const JERSEY_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
const PLAYER_CATEGORIES: Array<{ value: string; label: string }> = [
  { value: 'Batting', label: 'Batting (ব্যাটিং)' },
  { value: 'Bowling', label: 'Bowling (বোলিং)' },
  { value: 'All-Rounder', label: 'All-Rounder (অলরাউন্ডার)' },
  { value: 'Wicketkeeper', label: 'Wicketkeeper (উইকেটকিপার)' },
];

export function StandaloneRegistrationPage({
  bootstrap,
  onExitToHome,
  onExitToLogin,
}: StandaloneRegistrationPageProps) {
  // Form fields in exact order specified by the Player Registration Guide
  const [photo, setPhoto] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [category, setCategory] = useState<string>('All-Rounder');
  const [jerseySize, setJerseySize] = useState<string>('L');
  const [jerseyName, setJerseyName] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const batch = 'General';
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<RegistrationReceipt | null>(() => {
    try {
      const saved = window.localStorage.getItem('zbsm_last_registration_receipt');
      if (!saved) return null;
      const parsed = JSON.parse(saved) as RegistrationReceipt;
      return parsed && parsed.name && parsed.registrationCode ? parsed : null;
    } catch {
      return null;
    }
  });
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const profileCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      if (receipt) {
        window.localStorage.setItem('zbsm_last_registration_receipt', JSON.stringify(receipt));
      } else {
        window.localStorage.removeItem('zbsm_last_registration_receipt');
      }
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [receipt]);

  const isRegistrationOpen = bootstrap?.registrationOpen ?? true;
  const maxRegistrations = bootstrap?.maxRegistrations ?? 100;
  const [liveRegCount, setLiveRegCount] = useState<number>(bootstrap?.registeredCount ?? 0);
  useEffect(() => {
    if (bootstrap?.registeredCount !== undefined) {
      setLiveRegCount(bootstrap.registeredCount);
    }
  }, [bootstrap?.registeredCount]);
  const isRegistrationFull = liveRegCount >= maxRegistrations;
  const remainingSpots = Math.max(0, maxRegistrations - liveRegCount);
  const branding = resolveLeagueBranding(null, bootstrap);
  const tournamentName = branding.leagueName;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      // Compress headshots as compact JPEG (~20–30 KB) via HTML Canvas
      // so 100+ players stay blazing fast across storage, PDF export, and live sync
      const dataUrl = await readImageFileAsDataUrl(file, 360, 0.78, true);
      setPhoto(dataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process uploaded photo.');
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setPdfNotice(null);

    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    const parsedAge = Math.round(Number(age));
    if (!age.trim() || !Number.isFinite(parsedAge) || parsedAge < 8 || parsedAge > 99) {
      setErrorMsg('Please enter a valid age between 8 and 99.');
      return;
    }
    if (!jerseyName.trim()) {
      setErrorMsg('Please enter the name to print on your jersey.');
      return;
    }
    if (!jerseyNumber.trim()) {
      setErrorMsg('Please enter your preferred jersey number.');
      return;
    }
    const digits = mobileNumber.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) {
      setErrorMsg('Please enter a valid mobile number (8–15 digits) for confirmation.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/register-player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photo: photo.trim(),
          name: name.trim(),
          age: parsedAge,
          category,
          jerseySize,
          jerseyName: jerseyName.trim().toUpperCase(),
          jerseyNumber: jerseyNumber.trim(),
          mobileNumber: mobileNumber.trim(),
          batch: batch.trim() || 'General',
          notes: notes.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        registrationCode?: string;
        registeredCount?: number;
        maxRegistrations?: number;
        player?: Partial<RegistrationReceipt>;
      };
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not complete registration.');
        return;
      }
      if (typeof data.registeredCount === 'number') {
        setLiveRegCount(data.registeredCount);
      } else {
        setLiveRegCount((c) => c + 1);
      }

      setReceipt({
        id: data.player?.id,
        registrationCode: data.player?.registrationCode || data.registrationCode || 'ZBSM-REG',
        registeredAt: data.player?.registeredAt || Date.now(),
        name: data.player?.name || name.trim(),
        age: data.player?.age ?? parsedAge,
        batch: data.player?.batch || batch.trim() || 'General',
        category: data.player?.category || category,
        jerseySize: data.player?.jerseySize || jerseySize,
        jerseyName: data.player?.jerseyName || jerseyName.trim().toUpperCase(),
        jerseyNumber: data.player?.jerseyNumber || jerseyNumber.trim(),
        mobileNumber: data.player?.mobileNumber || mobileNumber.trim(),
        photo: data.player?.photo ?? photo.trim(),
        basePrice: data.player?.basePrice ?? 1000,
        notes: data.player?.notes ?? (notes.trim() || undefined),
      });
    } catch {
      setErrorMsg('Network error while submitting registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!sheetRef.current || !receipt || downloadingPdf) return;
    setDownloadingPdf(true);
    setPdfNotice(null);
    setErrorMsg(null);
    try {
      const filename = `${slugifyFilename(receipt.name)}-${receipt.registrationCode}-registration-sheet.pdf`;
      await exportElementToA4Pdf(sheetRef.current, filename, 'portrait');
      setPdfNotice('Official A4 Registration PDF downloaded successfully.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not generate registration PDF. Please try printing instead.',
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadCardPng = async () => {
    if (!profileCardRef.current || !receipt || downloadingCard) return;
    setDownloadingCard(true);
    setPdfNotice(null);
    setErrorMsg(null);
    try {
      const filename = await downloadPlayerProfileCardPng(profileCardRef.current, receipt.name);
      setPdfNotice(`Player Profile Card PNG downloaded (${filename}).`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not export Player Profile Card PNG.',
      );
    } finally {
      setDownloadingCard(false);
    }
  };

  const handlePrintSheet = () => {
    window.print();
  };

  const resetForAnother = () => {
    setReceipt(null);
    setPhoto('');
    setName('');
    setAge('');
    setCategory('All-Rounder');
    setJerseySize('L');
    setJerseyName('');
    setJerseyNumber('');
    setMobileNumber('');
    setNotes('');
    setErrorMsg(null);
    setPdfNotice(null);
    try {
      window.localStorage.removeItem('zbsm_last_registration_receipt');
    } catch {
      // Ignore storage errors
    }
  };

  const copyReceiptText = () => {
    if (!receipt) return;
    const summary = [
      `${tournamentName} — Official Player Registration Sheet`,
      `Ref Code: ${receipt.registrationCode}`,
      `Date: ${formatRegistrationDate(receipt.registeredAt)}`,
      `Player Name: ${receipt.name}`,
      `Age: ${receipt.age}`,
      `Category: ${receipt.category}`,
      `Jersey Size: ${receipt.jerseySize}`,
      `Jersey Name: ${receipt.jerseyName}`,
      `Jersey Number: #${receipt.jerseyNumber}`,
      `Mobile: ${receipt.mobileNumber}`,
      `Status: Submitted (Pending Host Verification)`,
    ].join('\n');
    navigator.clipboard?.writeText(summary).then(() => {
      setCopiedReceipt(true);
      window.setTimeout(() => setCopiedReceipt(false), 2000);
    });
  };

  const categoryDisplayLabel = (value: string) =>
    PLAYER_CATEGORIES.find((c) => c.value === value)?.label || value;

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 flex flex-col">
      {/* Standalone Top Header — Hidden when printing A4 PDF */}
      <header className="print:hidden border-b border-white/10 bg-[#090C12]/95 px-5 sm:px-8 py-4">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {branding.leagueLogo && (
              <img
                src={branding.leagueLogo}
                alt="League Logo"
                className="w-10 h-10 object-contain rounded-lg shrink-0"
              />
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-amber-400 truncate">{tournamentName}</p>
              <h1 className="text-lg sm:text-xl font-display font-bold text-white tracking-tight">
                Official Player Registration Portal
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExitToHome}
              className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={onExitToLogin}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
            >
              Auction Login
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-6 py-8 flex items-start justify-center print:p-0">
        <div className="w-full max-w-3xl space-y-6">
          {!isRegistrationOpen || (isRegistrationFull && !receipt) ? (
            <div className="bg-[#111622] border border-amber-500/30 rounded-2xl p-8 text-center space-y-3">
              <ShieldAlert className="w-10 h-10 text-amber-400 mx-auto" />
              <h2 className="text-xl font-display font-bold text-white">
                {!isRegistrationOpen
                  ? 'Player Registration is Currently Closed'
                  : `Registration Full (${liveRegCount}/${maxRegistrations})`}
              </h2>
              <p className="text-sm text-slate-300 max-w-md mx-auto">
                {!isRegistrationOpen
                  ? `The Host Admin has closed new player entries for ${tournamentName}. Please contact the tournament organizers if you need an update.`
                  : `All ${maxRegistrations} player slots for ${tournamentName} have been filled. Contact the Host Admin if you need an extra slot.`}
              </p>
            </div>
          ) : receipt ? (
            <div className="space-y-5">
              {/* Action Bar — Hidden when printing */}
              <div className="print:hidden bg-[#111622] border border-emerald-500/35 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-white">
                      Registration Saved &amp; Sheet Ready
                    </p>
                    <p className="text-xs text-slate-400">
                      Ref <span className="font-mono text-amber-400">{receipt.registrationCode}</span>{' '}
                      saved permanently to the tournament roster.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={downloadingCard}
                    onClick={() => void handleDownloadCardPng()}
                    className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-sky-400 hover:opacity-95 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition-opacity whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>{downloadingCard ? 'Generating PNG...' : 'Download Profile Card PNG'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingPdf}
                    onClick={() => void handleDownloadPdf()}
                    className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>{downloadingPdf ? 'Generating PDF...' : 'Download Registration PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintSheet}
                    className="px-3.5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print A4</span>
                  </button>
                </div>
              </div>

              {pdfNotice && (
                <div className="print:hidden px-4 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
                  {pdfNotice}
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="print:hidden px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              {/* Live Generated Player Profile Card Poster */}
              <div className="print:hidden bg-[#111622] border border-sky-400/25 rounded-2xl p-5 flex flex-col items-center gap-4">
                <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                  <div>
                    <p className="text-sm font-display font-bold text-white">
                      Your Official Player Profile Card
                    </p>
                    <p className="text-xs text-slate-400">
                      Ready to download and share (960 × 1200 high-resolution PNG)
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={downloadingCard}
                    onClick={() => void handleDownloadCardPng()}
                    className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-sky-400 hover:opacity-95 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingCard ? 'Exporting...' : 'Download PNG'}</span>
                  </button>
                </div>
                <div className="w-full flex justify-center overflow-hidden">
                  <div className="origin-top scale-[0.60] sm:scale-[0.80] -mb-[240px] sm:-mb-[120px]">
                    <PlayerProfileCard
                      ref={profileCardRef}
                      leagueName={branding.leagueName}
                      leagueLogo={branding.leagueLogo}
                      cardHeaderTitle={branding.cardHeaderTitle}
                      stampText={branding.cardStampText}
                      playerPhoto={receipt.photo}
                      playerName={receipt.name}
                      roleLabel={formatCardRole(receipt.category)}
                      playerIdLabel={formatCardPlayerId({ registrationCode: receipt.registrationCode })}
                      basePriceLabel={`৳${(receipt.basePrice ?? 1000).toLocaleString('en-US')}`}
                    />
                  </div>
                </div>
              </div>

              {/* Official Printable A4 Registration Sheet (Pure Hex Colors for Flawless PDF Capture) */}
              <div className="overflow-x-auto rounded-2xl shadow-2xl shadow-black/40 print:shadow-none print:overflow-visible">
                <div
                  ref={sheetRef}
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#0F172A',
                    padding: '36px',
                    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                    minWidth: '580px',
                    boxSizing: 'border-box',
                  }}
                  className="print-sheet rounded-2xl print:rounded-none print:min-w-0"
                >
                  {/* Sheet Header */}
                  <div
                    style={{
                      borderBottom: '3px solid #D97706',
                      paddingBottom: '18px',
                      marginBottom: '24px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '16px',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '0.09em',
                          color: '#B45309',
                          textTransform: 'uppercase',
                        }}
                      >
                        Official Player Registration Sheet
                      </div>
                      <h2
                        style={{
                          fontSize: '26px',
                          fontWeight: 800,
                          color: '#0F172A',
                          marginTop: '4px',
                          lineHeight: 1.15,
                        }}
                      >
                        {tournamentName}
                      </h2>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: '10px', color: '#64748B', textTransform: 'uppercase', fontWeight: 600 }}>
                        Reference Code
                      </div>
                      <div
                        style={{
                          fontSize: '18px',
                          fontWeight: 800,
                          fontFamily: 'monospace',
                          color: '#B45309',
                          marginTop: '2px',
                        }}
                      >
                        {receipt.registrationCode}
                      </div>
                      <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
                        Date: {formatRegistrationDate(receipt.registeredAt)}
                      </div>
                    </div>
                  </div>

                  {/* Player Photo + Headline Summary */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '22px',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      borderRadius: '12px',
                      padding: '18px',
                      marginBottom: '24px',
                    }}
                  >
                    {receipt.photo ? (
                      <img
                        src={receipt.photo}
                        alt={receipt.name}
                        style={{
                          width: '120px',
                          height: '120px',
                          borderRadius: '12px',
                          objectFit: 'cover',
                          border: '2px solid #D97706',
                          flexShrink: 0,
                          display: 'block',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '120px',
                          height: '120px',
                          borderRadius: '12px',
                          backgroundColor: '#0F172A',
                          color: '#F59E0B',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '36px',
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {receipt.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A' }}>
                        {receipt.name}
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#B45309', marginTop: '4px' }}>
                        {categoryDisplayLabel(receipt.category)}
                      </div>
                      <div
                        style={{
                          marginTop: '12px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '18px',
                          fontSize: '12px',
                          color: '#334155',
                        }}
                      >
                        <span>
                          <strong>Jersey #:</strong>{' '}
                          <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                            #{receipt.jerseyNumber}
                          </span>
                        </span>
                        <span>
                          <strong>Size:</strong>{' '}
                          <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                            {receipt.jerseySize}
                          </span>
                        </span>
                        <span>
                          <strong>Age:</strong> {receipt.age} yrs
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Structured Table of All Submitted Fields */}
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      border: '1px solid #CBD5E1',
                      fontSize: '13px',
                    }}
                  >
                    <tbody>
                      {[
                        ['1. Player Full Name', receipt.name],
                        ['2. Age', `${receipt.age} Years`],
                        ['3. Playing Category', categoryDisplayLabel(receipt.category)],
                        ['4. Jersey Size', receipt.jerseySize],
                        ['5. Jersey Name (Printed on Back)', receipt.jerseyName],
                        ['6. Jersey Number', `#${receipt.jerseyNumber}`],
                        ['7. Confirmation Mobile Number', receipt.mobileNumber],
                        ['8. Registration Date', formatRegistrationDate(receipt.registeredAt)],
                        ['9. Registration Status', 'Submitted — Pending Host Verification'],
                        ...(receipt.notes ? [['10. Notes / Highlights', receipt.notes]] : []),
                      ].map(([label, value], idx) => (
                        <tr
                          key={label}
                          style={{
                            backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                            borderBottom: '1px solid #E2E8F0',
                          }}
                        >
                          <td
                            style={{
                              padding: '11px 14px',
                              fontWeight: 600,
                              color: '#475569',
                              width: '42%',
                              borderRight: '1px solid #E2E8F0',
                            }}
                          >
                            {label}
                          </td>
                          <td
                            style={{
                              padding: '11px 14px',
                              fontWeight: 700,
                              color: '#0F172A',
                            }}
                          >
                            {value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Official Confirmation Footer */}
                  <div
                    style={{
                      marginTop: '28px',
                      paddingTop: '16px',
                      borderTop: '1px dashed #CBD5E1',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-end',
                      fontSize: '11px',
                      color: '#64748B',
                    }}
                  >
                    <div>
                      <div>Keep this PDF sheet for tournament check-in and jersey distribution.</div>
                      <div style={{ marginTop: '3px', fontFamily: 'monospace' }}>
                        Verified Entry ID: {receipt.registrationCode}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '5px', width: '160px', color: '#334155', fontWeight: 600 }}>
                        Organizer Signature
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Secondary Post-Submit Actions */}
              <div className="print:hidden flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={copyReceiptText}
                  className="px-4 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
                >
                  {copiedReceipt ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied Confirmation</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Copy Confirmation Slip</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={resetForAnother}
                  className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register Another Player</span>
                </button>
              </div>
            </div>
          ) : (
            /* Public Player Registration Form — Exact Field Order from Guide */
            <form
              onSubmit={handleSubmit}
              className="bg-[#111622] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div className="pb-4 border-b border-white/10 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-display font-bold text-white">
                      Player Registration Form
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                      Complete every field to register and download your official Profile Card PNG
                      &amp; A4 Registration Sheet PDF.
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono font-bold text-amber-400 tabular-nums">
                      {liveRegCount} / {maxRegistrations} Registered
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {remainingSpots} {remainingSpots === 1 ? 'spot' : 'spots'} left
                    </p>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#090C12] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((liveRegCount / Math.max(1, maxRegistrations)) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Field 1: Player Photo Upload (with live preview, converted to Base64 Data URL via HTML Canvas) */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-200">
                  1. Player Photo (প্লেয়ারের ছবি)
                </label>
                <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-[#090C12] border border-white/10">
                  <PlayerAvatar name={name || 'Player'} photo={photo} size="lg" />
                  <div className="flex-1 text-center sm:text-left space-y-2 w-full">
                    <p className="text-xs text-slate-300">
                      Upload a clear headshot/portrait. It is saved permanently and embedded in your
                      A4 PDF sheet.
                    </p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                      <label className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                        <Camera className="w-3.5 h-3.5" />
                        <span>{photo ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {photo && (
                        <button
                          type="button"
                          onClick={() => setPhoto('')}
                          className="px-3 py-2 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-red-400"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Field 2: Player Name */}
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  2. Player Name (সম্পূর্ণ নাম) <span className="text-red-400">*</span>
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  placeholder="e.g. Tariqul Islam"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Field 3: Age & Field 4: Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-age" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    3. Age (বয়স) <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="reg-age"
                    type="number"
                    required
                    min={8}
                    max={99}
                    placeholder="e.g. 24"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label htmlFor="reg-category" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    4. Category (ক্যাটাগরি) <span className="text-red-400">*</span>
                  </label>
                  <select
                    id="reg-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    {PLAYER_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Field 5: Jersey Size, Field 6: Jersey Name, Field 7: Jersey Number */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="reg-jersey-size" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    5. Jersey Size (জার্সি সাইজ) <span className="text-red-400">*</span>
                  </label>
                  <select
                    id="reg-jersey-size"
                    value={jerseySize}
                    onChange={(e) => setJerseySize(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  >
                    {JERSEY_SIZES.map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="reg-jersey-name" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    6. Jersey Name (জার্সির নাম) <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="reg-jersey-name"
                    type="text"
                    required
                    maxLength={24}
                    placeholder="e.g. TARIQ"
                    value={jerseyName}
                    onChange={(e) => setJerseyName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm uppercase font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label htmlFor="reg-jersey-number" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    7. Jersey Number (জার্সি নাম্বার) <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="reg-jersey-number"
                    type="text"
                    required
                    maxLength={10}
                    placeholder="e.g. 45"
                    value={jerseyNumber}
                    onChange={(e) => setJerseyNumber(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Field 8: Confirmation Mobile Number (Private to Host Admin) */}
              <div className="pt-4 border-t border-white/10">
                <label htmlFor="reg-mobile" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Mobile Number for Confirmation (মোবাইল নাম্বার){' '}
                  <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-mobile"
                    type="tel"
                    required
                    placeholder="e.g. 017XXXXXXXX"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Optional Playing Notes */}
              <div>
                <label htmlFor="reg-notes" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Playing Highlights / Notes (Optional)
                </label>
                <input
                  id="reg-notes"
                  type="text"
                  maxLength={150}
                  placeholder="e.g. Right-arm medium pace, top-order batter"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>{submitting ? 'Submitting Registration...' : 'Submit & Generate Registration Sheet'}</span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
