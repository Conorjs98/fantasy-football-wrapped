import { motion } from 'framer-motion';

export type BgVariant =
  | 'waves'
  | 'cobalt'
  | 'verdict-cursed'
  | 'verdict-blessed'
  | 'verdict-even'
  | 'emerald'
  | 'honors'
  | 'playbook'
  | 'frontoffice'
  | 'rivals'
  | 'cream'
  | 'archetype'
  | 'poster'
  | 'mint-solid'
  | 'coral-solid'
  | 'sky-solid'
  | 'royal-solid'
  | 'violet-solid'
  | 'gold-solid'
  | 'obsidian-solid';

interface KineticBackgroundProps {
  variant: BgVariant;
  accent?: string;
}

// Sleeper Editorial solid color-blocked & architectural backgrounds (zero blurry glow blobs)
export function KineticBackground({ variant }: KineticBackgroundProps) {
  switch (variant) {
    case 'mint-solid':
      return <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#00CEB8]" />;

    case 'coral-solid':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#FF5A79]">
          <div className="pointer-events-none absolute inset-x-[-20%] top-20 -rotate-6 space-y-1 opacity-80">
            <div className="animate-marquee-left font-display-wide sleeper-outline-navy gap-4 text-[54px]">
              <span>POINTS FOR</span>
              <span>SLEEPER 26</span>
              <span>POINTS FOR</span>
              <span>SLEEPER 26</span>
            </div>
            <div className="animate-marquee-right font-display-wide sleeper-outline-navy gap-4 text-[54px]">
              <span>SCOREBOARD</span>
              <span>RED ZONE</span>
              <span>SCOREBOARD</span>
              <span>RED ZONE</span>
            </div>
          </div>
        </div>
      );

    case 'sky-solid':
      return <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#38BDF8]" />;

    case 'royal-solid':
      return <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#1D4ED8]" />;

    case 'violet-solid':
      return <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#A78BFA]" />;

    case 'gold-solid':
      return <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#FFD166]" />;

    case 'obsidian-solid':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#080E1A]">
          <svg
            className="animate-spark absolute right-7 top-24 h-10 w-10 text-[#00CEB8]"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4Z" />
          </svg>
          <svg
            className="animate-spark absolute bottom-28 right-12 h-6 w-6 text-[#FF5A79]"
            style={{ animationDelay: '0.8s' }}
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4Z" />
          </svg>
          <svg
            className="animate-spark absolute bottom-36 left-6 h-5 w-5 text-[#38BDF8]"
            style={{ animationDelay: '1.4s' }}
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4Z" />
          </svg>
        </div>
      );

    case 'waves':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0E182D]">
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(#00CEB8 1px, transparent 1px), linear-gradient(90deg, #00CEB8 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />
          <div className="grain-overlay" />
        </div>
      );

    case 'cobalt':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#102047]">
          <motion.svg
            viewBox="0 0 430 860"
            className="absolute inset-0 h-full w-full opacity-[0.14]"
            preserveAspectRatio="none"
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <motion.line
                key={i}
                x1={-40}
                y1={i * 120 - 40}
                x2={490}
                y2={i * 120 + 140}
                stroke={i % 2 === 0 ? '#00CEB8' : '#38BDF8'}
                strokeWidth={i % 3 === 0 ? 2 : 1}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, delay: i * 0.04, ease: 'easeOut' }}
              />
            ))}
          </motion.svg>
          <div className="grain-overlay" />
        </div>
      );

    case 'verdict-cursed':
    case 'verdict-blessed':
    case 'verdict-even': {
      const baseBg =
        variant === 'verdict-cursed'
          ? '#241020'
          : variant === 'verdict-blessed'
            ? '#0B242B'
            : '#141D35';
      const stroke =
        variant === 'verdict-cursed'
          ? '#FF5A79'
          : variant === 'verdict-blessed'
            ? '#00CEB8'
            : '#FFD166';
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ backgroundColor: baseBg }}>
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage: `linear-gradient(${stroke} 1px, transparent 1px), linear-gradient(90deg, ${stroke} 1px, transparent 1px)`,
              backgroundSize: '40px 40px',
            }}
          />
          <div className="grain-overlay" />
        </div>
      );
    }

    case 'emerald':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0B1E28]">
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                'linear-gradient(#00CEB8 1px, transparent 1px), linear-gradient(90deg, #00CEB8 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />
          <div className="grain-overlay" />
        </div>
      );

    case 'honors':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0B1221]">
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                'linear-gradient(#FFD166 1px, transparent 1px), linear-gradient(90deg, #FFD166 1px, transparent 1px)',
              backgroundSize: '38px 38px',
            }}
          />
          <div className="grain-overlay" />
        </div>
      );

    case 'playbook':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0F1930]">
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                'linear-gradient(#38BDF8 1px, transparent 1px), linear-gradient(90deg, #38BDF8 1px, transparent 1px)',
              backgroundSize: '34px 34px',
            }}
          />
          <div className="grain-overlay" />
        </div>
      );

    case 'frontoffice':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#121633]">
          <div className="absolute -left-10 top-14 -rotate-6 select-none overflow-hidden whitespace-nowrap opacity-[0.08]">
            <div className="animate-marquee-left font-display-wide sleeper-outline-white text-[64px]">
              WAIVER CLAIM · FAAB BID · TRADE ACCEPTED · WAIVER WIRE · WAIVER CLAIM · FAAB BID ·
            </div>
          </div>
          <div className="absolute -left-10 bottom-20 rotate-3 select-none overflow-hidden whitespace-nowrap opacity-[0.07]">
            <div className="animate-marquee-right font-display-wide sleeper-outline-white text-[64px]">
              3AM WAIVERS · CLAIM FAILED · ROSTER MOVE · BLOCKBUSTER · 3AM WAIVERS · CLAIM FAILED ·
            </div>
          </div>
          <div className="grain-overlay" />
        </div>
      );

    case 'rivals':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#10182B]">
          <svg
            viewBox="0 0 430 860"
            className="absolute inset-0 h-full w-full opacity-20"
            preserveAspectRatio="none"
          >
            <line
              x1="0"
              y1="520"
              x2="430"
              y2="340"
              stroke="#00CEB8"
              strokeWidth="2"
              strokeDasharray="8 8"
            />
          </svg>
          <div className="grain-overlay" />
        </div>
      );

    case 'cream':
      return <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#EEF4FB]" />;

    case 'archetype':
    case 'poster':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#080E1A]">
          <div className="grain-overlay" />
        </div>
      );

    default: {
      const _exhaustive: never = variant;
      return _exhaustive;
    }
  }
}
