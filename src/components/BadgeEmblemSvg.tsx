import type { AchievementEmblem } from '../types/motorota';

interface BadgeEmblemSvgProps {
  emblem: AchievementEmblem;
  unlocked?: boolean;
  sponsored?: boolean;
  accentHex?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BadgeEmblemSvg({
  emblem,
  unlocked = true,
  sponsored = false,
  accentHex,
  size = 'md',
}: BadgeEmblemSvgProps) {
  const dim = size === 'sm' ? 'w-12 h-12' : size === 'lg' ? 'w-20 h-20' : 'w-16 h-16';
  const rimStart = accentHex ? '#FFFFFF' : sponsored ? '#FDE047' : unlocked ? '#FDBA74' : '#71717A';
  const rimMid = accentHex ?? (sponsored ? '#B45309' : unlocked ? '#92400E' : '#52525B');
  const rimEnd = accentHex ? '#0F172A' : sponsored ? '#B45309' : unlocked ? '#9A3412' : '#27272A';
  const safeAccent = accentHex ? accentHex.replace(/[^a-zA-Z0-9]/g, '') : 'std';
  const uid = `emblem-${emblem}-${safeAccent}-${sponsored ? 'sp' : unlocked ? 'on' : 'off'}`;

  return (
    <svg
      viewBox="0 0 80 80"
      className={`${dim} shrink-0 drop-shadow-[0_6px_14px_rgba(249,115,22,0.28)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={rimStart} />
          <stop offset="50%" stopColor={rimMid} />
          <stop offset="100%" stopColor={rimEnd} />
        </linearGradient>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor={sponsored ? '#2B1D0E' : '#1E232B'} />
          <stop offset="100%" stopColor="#0B0C0F" />
        </radialGradient>
        <linearGradient id={`${uid}-beam`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#B45309" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      {/* Outer Metallic Frame: Shield for Şile, Medallion Circle for others */}
      {emblem === 'sile' ? (
        <>
          <path
            d="M40 5L68 15V39C68 56 56 68 40 75C24 68 12 56 12 39V15L40 5Z"
            fill={`url(#${uid}-bg)`}
            stroke={`url(#${uid}-rim)`}
            strokeWidth="3.2"
          />
          {/* Sea horizon & winding coastal road */}
          <path d="M16 42H64" stroke="#38BDF8" strokeWidth="1.4" opacity="0.6" />
          <path
            d="M17 48C26 45 34 49 43 46C51 43 58 46 63 45"
            stroke="#7DD3FC"
            strokeWidth="1.2"
            fill="none"
            opacity="0.55"
          />
          <path
            d="M44 26C32 34 54 44 31 58C26 61 36 67 40 69"
            stroke="#B45309"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M44 26C32 34 54 44 31 58"
            stroke="#FEF3C7"
            strokeWidth="1.2"
            strokeDasharray="3 3"
            fill="none"
          />
          <circle cx="53" cy="24" r="5" fill="#FBBF24" opacity="0.9" />
        </>
      ) : (
        <>
          <circle
            cx="40"
            cy="40"
            r="35"
            fill={`url(#${uid}-bg)`}
            stroke={`url(#${uid}-rim)`}
            strokeWidth="3.5"
          />
          <circle
            cx="40"
            cy="40"
            r="30"
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />

          {emblem === 'night' && (
            <>
              {/* Crescent Moon + Headlight Beam */}
              <path
                d="M36 16C26 17 20 26 22 36C24 44 32 49 40 48C33 45 29 38 30 30C31 24 33 19 36 16Z"
                fill="#E5E7EB"
              />
              <circle cx="49" cy="23" r="1.4" fill="#FDE68A" />
              <circle cx="55" cy="31" r="1.1" fill="#FDE68A" opacity="0.8" />
              <circle cx="45" cy="17" r="1" fill="#FFFFFF" opacity="0.7" />
              {/* Headlight cone */}
              <path d="M27 55L64 40L64 60L27 55Z" fill={`url(#${uid}-beam)`} />
              <circle cx="27" cy="55" r="4" fill="#FEF08A" stroke="#B45309" strokeWidth="1.5" />
            </>
          )}

          {emblem === 'curves' && (
            <>
              {/* Mountain peaks + switchback asphalt */}
              <path
                d="M15 47L31 23L43 38L52 26L66 47Z"
                fill="#272B33"
                stroke="#9CA3AF"
                strokeWidth="1.4"
              />
              <path d="M31 23L36 30L28 31Z" fill="#F3F4F6" opacity="0.8" />
              <path d="M52 26L56 32L49 32Z" fill="#F3F4F6" opacity="0.8" />
              <path
                d="M39 39C26 44 54 50 28 60C25 61 36 67 45 69"
                stroke="#B45309"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M39 39C26 44 54 50 28 60"
                stroke="#FEF3C7"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                fill="none"
              />
            </>
          )}

          {emblem === 'aegean' && (
            <>
              {/* Golden Aegean sun + coastal curve */}
              <circle cx="40" cy="31" r="11" fill="#B45309" opacity="0.9" />
              <path d="M14 45C24 39 36 44 48 41C56 39 62 42 66 44V58H14Z" fill="#181C24" />
              <path
                d="M22 61C34 53 45 55 58 47"
                stroke="#FBBF24"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M24 61C35 53 46 55 57 48"
                stroke="#FFFFFF"
                strokeWidth="1.1"
                strokeDasharray="3 3"
                fill="none"
              />
            </>
          )}

          {emblem === 'alps' && (
            <>
              <path
                d="M14 52L34 19L47 39L55 28L67 52Z"
                fill="#1F242D"
                stroke="#CBD5E1"
                strokeWidth="1.5"
              />
              <path d="M34 19L41 31L27 31Z" fill="#FFFFFF" opacity="0.9" />
              <path
                d="M24 59L40 49L56 59"
                stroke="#F59E0B"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </>
          )}
        </>
      )}
    </svg>
  );
}
