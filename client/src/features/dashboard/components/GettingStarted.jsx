import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { ArrowRightIcon, CheckIcon } from '../../../components/ui/icons.jsx';

const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** A short checklist for a new student, worked out from what they have really done. */
export function GettingStarted({ steps }) {
  const done = steps.filter((step) => step.done).length;
  if (done === steps.length) return null;

  return (
    <section aria-labelledby="getting-started" className="rounded-3xl border border-forest/10 bg-white p-6 shadow-card sm:p-7">
      <div className="flex items-center gap-4">
        <div className="relative h-14 w-14 shrink-0" role="img" aria-label={`${done} of ${steps.length} steps done`}>
          <svg viewBox="0 0 56 56" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="28" cy="28" r={RADIUS} fill="none" stroke="#e8f0e8" strokeWidth="5" />
            <motion.circle
              cx="28"
              cy="28"
              r={RADIUS}
              fill="none"
              stroke="#e99a55"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              initial={{ strokeDashoffset: CIRCUMFERENCE }}
              animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - done / steps.length) }}
              transition={{ duration: 1, delay: 0.3, ease: EASE_OUT }}
            />
          </svg>
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-display text-sm font-semibold text-forest">
            {done}/{steps.length}
          </span>
        </div>
        <div>
          <h2 id="getting-started" className="font-display text-2xl font-semibold text-forest">
            Get set up
          </h2>
          <p className="text-ink-soft">A few steps to make the most of CampusLoop.</p>
        </div>
      </div>

      <ul className="mt-5 space-y-2">
        {steps.map((step) => (
          <li key={step.label}>
            <Link
              to={step.to}
              className={`group flex items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-cream ${step.done ? 'text-ink-soft' : 'text-forest'}`}
            >
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${
                  step.done ? 'border-moss bg-moss text-white' : 'border-forest/30'
                }`}
              >
                {step.done && <CheckIcon size={15} />}
              </span>
              <span className={`flex-1 font-semibold ${step.done ? 'line-through decoration-forest/30' : ''}`}>{step.label}</span>
              {!step.done && (
                <span aria-hidden="true" className="text-forest/40 transition group-hover:translate-x-1 group-hover:text-forest">
                  <ArrowRightIcon size={18} />
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
