import { motion } from 'motion/react';

/** Two rings that hand off to each other: the lend-and-return loop. Draws itself on first paint. */
export function LoopMark({ size = 28, className = '', animated = true }) {
  const draw = (delay) => ({
    initial: animated ? { pathLength: 0, opacity: 0 } : false,
    animate: { pathLength: 1, opacity: 1 },
    transition: { duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] },
  });

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <motion.circle cx="12" cy="16" r="9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" {...draw(0)} />
      <motion.circle cx="20" cy="16" r="9" stroke="#e99a55" strokeWidth="2.6" strokeLinecap="round" {...draw(0.25)} />
    </svg>
  );
}
