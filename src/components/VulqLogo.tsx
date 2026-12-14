interface VulqLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export function VulqLogo({ size = 'md', showWordmark = true }: VulqLogoProps) {
  const iconDim = size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-11 h-11' : 'w-8 h-8';
  const textClass =
    size === 'sm'
      ? 'text-[15px]'
      : size === 'lg'
        ? 'text-2xl'
        : 'text-lg lg:text-xl';
  const gapClass = size === 'sm' ? 'gap-1.5' : 'gap-2.5';

  return (
    <span className={`inline-flex items-center ${gapClass} select-none whitespace-nowrap shrink-0`}>
      <svg
        viewBox="0 0 48 48"
        className={`${iconDim} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vulq-metal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="45%" stopColor="#B45309" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id="vulq-carbon" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1D2026" />
            <stop offset="100%" stopColor="#0C0D10" />
          </linearGradient>
        </defs>
        <rect
          x="1.5"
          y="1.5"
          width="45"
          height="45"
          rx="11"
          fill="url(#vulq-carbon)"
          stroke="url(#vulq-metal)"
          strokeWidth="1.8"
        />
        {/* Sharp V + Q interlocking emblem inspired by the VULQ metallic icon */}
        <path
          d="M10 13.5L21.5 36.5L32.5 14.5H27.2L21.5 26.8L15.6 13.5H10Z"
          fill="url(#vulq-metal)"
        />
        <path
          d="M29 21.5C33.4 21.5 36.8 24.7 36.8 29C36.8 33.3 33.4 36.5 29 36.5C27.2 36.5 25.6 35.9 24.3 34.9L26.9 31.8C27.5 32.3 28.2 32.6 29 32.6C31.2 32.6 32.8 31 32.8 29C32.8 27 31.2 25.4 29 25.4C28.4 25.4 27.9 25.5 27.4 25.7L29 21.5Z"
          fill="#E5E7EB"
          opacity="0.92"
        />
        <path d="M32.5 33.2L38 38.2L35.4 40L30.2 35.1Z" fill="url(#vulq-metal)" />
      </svg>
      {showWordmark && (
        <span className={`font-display font-extrabold tracking-wide text-white ${textClass}`}>
          VUL<span className="text-orange-500">Q</span>
        </span>
      )}
    </span>
  );
}
