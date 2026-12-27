import { motion } from 'motion/react';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { LoopMark } from '../../../components/ui/LoopMark.jsx';

const CHIPS = [
  { label: 'Calculator', angle: -60, bg: '#e99a55', fg: '#0e2822' },
  { label: 'DSLR camera', angle: 15, bg: '#163b32', fg: '#f5f3ed' },
  { label: 'Textbook', angle: 100, bg: '#d3e2d3', fg: '#163b32' },
  { label: 'Lab coat', angle: 190, bg: '#b5502f', fg: '#fbf3ea' },
  { label: 'Racket', angle: 255, bg: '#3c6075', fg: '#f5f3ed' },
];

/** Things circling the loop: a picture of what the product does. Decorative only. */
export function LoopOrbit() {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.9, delay: 0.2, ease: EASE_OUT }}
      className="relative mx-auto aspect-square w-full max-w-[28rem] overflow-hidden"
    >
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" fill="none">
        <circle cx="200" cy="200" r="150" stroke="#163b32" strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="3 9" />
        <circle cx="200" cy="200" r="106" stroke="#163b32" strokeOpacity="0.12" strokeWidth="1.5" />
        <circle cx="200" cy="200" r="70" fill="#e8f0e8" />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <LoopMark size={76} className="text-forest" />
      </div>
      <div className="absolute inset-0 animate-ring-spin">
        {CHIPS.map((chip) => (
          // Rotated to its angle round the ring, then turned back upright; the inner span
          // cancels the ring's own spin, so the label never tips over as it travels.
          <div key={chip.label} className="absolute inset-0" style={{ transform: `rotate(${chip.angle}deg)` }}>
            <div className="absolute left-1/2 top-[12.5%]" style={{ transform: `translate(-50%, -50%) rotate(${-chip.angle}deg)` }}>
              <span
                className="block animate-ring-counter whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold shadow-card sm:px-4 sm:py-2 sm:text-sm"
                style={{ backgroundColor: chip.bg, color: chip.fg }}
              >
                {chip.label}
              </span>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
