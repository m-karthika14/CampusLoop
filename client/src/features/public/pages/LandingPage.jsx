import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT, Reveal } from '../../../components/motion/primitives.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { LoopOrbit } from '../components/LoopOrbit.jsx';
import { ServiceStatus } from '../components/ServiceStatus.jsx';

const STEPS = [
  { number: '01', title: 'List what you are not using', text: 'A spare calculator, a camera, a lab coat. Add it in a minute and say when you are free to hand it over.' },
  { number: '02', title: 'Say what you need', text: 'Smart Match reads your request and your dates, checks every calendar, and ranks what is actually free, with reasons.' },
  { number: '03', title: 'Borrow, then loop it back', text: 'Lenders approve each request, so dates never clash. Use it, return it, and it is ready for the next person.' },
];

export function LandingPage() {
  return (
    <div className="space-y-24 sm:space-y-32">
      <section className="grid items-center gap-12 pt-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="text-sm font-bold uppercase tracking-[0.18em] text-clay"
          >
            Borrow and lend on campus
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.05, ease: EASE_OUT }}
            className="mt-4 text-5xl font-semibold leading-[1.02] text-forest sm:text-7xl"
          >
            Share resources. Build community. <em className="font-medium text-clay">Waste less.</em>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: EASE_OUT }}
            className="mt-6 max-w-xl text-xl text-ink-soft"
          >
            CampusLoop helps students lend and borrow calculators, books, cameras and more from each other.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.32, ease: EASE_OUT }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Link to="/register" className={btn('primary', 'lg')}>
              Join your campus loop
            </Link>
            <Link to="/login" className={btn('secondary', 'lg')}>
              I already have an account
            </Link>
          </motion.div>
        </div>
        <LoopOrbit />
      </section>

      <section aria-labelledby="how-heading">
        <Reveal>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-clay">How it works</p>
          <h2 id="how-heading" className="mt-3 max-w-2xl text-4xl font-semibold leading-tight text-forest sm:text-5xl">
            Three steps from <em className="font-medium text-clay">“does anyone have…”</em> to done.
          </h2>
        </Reveal>
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <Reveal as="li" key={step.number} delay={index * 0.1}>
              <div className="h-full rounded-3xl border border-forest/10 bg-white p-7 shadow-card">
                <p className="font-display text-6xl font-semibold leading-none text-amber-accent">{step.number}</p>
                <h3 className="mt-5 font-display text-2xl font-semibold leading-snug text-forest">{step.title}</h3>
                <p className="mt-3 text-ink-soft">{step.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      <Reveal>
        <section className="relative overflow-hidden rounded-[2rem] bg-forest px-8 py-14 text-center text-cream sm:px-16 sm:py-20">
          <svg aria-hidden="true" viewBox="0 0 400 400" className="pointer-events-none absolute -right-24 -top-24 h-[26rem] w-[26rem] animate-spin-slow text-cream" fill="none" stroke="currentColor">
            {[60, 100, 140, 180].map((radius) => (
              <circle key={radius} cx="200" cy="200" r={radius} strokeOpacity={0.14 - radius / 2200} strokeWidth="1.5" strokeDasharray={radius > 100 ? '2 9' : undefined} />
            ))}
          </svg>
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">Someone on your campus has what you need.</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-cream/80">It takes a minute to join, and it costs nothing to lend.</p>
            <Link to="/register" className={`${btn('amber', 'lg')} mt-8`}>
              Create your account
            </Link>
          </div>
        </section>
      </Reveal>

      <div className="flex justify-center pb-4">
        <ServiceStatus />
      </div>
    </div>
  );
}
