import { motion } from 'motion/react';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { CheckIcon } from '../../../components/ui/icons.jsx';
import { LoopMark } from '../../../components/ui/LoopMark.jsx';

/** Sign-in and sign-up share one frame: a brand panel on the left, the form on the right. */
export function AuthShell({ heading, text, points, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE_OUT }}
      className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-forest/10 bg-white shadow-lift md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
    >
      <aside className="relative hidden overflow-hidden bg-forest p-10 text-cream md:block">
        <svg aria-hidden="true" viewBox="0 0 400 400" className="pointer-events-none absolute -bottom-32 -right-32 h-[26rem] w-[26rem] animate-spin-slow text-cream" fill="none" stroke="currentColor">
          {[60, 100, 140, 180].map((radius) => (
            <circle key={radius} cx="200" cy="200" r={radius} strokeOpacity={0.16 - radius / 2200} strokeWidth="1.5" strokeDasharray={radius > 100 ? '2 9' : undefined} />
          ))}
        </svg>
        <div className="pointer-events-none absolute -left-16 top-1/3 h-64 w-64 animate-drift rounded-full bg-moss/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex h-full flex-col">
          <LoopMark size={44} className="text-cream" />
          <h2 className="mt-8 font-display text-4xl font-semibold leading-[1.1]">{heading}</h2>
          <p className="mt-4 text-cream/80">{text}</p>
          <ul className="mt-auto space-y-3 pt-10">
            {points.map((point, index) => (
              <motion.li
                key={point}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + index * 0.1, duration: 0.5, ease: EASE_OUT }}
                className="flex items-center gap-3 font-semibold"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-accent text-forest-deep">
                  <CheckIcon size={14} />
                </span>
                {point}
              </motion.li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="p-6 sm:p-10">{children}</div>
    </motion.div>
  );
}
