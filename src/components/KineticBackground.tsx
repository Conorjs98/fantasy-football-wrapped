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
  | 'poster';

interface KineticBackgroundProps {
  variant: BgVariant;
  accent?: string;
}

// 100% Sleeper-native dark-navy, mint-teal, electric sky, and stadium editorial worlds
export function KineticBackground({
  variant,
  accent = '#00CEB8',
}: KineticBackgroundProps) {
  switch (variant) {
    case 'waves':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0E1628]">
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 86% 14%, ${accent}38 0%, rgba(14,22,40,0) 52%), radial-gradient(circle at 12% 88%, rgba(56,189,248,0.22) 0%, rgba(14,22,40,0) 54%)`,
            }}
          />
          <motion.svg
            viewBox="0 0 430 860"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <motion.circle
                key={i}
                cx="365"
                cy="135"
                r={82 + i * 56}
                fill="none"
                stroke={i % 2 === 0 ? accent : '#38BDF8'}
                strokeWidth={i % 2 === 0 ? 1.8 : 1}
                strokeOpacity={0.26 - i * 0.035}
                initial={{ scale: 0.88, opacity: 0 }}
                animate={{
                  scale: [0.97, 1.04, 0.97],
                  opacity: 1,
                }}
                transition={{
                  scale: { duration: 7.5 + i * 0.8, repeat: Infinity, ease: 'easeInOut' },
                  opacity: { duration: 0.7, delay: i * 0.05 },
                }}
              />
            ))}
            <motion.path
              d="M -60 725 Q 130 635 270 710 T 500 665 L 500 920 L -60 920 Z"
              fill={accent}
              fillOpacity="0.09"
              initial={{ y: 0 }}
              animate={{ y: [0, 18, 0] }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.svg>
          <div className="grain-overlay" />
        </div>
      );

    case 'cobalt':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0F1E46]">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 85% 14%, rgba(56,189,248,0.34) 0%, rgba(15,30,70,0) 52%), radial-gradient(circle at 12% 86%, rgba(0,206,184,0.22) 0%, rgba(15,30,70,0) 56%)',
            }}
          />
          <motion.svg
            viewBox="0 0 430 860"
            className="absolute inset-0 h-full w-full opacity-20"
            preserveAspectRatio="none"
          >
            {Array.from({ length: 9 }).map((_, i) => (
              <motion.line
                key={i}
                x1={-40}
                y1={i * 115 - 50}
                x2={490}
                y2={i * 115 + 135}
                stroke={i % 2 === 0 ? '#00CEB8' : '#38BDF8'}
                strokeWidth={i % 3 === 0 ? 2.4 : 1}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.0, delay: i * 0.04, ease: 'easeOut' }}
              />
            ))}
          </motion.svg>
          <div className="grain-overlay" />
        </div>
      );

    case 'verdict-cursed':
    case 'verdict-blessed':
    case 'verdict-even': {
      const topColor =
        variant === 'verdict-cursed'
          ? 'rgba(239, 71, 111, 0.36)'
          : variant === 'verdict-blessed'
            ? 'rgba(0, 206, 184, 0.34)'
            : 'rgba(245, 158, 11, 0.32)';
      const baseBg =
        variant === 'verdict-cursed'
          ? '#1E1022'
          : variant === 'verdict-blessed'
            ? '#0B232B'
            : '#1C1B29';
      const ring =
        variant === 'verdict-cursed'
          ? '#FF5A79'
          : variant === 'verdict-blessed'
            ? '#00CEB8'
            : '#FBBF24';
      return (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ backgroundColor: baseBg }}
        >
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 18%, ${topColor} 0%, transparent 62%), linear-gradient(180deg, rgba(16,24,41,0.12) 0%, rgba(11,17,32,0.88) 100%)`,
            }}
          />
          <motion.div
            className="absolute -left-24 top-8 h-[480px] w-[480px] rounded-full border-[32px]"
            style={{ borderColor: `${ring}14` }}
            animate={{ rotate: 360 }}
            transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
          />
          <motion.div
            className="absolute -bottom-32 -right-24 h-[390px] w-[390px] rounded-full border-[1.5px] border-dashed"
            style={{ borderColor: `${ring}40` }}
            animate={{ rotate: -360 }}
            transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
          />
          <div className="grain-overlay" />
        </div>
      );
    }

    case 'emerald':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0B1E28]">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 24%, rgba(0,206,184,0.34) 0%, rgba(11,30,40,0) 56%), radial-gradient(circle at 82% 84%, rgba(250,204,21,0.22) 0%, rgba(11,30,40,0) 52%)',
            }}
          />
          <motion.svg
            viewBox="0 0 430 860"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.rect
                key={i}
                x={215 - (82 + i * 48)}
                y={238 - (82 + i * 48)}
                width={(82 + i * 48) * 2}
                height={(82 + i * 48) * 2}
                rx={36 + i * 14}
                fill="none"
                stroke={i === 0 ? '#FACC15' : '#00CEB8'}
                strokeOpacity={0.22 - i * 0.034}
                strokeWidth="1.5"
                initial={{ rotate: 0 }}
                animate={{ rotate: i % 2 === 0 ? 10 : -10 }}
                transition={{
                  duration: 10 + i * 2,
                  repeat: Infinity,
                  repeatType: 'reverse',
                  ease: 'easeInOut',
                }}
                style={{ transformOrigin: '215px 238px' }}
              />
            ))}
          </motion.svg>
          <div className="grain-overlay" />
        </div>
      );

    case 'honors':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0B1222]">
          <motion.div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 85% 45% at 50% 10%, rgba(255,207,105,0.28) 0%, transparent 65%), radial-gradient(ellipse 85% 45% at 50% 92%, rgba(0,206,184,0.24) 0%, transparent 65%)',
            }}
            animate={{ opacity: [0.78, 1, 0.78] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.svg
            viewBox="0 0 430 860"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
          >
            {[0, 1, 2, 3].map((i) => {
              const w = 248 + i * 54;
              const h = 470 + i * 82;
              return (
                <motion.rect
                  key={i}
                  x={215 - w / 2}
                  y={430 - h / 2}
                  width={w}
                  height={h}
                  rx={w / 2}
                  fill="none"
                  stroke={i % 2 === 0 ? '#FFCF69' : '#00CEB8'}
                  strokeWidth={i === 0 ? 2 : 1.2}
                  strokeOpacity={0.34 - i * 0.065}
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{
                    scale: [0.97, 1.035, 0.97],
                    opacity: 1,
                  }}
                  transition={{
                    scale: { duration: 6.4 + i * 0.9, repeat: Infinity, ease: 'easeInOut' },
                    opacity: { duration: 0.85, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
                  }}
                  style={{ transformOrigin: '215px 430px' }}
                />
              );
            })}
          </motion.svg>
          <div className="grain-overlay" />
        </div>
      );

    case 'playbook':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#141C30]">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 82% 16%, rgba(245,158,11,0.26) 0%, transparent 52%), radial-gradient(circle at 12% 85%, rgba(0,206,184,0.16) 0%, transparent 54%)',
            }}
          />
          {/* Sleeper tactical field grid */}
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'linear-gradient(rgba(148,179,253,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(148,179,253,0.45) 1px, transparent 1px)',
              backgroundSize: '34px 34px',
            }}
          />
          <motion.svg
            viewBox="0 0 430 860"
            className="absolute inset-0 h-full w-full opacity-25"
          >
            <motion.path
              d="M 38 750 C 125 615, 255 655, 365 490"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="3.5"
              strokeDasharray="9 9"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.4, ease: 'easeOut' }}
            />
            <circle cx="38" cy="750" r="9" stroke="#00CEB8" strokeWidth="3" fill="none" />
          </motion.svg>
          <div className="grain-overlay" />
        </div>
      );

    case 'frontoffice':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#171636]">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 18% 16%, rgba(0,206,184,0.24) 0%, rgba(23,22,54,0) 52%), radial-gradient(circle at 86% 80%, rgba(129,140,248,0.24) 0%, rgba(23,22,54,0) 56%)',
            }}
          />
          <div className="absolute -left-10 top-14 -rotate-6 select-none overflow-hidden whitespace-nowrap opacity-[0.06]">
            <div className="animate-marquee-left font-display text-[72px] font-black tracking-tight text-[#00CEB8]">
              WAIVER CLAIM • FAAB BID • TRADE ACCEPTED • SLEEPER WIRE • WAIVER CLAIM • FAAB BID • TRADE ACCEPTED •
            </div>
          </div>
          <div className="absolute -left-10 bottom-20 rotate-3 select-none overflow-hidden whitespace-nowrap opacity-[0.05]">
            <div className="animate-marquee-right font-display text-[72px] font-black tracking-tight text-sky-300">
              3AM WAIVERS • CLAIM FAILED • ROSTER MOVE • BLOCKBUSTER • 3AM WAIVERS • CLAIM FAILED • ROSTER MOVE •
            </div>
          </div>
          <div className="grain-overlay" />
        </div>
      );

    case 'rivals':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#11182B]">
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(132deg, rgba(239,71,111,0.28) 0%, rgba(17,24,43,0) 48%, rgba(0,206,184,0.24) 100%)',
            }}
          />
          <svg
            viewBox="0 0 430 860"
            className="absolute inset-0 h-full w-full opacity-18"
            preserveAspectRatio="none"
          >
            <line
              x1="0"
              y1="520"
              x2="430"
              y2="340"
              stroke="#94B3FD"
              strokeWidth="1.5"
              strokeDasharray="6 8"
            />
          </svg>
          <div className="grain-overlay" />
        </div>
      );

    case 'cream':
      // Crisp Sleeper Cool Ice-Slate light contrast slide
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#EEF4FB]">
          <div
            className="absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-28 blur-xl"
            style={{ backgroundColor: '#00CEB8' }}
          />
          <div
            className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full opacity-22 blur-xl"
            style={{ backgroundColor: '#38BDF8' }}
          />
          <div className="grain-overlay" />
        </div>
      );

    case 'archetype':
    case 'poster':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0E1628]">
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 82% 14%, ${accent}36 0%, rgba(14,22,40,0) 52%), radial-gradient(circle at 18% 86%, rgba(56,189,248,0.2) 0%, rgba(14,22,40,0) 54%)`,
            }}
          />
          <motion.svg
            viewBox="0 0 430 860"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.circle
                key={i}
                cx="215"
                cy="335"
                r={105 + i * 62}
                fill="none"
                stroke={i % 2 === 0 ? accent : '#38BDF8'}
                strokeOpacity={0.2 - i * 0.032}
                strokeWidth={i === 0 ? 1.8 : 1}
                animate={{ scale: [1, 1.05, 1] }}
                transition={{
                  duration: 6 + i,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </motion.svg>
          <div className="grain-overlay" />
        </div>
      );

    default: {
      const _exhaustive: never = variant;
      return _exhaustive;
    }
  }
}
