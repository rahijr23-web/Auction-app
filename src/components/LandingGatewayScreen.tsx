import { ArrowRight, FileText, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import type { PublicBootstrapInfo } from '../types/auction';

interface LandingGatewayScreenProps {
  bootstrap: PublicBootstrapInfo | null;
  onOpenRegistration: () => void;
  onOpenLogin: () => void;
}

export function LandingGatewayScreen({
  bootstrap,
  onOpenRegistration,
  onOpenLogin,
}: LandingGatewayScreenProps) {
  const tournamentName = bootstrap?.tournamentName || 'ZBSM Premier League Auction';
  const registrationOpen = bootstrap?.registrationOpen ?? true;

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 relative overflow-hidden flex flex-col">
      {/* Atmospheric Broadcast Arena Backdrop */}
      <img
        src="/src/assets/images/auction_stage_backdrop_1797490275782.jpg"
        alt="ZBSM Live Auction Broadcast Stage"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#090C12]/80 via-[#090C12]/88 to-[#090C12] pointer-events-none" />

      {/* Top Bar */}
      <header className="relative z-10 border-b border-white/10 px-5 sm:px-10 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-amber-400">
              Official Tournament Portal
            </p>
            <h1 className="text-base sm:text-lg font-display font-bold text-white truncate">
              {tournamentName}
            </h1>
          </div>

          <button
            type="button"
            onClick={onOpenLogin}
            className="px-4 py-2 rounded-lg border border-white/15 hover:border-white/30 bg-[#111622]/80 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-amber-400" />
            <span>Login</span>
          </button>
        </div>
      </header>

      {/* Main Centered Gateway with Two Prominent Primary Action Cards */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 sm:px-8 py-12">
        <div className="w-full max-w-5xl space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-amber-400">
              {tournamentName}
            </p>
            <h2 className="text-3xl sm:text-5xl font-display font-extrabold text-white tracking-tight text-balance leading-[1.1]">
              Player Registration &amp; Live Auction Hub
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Choose Player Registration to submit your player profile and download your official A4
              PDF confirmation sheet, or select Login to enter the live auction room.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card A: Player Registration */}
            <button
              type="button"
              onClick={onOpenRegistration}
              className="group text-left bg-[#111622]/95 hover:bg-[#151B2B] border border-amber-400/35 hover:border-amber-400 rounded-2xl p-7 sm:p-9 flex flex-col justify-between gap-8 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shadow-xl shadow-black/30"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                    <UserPlus className="w-6 h-6 text-amber-400" />
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      registrationOpen ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {registrationOpen ? 'Open for Entries' : 'Closed'}
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl font-display font-bold text-white">
                    Player Registration
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Upload your player photo, enter your name, age, category, jersey size, jersey
                    name, jersey number, and confirmation mobile number.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Includes instant A4 Registration Sheet PDF download</span>
                </div>
              </div>

              <div className="w-full py-3.5 px-5 rounded-xl bg-amber-500 group-hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-between transition-colors">
                <span>Open Registration Form</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>

            {/* Card B: Login (Host Admin, Team Manager, Stage Display, Public Viewer) */}
            <button
              type="button"
              onClick={onOpenLogin}
              className="group text-left bg-[#111622]/95 hover:bg-[#151B2B] border border-white/15 hover:border-white/35 rounded-2xl p-7 sm:p-9 flex flex-col justify-between gap-8 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shadow-xl shadow-black/30"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-800 border border-white/15 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6 text-slate-100" />
                  </div>
                  <span className="text-xs font-medium text-slate-400">PIN Protected</span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl font-display font-bold text-white">Login</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Sign in to the live auction room as Host Admin, Franchise Team Manager, Stage
                    Display big screen, or Public Viewer.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <LogIn className="w-4 h-4 text-slate-300 shrink-0" />
                  <span>Real-time synchronized bidding engine &amp; hammer controls</span>
                </div>
              </div>

              <div className="w-full py-3.5 px-5 rounded-xl bg-slate-800 group-hover:bg-white text-white group-hover:text-slate-950 font-bold text-sm flex items-center justify-between transition-colors">
                <span>Enter Auction Login</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
