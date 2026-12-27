import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { EASE_OUT, trackPointer } from '../../../components/motion/primitives.jsx';
import { Avatar, toneFor } from '../../../components/ui/Avatar.jsx';
import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { MatchReasonList } from './MatchReasonList.jsx';
import { ScoreRing } from './ScoreRing.jsx';

const cardVariants = {
  hidden: { opacity: 0, y: 26 },
  show: (index) => ({ opacity: 1, y: 0, transition: { duration: 0.55, delay: index * 0.09, ease: EASE_OUT } }),
};

function Thumbnail({ item }) {
  const tone = toneFor(item.category);
  return item.imageUrl ? (
    <img src={item.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
  ) : (
    <div
      className="grid h-full w-full place-items-center font-display text-5xl font-semibold"
      style={{ backgroundColor: tone.bg, color: tone.fg }}
      aria-hidden="true"
    >
      {item.category.charAt(0)}
    </div>
  );
}

function MatchCard({ match, index, query }) {
  const { item } = match;
  const alternative = match.matchType === 'alternative';
  const requestLink = `/items/${item.id}?start=${query.startDate}&end=${query.endDate}`;

  return (
    <motion.li variants={cardVariants} custom={index} initial="hidden" animate="show">
      <article
        onPointerMove={trackPointer}
        className={`spotlight grid overflow-hidden rounded-3xl border bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:grid-cols-[11rem_minmax(0,1fr)] ${
          alternative ? 'border-dashed border-amber-accent/60' : 'border-forest/10'
        }`}
      >
        <div className="h-36 sm:h-auto">
          <Thumbnail item={item} />
        </div>
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {alternative ? (
                <span className="rounded-full bg-amber-accent/25 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-forest-deep">
                  Alternative
                </span>
              ) : (
                <span className="rounded-full bg-sage px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-forest">
                  Exact match
                </span>
              )}
              {!alternative && <span className="font-display text-sm font-semibold text-ink-soft">#{index + 1}</span>}
            </div>
            <h3 className="mt-2 font-display text-2xl font-semibold leading-snug text-forest">
              <Link to={`/items/${item.id}`} className="underline-offset-4 hover:underline">
                {item.title}
              </Link>
            </h3>
            <p className="mt-0.5 text-sm text-ink-soft">
              {item.category} · {item.condition}
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm text-ink-soft">
              <Avatar name={item.owner.name} seed={item.owner.id} size={22} />
              Lent by{' '}
              <Link to={`/students/${item.owner.id}`} className="font-semibold text-forest underline-offset-4 hover:underline">
                {item.owner.name}
              </Link>
            </p>
            <MatchReasonList reasons={match.matchReasons} alternative={alternative} />
          </div>
          <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end">
            {!alternative && <ScoreRing score={match.score} delay={0.2 + index * 0.09} />}
            <Link
              to={requestLink}
              className="rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-cream transition hover:-translate-y-0.5 hover:bg-forest-deep"
            >
              {alternative ? 'View item' : 'Request these dates'}
            </Link>
          </div>
        </div>
      </article>
    </motion.li>
  );
}

function Understood({ query }) {
  const { keywords, category } = query.understood;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-bold uppercase tracking-[0.14em] text-ink-soft">We looked for</span>
      {keywords.map((word) => (
        <span key={word} className="rounded-full bg-forest px-3 py-1 font-semibold text-cream">
          {word}
        </span>
      ))}
      {category && (
        <span className="rounded-full border border-forest/25 px-3 py-1 font-semibold text-forest">in {category}</span>
      )}
    </div>
  );
}

export function MatchResults({ result }) {
  const { matches, alternatives, message, query } = result;
  const none = matches.length === 0 && alternatives.length === 0;
  const sectionRef = useRef(null);

  // Results land below the form: bring them into view, and let keyboard and screen-reader
  // users start from them instead of from the search button.
  useEffect(() => {
    const section = sectionRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, []);

  return (
    <section ref={sectionRef} tabIndex={-1} aria-label="Results" className="mt-12 scroll-mt-24 space-y-8 outline-none">
      <Understood query={query} />

      {message && (
        <p role="status" className="rounded-2xl border border-forest/15 bg-sage px-5 py-4 font-medium text-forest">
          {message}
        </p>
      )}

      {none && (
        <EmptyState>
          Try the same words with a wider date range, remove the category, or describe it a different way.
        </EmptyState>
      )}

      {matches.length > 0 && (
        <div>
          <h2 className="font-display text-3xl font-semibold text-forest">Best matches</h2>
          <p className="mt-1 text-ink-soft">
            Free for your dates, ranked by how closely they fit.
          </p>
          <ol className="mt-5 space-y-4">
            {matches.map((match, index) => (
              <MatchCard key={match.itemId} match={match} index={index} query={query} />
            ))}
          </ol>
        </div>
      )}

      {alternatives.length > 0 && (
        <div>
          <h2 className="font-display text-3xl font-semibold text-forest">Alternatives</h2>
          <p className="mt-1 text-ink-soft">Not an exact match, but related to what you asked for and free for your dates.</p>
          <ol className="mt-5 space-y-4">
            {alternatives.map((match, index) => (
              <MatchCard key={match.itemId} match={match} index={index} query={query} />
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
