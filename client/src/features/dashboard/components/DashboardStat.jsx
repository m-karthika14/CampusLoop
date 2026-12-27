import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { CountUp, EASE_OUT, trackPointer } from '../../../components/motion/primitives.jsx';
import { ArrowRightIcon } from '../../../components/ui/icons.jsx';
import { TONES } from '../../notifications/notification.presentation.js';

/** One real number from the API. A link when there is a page that acts on it. */
export function DashboardStat({ label, value, icon: Icon, tone = 'forest', to, hint, delay = 0, children }) {
  const body = (
    <>
      <div className="flex items-start justify-between">
        <span className={`grid h-11 w-11 place-items-center rounded-2xl ${TONES[tone]}`}>
          <Icon size={22} />
        </span>
        {to && (
          <span aria-hidden="true" className="text-forest/40 transition duration-300 group-hover:translate-x-1 group-hover:text-forest">
            <ArrowRightIcon size={20} />
          </span>
        )}
      </div>
      <p className="mt-4 font-display text-4xl font-semibold leading-none text-forest sm:mt-5 sm:text-5xl">
        <CountUp value={value} immediate />
      </p>
      <p className="mt-2 text-sm font-bold text-ink">{label}</p>
      {hint && <p className="mt-0.5 text-sm text-ink-soft">{hint}</p>}
      {children}
    </>
  );

  const className =
    'group spotlight block h-full rounded-3xl border border-forest/10 bg-white p-4 shadow-card transition duration-300 sm:p-5';

  return (
    <motion.li
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT }}
    >
      {to ? (
        <Link to={to} onPointerMove={trackPointer} className={`${className} hover:-translate-y-1 hover:shadow-lift`}>
          {body}
        </Link>
      ) : (
        <div className={className}>{body}</div>
      )}
    </motion.li>
  );
}

/** Active vs inactive listings as one bar: a real ratio, drawn in. */
export function ListingSplit({ active, inactive }) {
  const total = active + inactive;
  if (total === 0) return null;

  return (
    <div className="mt-4" aria-hidden="true">
      <div className="flex h-2 overflow-hidden rounded-full bg-sage">
        <motion.div
          className="h-full bg-forest"
          initial={{ width: 0 }}
          animate={{ width: `${(active / total) * 100}%` }}
          transition={{ duration: 0.9, delay: 0.4, ease: EASE_OUT }}
        />
      </div>
    </div>
  );
}
