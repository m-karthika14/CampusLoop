import { motion } from 'motion/react';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { CheckIcon } from '../../../components/ui/icons.jsx';

const STEPS = ['Requested', 'Approved', 'Handed over', 'Returned', 'Complete'];

/**
 * How far along the loan is. `done` steps are finished; `active` is the one in progress
 * (and `half` when one of the two people has already confirmed it).
 */
function progressOf(status) {
  switch (status) {
    case 'pending':
      return { done: 1, active: 1 };
    case 'approved':
      return { done: 2, active: 2 };
    case 'handover_pending':
      return { done: 2, active: 2, half: true };
    case 'borrowed':
      return { done: 3, active: 3 };
    case 'return_pending':
      return { done: 3, active: 3, half: true };
    case 'completed':
      return { done: 5, active: null };
    default:
      return { done: 0, active: null };
  }
}

export function RequestStepper({ status }) {
  const { done, active, half } = progressOf(status);
  const fill = Math.max(0, done - 1 + (half ? 0.5 : 0)) / (STEPS.length - 1);

  return (
    <ol aria-label="Progress" className="relative grid grid-cols-5">
      <span aria-hidden="true" className="absolute left-[10%] right-[10%] top-5 h-1 rounded-full bg-sage" />
      <motion.span
        aria-hidden="true"
        className="absolute left-[10%] top-5 h-1 origin-left rounded-full bg-forest"
        style={{ width: '80%' }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: fill }}
        transition={{ duration: 0.9, delay: 0.2, ease: EASE_OUT }}
      />
      {STEPS.map((label, index) => {
        const finished = index < done;
        const current = index === active;

        return (
          <li key={label} className="relative flex flex-col items-center gap-2 text-center" aria-current={current ? 'step' : undefined}>
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 + index * 0.08, type: 'spring', stiffness: 320, damping: 18 }}
              className={`relative grid h-10 w-10 place-items-center rounded-full border-4 border-cream text-sm font-bold ${
                finished ? 'bg-forest text-cream' : current ? 'bg-amber-accent text-forest-deep' : 'bg-sage text-forest/50'
              }`}
            >
              {finished ? <CheckIcon size={18} /> : index + 1}
              {current && <span aria-hidden="true" className="absolute inset-0 animate-pulse-soft rounded-full ring-4 ring-amber-accent/40" />}
            </motion.span>
            <span className={`text-xs font-bold sm:text-sm ${finished || current ? 'text-forest' : 'text-ink-soft/70'}`}>{label}</span>
            <span className="sr-only">{finished ? 'done' : current ? 'in progress' : 'not yet'}</span>
          </li>
        );
      })}
    </ol>
  );
}
