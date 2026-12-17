interface PositionBadgeProps {
  pos: string;
  size?: 'xs' | 'sm';
}

const POS_STYLES: Record<string, string> = {
  QB: 'bg-[#EF476F]/22 text-[#FF7597] border-[#EF476F]/40',
  RB: 'bg-[#00CEB8]/20 text-[#2CE6D0] border-[#00CEB8]/40',
  WR: 'bg-[#38BDF8]/20 text-[#67D4FF] border-[#38BDF8]/40',
  TE: 'bg-[#F59E0B]/20 text-[#FBBF24] border-[#F59E0B]/40',
  K: 'bg-[#A78BFA]/22 text-[#C4B5FD] border-[#A78BFA]/40',
  DEF: 'bg-[#F97316]/22 text-[#FDBA74] border-[#F97316]/40',
  DL: 'bg-[#FB7185]/22 text-[#FDA4AF] border-[#FB7185]/40',
  LB: 'bg-[#34D399]/20 text-[#6EE7B7] border-[#34D399]/40',
  DB: 'bg-[#60A5FA]/20 text-[#93C5FD] border-[#60A5FA]/40',
  BN: 'bg-slate-400/18 text-slate-300 border-slate-400/30',
  START: 'bg-[#00CEB8]/20 text-[#2CE6D0] border-[#00CEB8]/40',
  FLEX: 'bg-[#818CF8]/22 text-[#A5B4FC] border-[#818CF8]/40',
  SUPER_FLEX: 'bg-[#EC4899]/22 text-[#F9A8D4] border-[#EC4899]/40',
};

export function PositionBadge({ pos, size = 'xs' }: PositionBadgeProps) {
  const key = pos.toUpperCase();
  const style = POS_STYLES[key] || 'bg-white/12 text-white/80 border-white/20';
  const sizing =
    size === 'xs'
      ? 'px-1.5 py-[1px] text-[9px] rounded-[5px]'
      : 'px-2 py-0.5 text-[10px] rounded-[6px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border font-mono-stat font-bold uppercase tracking-wider ${style} ${sizing}`}
    >
      {key === 'SUPER_FLEX' ? 'SF' : key}
    </span>
  );
}

export function SleeperWrappedMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path
        d="M19.8 6.4C14.7 7 11.1 11.7 11.8 16.8c.5 4.1 3.7 7.2 7.7 7.9-1.4.6-2.9 1-4.5 1-6 0-10.8-4.8-10.8-10.8S9 4.1 15 4.1c1.8 0 3.4.4 4.8 1.2v1.1z"
        fill="#00CEB8"
      />
      <circle cx="21.5" cy="10.2" r="2.2" fill="#38BDF8" />
      <circle cx="23.2" cy="16.5" r="1.3" fill="#00CEB8" />
    </svg>
  );
}
