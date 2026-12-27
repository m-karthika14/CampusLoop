import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import { LoopMark } from '../../../components/ui/LoopMark.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { fieldErrors } from '../../auth/components/AuthForm.jsx';
import { MatchResults } from '../components/MatchResults.jsx';
import { MatchSearchForm } from '../components/MatchSearchForm.jsx';
import { useMatchSearch } from '../matching.hooks.js';

const STEPS = ['Reading what you need…', 'Checking the shelves…', 'Checking the calendars…', 'Ranking what is free…'];

function Searching() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setStep((current) => Math.min(current + 1, STEPS.length - 1)), 700);
    return () => clearInterval(timer);
  }, []);

  return (
    <div role="status" aria-label="Searching" className="mt-12">
      <div className="flex items-center gap-3 text-forest">
        <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 3, ease: 'linear' }} className="inline-flex">
          <LoopMark size={30} animated={false} className="text-forest" />
        </motion.span>
        <AnimatePresence mode="wait">
          <motion.p
            key={step}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="font-display text-xl font-semibold"
          >
            {STEPS[step]}
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="mt-6 space-y-4">
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className="h-44 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

export function SmartMatchPage() {
  const search = useMatchSearch();
  const errors = fieldErrors(search.error);
  const generalError = search.isError && !search.error.errors?.length;

  return (
    <>
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-clay">Smart Match</p>
      <h1 className="mt-3 max-w-3xl text-5xl font-semibold leading-[1.02] text-forest sm:text-6xl">
        Say what you need. <em className="font-medium text-clay">We find who has it free.</em>
      </h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-soft">
        Describe the item and your dates. Smart Match checks every listing and calendar, then ranks what is actually available and tells you why.
      </p>

      <div className="mt-10">
        <MatchSearchForm pending={search.isPending} errors={errors} onSearch={(body) => search.mutate(body)} />
      </div>

      {generalError && (
        <p role="alert" className="mt-6 rounded-2xl border border-clay/30 bg-clay/5 px-5 py-4 font-medium text-clay">
          {search.error.message}
        </p>
      )}

      {search.isPending && <Searching />}
      {search.isSuccess && !search.isPending && <MatchResults key={search.submittedAt} result={search.data} />}
    </>
  );
}
