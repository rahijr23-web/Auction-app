import { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, Monitor, ShieldCheck, UserPlus, Users } from 'lucide-react';
import type { PublicBootstrapInfo, RoleType } from '../types/auction';

interface RoleLoginScreenProps {
  bootstrap: PublicBootstrapInfo | null;
  isLoggingIn: boolean;
  errorMessage: string | null;
  onLogin: (role: RoleType, pin: string, teamId?: string) => Promise<boolean>;
  onClearError: () => void;
  onOpenRegistration: () => void;
}

const ROLE_OPTIONS: Array<{
  id: RoleType;
  label: string;
  subtitle: string;
  icon: typeof ShieldCheck;
}> = [
  {
    id: 'host',
    label: 'Host Admin',
    subtitle: 'Control lots, timer, hammer, CSV/JSON import, and access PINs',
    icon: ShieldCheck,
  },
  {
    id: 'manager',
    label: 'Team Manager',
    subtitle: 'Place live franchise bids and track squad purse limits',
    icon: Users,
  },
  {
    id: 'stage',
    label: 'Stage Display',
    subtitle: 'Projector & auditorium big-screen broadcast feed',
    icon: Monitor,
  },
  {
    id: 'viewer',
    label: 'Public Viewer',
    subtitle: 'Read-only live scoreboard, player pool, and sold ledger',
    icon: Eye,
  },
];

export function RoleLoginScreen({
  bootstrap,
  isLoggingIn,
  errorMessage,
  onLogin,
  onClearError,
  onOpenRegistration,
}: RoleLoginScreenProps) {
  const [selectedRole, setSelectedRole] = useState<RoleType>('host');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const teams = bootstrap?.teams ?? [];
  const validSelectedTeamId =
    selectedTeamId && teams.some((t) => t.id === selectedTeamId) ? selectedTeamId : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    await onLogin(
      selectedRole,
      pin.trim(),
      selectedRole === 'manager' && validSelectedTeamId ? validSelectedTeamId : undefined,
    );
  };

  const quickFill = (role: RoleType, demoPin: string, teamId?: string) => {
    onClearError();
    setSelectedRole(role);
    setSelectedTeamId(teamId || '');
    setPin(demoPin);
  };

  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.id === selectedRole)!;

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 flex flex-col">
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Atmospheric Arena Column */}
        <div className="order-2 lg:order-1 lg:col-span-6 relative overflow-hidden border-t lg:border-t-0 lg:border-r border-white/10 flex flex-col justify-between p-8 lg:p-14 min-h-[280px]">
          <img
            src="/src/assets/images/auction_stage_backdrop_1797490275782.jpg"
            alt="ZBSM Live Auction Broadcast Stage"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090C12] via-[#090C12]/70 to-[#090C12]/45" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              {bootstrap?.leagueLogo && (
                <img
                  src={bootstrap.leagueLogo}
                  alt="League Logo"
                  className="w-12 h-12 object-contain rounded-lg shrink-0"
                />
              )}
              <p className="text-xs font-medium tracking-wide text-amber-400">
                {bootstrap?.tournamentName || 'ZBSM Premier League Auction'}
              </p>
            </div>
            <h1 className="mt-3 text-3xl lg:text-5xl font-display font-bold tracking-tight text-white text-balance leading-[1.1]">
              Role-Authenticated Live Player Auction
            </h1>
            <p className="mt-4 text-sm lg:text-base text-slate-300 max-w-xl leading-relaxed">
              Isolated command decks for the Auction Host, Franchise Managers, Big-Screen Stage
              Display, and Spectators—synchronized in real time over authoritative server state.
            </p>
          </div>

          <div className="relative z-10 mt-10 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-slate-400">Host Deck</p>
              <p className="mt-1 text-sm font-semibold text-white">Full Hammer &amp; Import</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Manager Desk</p>
              <p className="mt-1 text-sm font-semibold text-white">Locked Team Bidding</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Stage Screen</p>
              <p className="mt-1 text-sm font-semibold text-white">Zero-Button Broadcast</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Public Feed</p>
              <p className="mt-1 text-sm font-semibold text-white">Read-Only Tracker</p>
            </div>
          </div>
        </div>

        {/* Right Role Access Gateway */}
        <div className="order-1 lg:order-2 lg:col-span-6 flex items-center justify-center p-5 sm:p-10 lg:p-14">
          <div className="w-full max-w-lg space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-amber-400 lg:hidden mb-1">
                  {bootstrap?.tournamentName || 'ZBSM Premier League Auction'}
                </p>
                <h2 className="text-2xl font-display font-bold text-white">Select Access Role</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Choose Host Admin, Team Manager, Stage Display, or Public Viewer and enter your PIN.
                </p>
              </div>
            </div>

            {/* 4 Role Selector Buttons */}
            <div className="grid grid-cols-2 gap-3" role="tablist" aria-label="Auction Roles">
              {ROLE_OPTIONS.map((role) => {
                const Icon = role.icon;
                const active = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedRole(role.id);
                      onClearError();
                    }}
                    className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      active
                        ? 'bg-amber-500/10 border-amber-400/70 text-white'
                        : 'bg-[#111622] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-amber-400' : 'text-slate-400'}`}
                    />
                    <span className="text-sm font-semibold whitespace-nowrap truncate">
                      {role.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSubmit}
              className="bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5"
            >
              <div className="pb-4 border-b border-white/10">
                <p className="text-sm font-semibold text-white">{activeRoleMeta.label}</p>
                <p className="mt-0.5 text-xs text-slate-400">{activeRoleMeta.subtitle}</p>
              </div>

              {selectedRole === 'manager' && (
                <div>
                  <label
                    htmlFor="team-select"
                    className="block text-xs font-medium text-slate-300 mb-2"
                  >
                    Franchise Team
                  </label>
                  <select
                    id="team-select"
                    value={validSelectedTeamId}
                    onChange={(e) => {
                      setSelectedTeamId(e.target.value);
                      onClearError();
                    }}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="">Auto-detect from unique Team Code</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="role-pin-input"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {selectedRole === 'manager' ? 'Unique Team Code / PIN' : 'Access PIN / Password'}
                  </label>
                  {bootstrap?.usingDefaultPins && selectedRole === 'host' && (
                    <button
                      type="button"
                      onClick={() => quickFill('host', '2026')}
                      className="text-[11px] font-medium text-amber-400 hover:text-amber-300 underline"
                    >
                      Use Starter PIN (2026)
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="role-pin-input"
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={
                      selectedRole === 'manager' ? 'Enter team code (e.g. 1001)' : 'Enter PIN code'
                    }
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value);
                      if (errorMessage) onClearError();
                    }}
                    className="w-full h-11 pl-10 pr-11 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono tracking-widest text-white placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    onClick={() => setShowPin((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-white"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn || !pin.trim()}
                className="w-full h-11 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Lock className="w-4 h-4" />
                <span>{isLoggingIn ? 'Verifying PIN...' : `Enter as ${activeRoleMeta.label}`}</span>
              </button>
            </form>

            {/* Separate Dedicated Player Registration Portal Link */}
            <div className="bg-[#111622]/70 border border-white/10 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-white">Want to register as a player?</p>
                <p className="text-[11px] text-slate-400">
                  Open the dedicated public registration page (no auction PIN needed).
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenRegistration}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-xs font-semibold text-amber-300 flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Open Registration Portal</span>
              </button>
            </div>

            {bootstrap?.usingDefaultPins && (
              <div className="bg-[#111622]/70 border border-white/10 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-300">
                    Starter Access PINs (Click to autofill for testing)
                  </p>
                  <span className="text-xs text-slate-500">Editable inside Host Admin</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => quickFill('host', '2026')}
                    className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/10 hover:border-amber-400/50 text-left transition-colors"
                  >
                    <span className="block text-[11px] text-slate-400">Host Admin</span>
                    <span className="block text-xs font-mono text-amber-400 mt-0.5">2026</span>
                  </button>
                  {bootstrap?.starterTeamId && (
                    <button
                      type="button"
                      onClick={() => quickFill('manager', '1001', bootstrap.starterTeamId)}
                      className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/10 hover:border-amber-400/50 text-left transition-colors"
                    >
                      <span className="block text-[11px] text-slate-400">Team 1 Mgr</span>
                      <span className="block text-xs font-mono text-white mt-0.5">1001</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => quickFill('stage', '8888')}
                    className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/10 hover:border-amber-400/50 text-left transition-colors"
                  >
                    <span className="block text-[11px] text-slate-400">Stage Screen</span>
                    <span className="block text-xs font-mono text-white mt-0.5">8888</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => quickFill('viewer', '1111')}
                    className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/10 hover:border-amber-400/50 text-left transition-colors"
                  >
                    <span className="block text-[11px] text-slate-400">Public Viewer</span>
                    <span className="block text-xs font-mono text-white mt-0.5">1111</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
