import { useState } from 'react';
import { PRESET_AVATARS } from '../data/catalog';

interface AvatarBadgeProps {
  avatarId: string;
  customAvatarUrl?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ring?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};

export function AvatarBadge({
  avatarId,
  customAvatarUrl,
  name,
  size = 'md',
  ring = false,
}: AvatarBadgeProps) {
  const [imgError, setImgError] = useState(false);
  const preset = PRESET_AVATARS.find((a) => a.id === avatarId) ?? PRESET_AVATARS[0];
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || preset.initials;

  const ringClass = ring ? 'ring-2 ring-orange-500/80 ring-offset-2 ring-offset-[#0B0C0E]' : '';

  if (customAvatarUrl && !imgError) {
    return (
      <div
        className={`relative rounded-full overflow-hidden shrink-0 bg-[#181B20] border border-white/10 ${SIZE_CLASSES[size]} ${ringClass}`}
      >
        <img
          src={customAvatarUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={name}
      style={{
        background: `linear-gradient(145deg, ${preset.bgFrom} 0%, ${preset.bgTo} 100%)`,
      }}
      className={`relative rounded-full overflow-hidden shrink-0 border border-white/12 flex items-center justify-center font-display font-bold tracking-tight text-white select-none ${SIZE_CLASSES[size]} ${ringClass}`}
    >
      <svg
        viewBox="0 0 48 48"
        className="absolute inset-0 w-full h-full opacity-35 pointer-events-none"
        aria-hidden="true"
      >
        {preset.style === 'helmet' && (
          <path
            d="M11 28C11 18 17 12 25 12C33 12 37 18 37 25L33 27H23L19 32H13C11.8 31 11 29.6 11 28Z"
            fill="none"
            stroke={preset.accentHex}
            strokeWidth="2.2"
          />
        )}
        {preset.style === 'visor' && (
          <>
            <path d="M8 22H40" stroke={preset.accentHex} strokeWidth="2.5" />
            <path d="M12 28H36" stroke={preset.accentHex} strokeWidth="1.5" opacity="0.6" />
          </>
        )}
        {preset.style === 'compass' && (
          <>
            <circle cx="24" cy="24" r="14" fill="none" stroke={preset.accentHex} strokeWidth="1.6" />
            <path d="M24 10L27 24L24 38L21 24Z" fill={preset.accentHex} opacity="0.5" />
          </>
        )}
        {preset.style === 'crest' && (
          <path
            d="M24 8L37 15V27C37 33 31 38 24 41C17 38 11 33 11 27V15L24 8Z"
            fill="none"
            stroke={preset.accentHex}
            strokeWidth="2"
          />
        )}
        {preset.style === 'wing' && (
          <path
            d="M8 26C16 20 26 16 40 14C34 22 25 27 12 31"
            fill="none"
            stroke={preset.accentHex}
            strokeWidth="2.2"
          />
        )}
        {preset.style === 'wheel' && (
          <>
            <circle cx="24" cy="24" r="15" fill="none" stroke={preset.accentHex} strokeWidth="2" />
            <circle cx="24" cy="24" r="6" fill="none" stroke={preset.accentHex} strokeWidth="1.5" />
          </>
        )}
      </svg>
      <span className="relative z-10">{initials}</span>
    </div>
  );
}
