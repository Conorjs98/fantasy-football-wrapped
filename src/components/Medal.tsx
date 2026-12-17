import { motion, useReducedMotion } from 'framer-motion';
import { Trophy } from 'lucide-react';
import { Avatar } from './Avatar';

function Laurel() {
  return (
    <g fill="currentColor">
      <path d="M94 123Q12 116 18 35Q20 110 94 123" />
      {Array.from({ length: 8 }, (_, i) => {
        const angle = 12 + i * 10;
        return (
          <g key={i} transform={`rotate(${angle} 95 46) translate(94 122)`}>
            <path d="M0 0 Q-3 -11 -18 -14 Q-14 -1 0 0" />
            <path d="M-5 1 Q-9 11 -25 6 Q-13 -1 -5 1" />
          </g>
        );
      })}
    </g>
  );
}

export function Medal({ photo, name }: { photo: string | null; name: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="award-medal"
      initial={reduced ? false : { opacity: 0, scale: 0.5, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 230, damping: 17, delay: 0.1 }}
    >
      <svg aria-hidden="true" viewBox="0 0 190 142" className="absolute inset-0 h-full w-full overflow-visible">
        <Laurel />
        <g transform="translate(190,0) scale(-1,1)">
          <Laurel />
        </g>
        {[-1, 0, 1].map((i) => (
          <path
            key={i}
            fill="#ffdb80"
            transform={`translate(${95 + i * 21} ${i === 0 ? 7 : 12}) scale(${i === 0 ? 0.8 : 0.55})`}
            d="M0-11 3-3 11-3 5 2 7 10 0 6-7 10-5 2-11-3-3-3Z"
          />
        ))}
      </svg>
      <div className="award-portrait">
        <Avatar src={photo} alt={name} size="lg" className="!size-full ring-[3px] ring-[#1b2031]" />
      </div>
      <span className="award-seal">
        <Trophy size="60%" strokeWidth={2.5} />
      </span>
    </motion.div>
  );
}

export function AwardHeader({ category, period }: { category: string; period: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="relative text-center"
    >
      <div className="story-kicker flex items-center justify-center gap-2 text-[#ffdd91]">
        <span className="h-px w-6 bg-current opacity-50" />
        League Honors • {period}
        <span className="h-px w-6 bg-current opacity-50" />
      </div>
      <h2
        aria-label={category}
        className="mt-2 text-balance font-display text-[clamp(26px,8.4cqw,39px)] font-black leading-[1.04] tracking-tight"
      >
        {category === 'Worst regular-season team'
          ? 'Fantasy football loser'
          : category === 'Best regular-season team'
            ? "Regular season's best"
            : category}
      </h2>
    </motion.div>
  );
}
