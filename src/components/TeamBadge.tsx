import { useState } from 'react';
import type { Team } from '../types/auction';

interface TeamBadgeProps {
  team: Pick<Team, 'name' | 'shortCode' | 'color' | 'logo'>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-9 h-9 text-[11px] rounded-lg',
  md: 'w-11 h-11 text-xs rounded-xl',
  lg: 'w-14 h-14 text-sm rounded-xl',
};

export function TeamBadge({ team, size = 'md', className = '' }: TeamBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (team.logo && !imgFailed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} overflow-hidden border border-white/15 bg-[#090C12] shrink-0 flex items-center justify-center ${className}`}
        style={{ boxShadow: `0 0 0 1px ${team.color}33` }}
      >
        <img
          src={team.logo}
          alt={`${team.name} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} flex items-center justify-center font-mono font-bold text-slate-950 shrink-0 ${className}`}
      style={{ backgroundColor: team.color || '#EAB308' }}
    >
      {team.shortCode}
    </div>
  );
}
