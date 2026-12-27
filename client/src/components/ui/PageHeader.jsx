import { motion } from 'motion/react';

import { EASE_OUT } from '../motion/primitives.jsx';

/** The opening of every page: small eyebrow, big display title, a line of context, optional actions. */
export function PageHeader({ eyebrow, title, description, actions, size = 'lg' }) {
  const titleSize = size === 'lg' ? 'text-5xl sm:text-6xl' : 'text-4xl sm:text-5xl';

  return (
    <motion.header
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE_OUT }}
      className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5"
    >
      <div className="min-w-0 max-w-3xl">
        {eyebrow && <p className="text-sm font-bold uppercase tracking-[0.18em] text-clay">{eyebrow}</p>}
        <h1 className={`mt-3 font-semibold leading-[1.04] text-forest ${titleSize}`}>{title}</h1>
        {description && <p className="mt-4 max-w-2xl text-lg text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </motion.header>
  );
}

/** The italic clay emphasis used in page titles. */
export function Em({ children }) {
  return <em className="font-medium text-clay">{children}</em>;
}
