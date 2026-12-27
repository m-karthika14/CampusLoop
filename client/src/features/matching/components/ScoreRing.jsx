import { motion } from 'motion/react';

import { CountUp, EASE_OUT } from '../../../components/motion/primitives.jsx';

const RADIUS = 27;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The match percentage as a ring that fills in, so strong matches are visible at a glance. */
export function ScoreRing({ score, delay = 0 }) {
  return (
    <div role="img" aria-label={`${score} percent match`} className="relative h-[72px] w-[72px] shrink-0">
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={RADIUS} fill="none" stroke="#e8f0e8" strokeWidth="5" />
        <motion.circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          stroke={score >= 75 ? '#163b32' : '#e99a55'}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={{ strokeDashoffset: CIRCUMFERENCE }}
          animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - score / 100) }}
          transition={{ duration: 1.1, delay, ease: EASE_OUT }}
        />
      </svg>
      <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-display text-lg font-semibold text-forest">
        <span>
          <CountUp value={score} duration={1} immediate />
          <span className="text-xs">%</span>
        </span>
      </span>
    </div>
  );
}
