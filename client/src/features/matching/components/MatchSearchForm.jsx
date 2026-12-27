import { motion } from 'motion/react';
import { useId, useState } from 'react';

import { fieldClass, FieldError } from '../../../components/shared/FormField.jsx';
import { ITEM_CATEGORIES } from '../../items/item.constants.js';

const EXAMPLES = ['scientific calculator', 'DSLR camera', 'lab coat', 'badminton racket', 'projector'];
const LENGTHS = [
  { days: 1, label: '1 day' },
  { days: 3, label: '3 days' },
  { days: 7, label: '1 week' },
];

// The server judges "in the past" by UTC date, so the picker's minimum uses the same one.
const todayISO = () => new Date().toISOString().slice(0, 10);

function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function MatchSearchForm({ pending, errors = {}, onSearch }) {
  const queryId = useId();
  const categoryId = useId();
  const startId = useId();
  const endId = useId();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  function submit(event) {
    event.preventDefault();
    onSearch({ query, startDate, endDate, ...(category && { category }) });
  }

  return (
    <motion.form
      onSubmit={submit}
      noValidate
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-3xl border border-forest/10 bg-white p-5 shadow-card sm:p-7"
    >
      <label htmlFor={queryId} className="block text-sm font-semibold text-forest">
        What do you need?
      </label>
      <input
        id={queryId}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-invalid={Boolean(errors.query)}
        placeholder="e.g. a scientific calculator for my exam"
        autoComplete="off"
        className="mt-1.5 w-full rounded-2xl border border-forest/20 bg-cream px-4 py-3.5 text-lg text-ink transition placeholder:text-ink-soft/60 hover:border-forest/40 focus:border-forest focus:outline-none focus:ring-4 focus:ring-amber-accent/30 aria-[invalid=true]:border-clay"
      />
      <FieldError>{errors.query}</FieldError>
      <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Examples">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">Try</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setQuery(example)}
            className="rounded-full border border-forest/20 px-3 py-1 text-sm font-semibold text-forest transition hover:-translate-y-0.5 hover:border-forest hover:bg-forest hover:text-cream"
          >
            {example}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor={startId} className="block text-sm font-semibold text-forest">
            Start date
          </label>
          <input
            id={startId}
            type="date"
            value={startDate}
            min={todayISO()}
            onChange={(event) => setStartDate(event.target.value)}
            aria-invalid={Boolean(errors.startDate)}
            className={fieldClass}
          />
          <FieldError>{errors.startDate}</FieldError>
        </div>
        <div>
          <label htmlFor={endId} className="block text-sm font-semibold text-forest">
            End date
          </label>
          <input
            id={endId}
            type="date"
            value={endDate}
            min={startDate ? addDays(startDate, 1) : todayISO()}
            onChange={(event) => setEndDate(event.target.value)}
            aria-invalid={Boolean(errors.endDate)}
            className={fieldClass}
          />
          <FieldError>{errors.endDate}</FieldError>
        </div>
        <div>
          <label htmlFor={categoryId} className="block text-sm font-semibold text-forest">
            Category <span className="font-normal text-ink-soft">(optional)</span>
          </label>
          <select
            id={categoryId}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-invalid={Boolean(errors.category)}
            className={fieldClass}
          >
            <option value="">Any category</option>
            {ITEM_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <FieldError>{errors.category}</FieldError>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">Borrow for</span>
        {LENGTHS.map(({ days, label }) => (
          <button
            key={days}
            type="button"
            disabled={!startDate}
            onClick={() => setEndDate(addDays(startDate, days))}
            aria-label={`Borrow for ${label}`}
            className="rounded-full bg-cream px-3 py-1 text-sm font-semibold text-forest transition hover:bg-sage disabled:opacity-40"
          >
            {label}
          </button>
        ))}
        <span className="text-sm text-ink-soft">
          The end date is the day you give it back, so someone else can collect it that same day.
        </span>
      </div>

      <div className="mt-6 border-t border-forest/10 pt-5">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-forest px-7 py-3 font-bold text-cream transition hover:-translate-y-0.5 hover:bg-forest-deep disabled:translate-y-0 disabled:opacity-60"
        >
          {pending ? 'Searching…' : 'Find matches'}
        </button>
      </div>
    </motion.form>
  );
}
