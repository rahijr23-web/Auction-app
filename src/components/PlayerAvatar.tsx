import { useState } from 'react';

interface PlayerAvatarProps {
  name: string;
  photo?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  sm: 'w-10 h-10 text-xs',
  md: 'w-14 h-14 text-sm',
  lg: 'w-28 h-28 text-2xl',
  xl: 'w-56 h-56 lg:w-72 lg:h-72 text-5xl',
};

export function PlayerAvatar({ name, photo, size = 'md', className = '' }: PlayerAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(photo && photo.trim() && failedSrc !== photo);

  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-slate-900 border border-white/10 shrink-0 flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={photo}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(photo || null)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-slate-300 select-none">
          <span className="font-display font-bold tracking-tight">{getInitials(name)}</span>
        </div>
      )}
    </div>
  );
}
