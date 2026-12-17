import { useState } from 'react';

interface AvatarProps {
  src: string | null | undefined;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ringColor?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-10 w-10 text-xs',
  md: 'h-14 w-14 text-sm',
  lg: 'h-20 w-20 text-lg',
  xl: 'h-24 w-24 text-xl',
};

export function Avatar({
  src,
  alt,
  size = 'md',
  ringColor,
  className = '',
}: AvatarProps) {
  const [errored, setErrored] = useState(false);
  const initials = alt
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-zinc-800 ${SIZE_MAP[size]} ${className}`}
      style={
        ringColor
          ? { boxShadow: `0 0 0 2.5px ${ringColor}` }
          : undefined
      }
    >
      {src && !errored ? (
        <img
          src={src}
          alt={alt}
          crossOrigin={src.includes('sleepercdn.com') ? 'anonymous' : undefined}
          onError={() => setErrored(true)}
          className="h-full w-full object-cover"
          loading="eager"
          decoding="async"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-zinc-800 font-display font-bold text-white/80">
          {initials || '?'}
        </div>
      )}
    </div>
  );
}
