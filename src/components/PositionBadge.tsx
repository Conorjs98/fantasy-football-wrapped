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

export function WrappedBrandMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="15" width="4.5" height="9" rx="2.25" fill="#38BDF8" />
      <rect x="11.5" y="10" width="4.5" height="14" rx="2.25" fill="#00CEB8" />
      <rect x="19" y="5" width="4.5" height="19" rx="2.25" fill="#00CEB8" />
      <path d="M8.5 4.2 10 6.8 12.6 8.3 10 9.8 8.5 12.4 7 9.8 4.4 8.3 7 6.8 8.5 4.2Z" fill="#FBBF24" />
    </svg>
  );
}
