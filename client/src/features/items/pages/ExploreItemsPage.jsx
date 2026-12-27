import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { fieldClass } from '../../../components/shared/FormField.jsx';
import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { Em, PageHeader } from '../../../components/ui/PageHeader.jsx';
import { Pagination } from '../../../components/ui/Pagination.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { useDebounce } from '../../../hooks/useDebounce.js';
import { useCurrentUser } from '../../auth/auth.hooks.js';
import { ItemCard } from '../components/ItemCard.jsx';
import { ITEM_CATEGORIES, ITEM_CONDITIONS } from '../item.constants.js';
import { listItems } from '../items.api.js';

const cardVariants = {
  hidden: { opacity: 0, y: 22, scale: 0.97 },
  show: (index) => ({ opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, delay: Math.min(index, 8) * 0.05, ease: EASE_OUT } }),
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.15 } },
};

// The server judges "in the past" by UTC date, so the pickers use the same one.
const todayISO = () => new Date().toISOString().slice(0, 10);

function Select({ id, label, value, onChange, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">
        {label}
      </label>
      <select id={id} value={value} onChange={onChange} className={fieldClass}>
        {children}
      </select>
    </div>
  );
}

export function ExploreItemsPage() {
  const { data: user } = useCurrentUser();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [sort, setSort] = useState('');
  const [freeFrom, setFreeFrom] = useState('');
  const [freeUntil, setFreeUntil] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  // The date filter needs both dates; with only one chosen it is simply not applied yet.
  const dates = freeFrom && freeUntil ? { startDate: freeFrom, endDate: freeUntil } : {};
  const params = { search: debouncedSearch, category, condition, sort, page, ...dates };
  const { data, isPending, isError, error, isFetching, refetch } = useQuery({
    queryKey: ['items', 'explore', params],
    queryFn: () => listItems(params),
    placeholderData: keepPreviousData,
  });

  function resetToFirstPage(setter) {
    return (value) => {
      setter(value);
      setPage(1);
    };
  }

  return (
    <>
      <PageHeader
        eyebrow="Explore"
        title={
          <>
            Everything on <Em>the shelf.</Em>
          </>
        }
        description="Browse what students are happy to lend. Know exactly what you need? Try Smart Match."
      />

      <section aria-label="Filters" className="mt-8 rounded-3xl border border-forest/10 bg-white/70 p-4 shadow-card backdrop-blur sm:p-5">
        <div className="relative">
          <label htmlFor="search" className="sr-only">
            Search
          </label>
          <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-forest/60" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="9" cy="9" r="6" />
            <path d="M14 14l4 4" />
          </svg>
          <input
            id="search"
            type="search"
            placeholder="Search items…"
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
            className="w-full rounded-2xl border border-forest/20 bg-cream py-3.5 pl-12 pr-4 text-lg text-ink transition placeholder:text-ink-soft/60 hover:border-forest/40 focus:border-forest focus:outline-none focus:ring-4 focus:ring-amber-accent/30"
          />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Select id="category" label="Category" value={category} onChange={(event) => resetToFirstPage(setCategory)(event.target.value)}>
            <option value="">All categories</option>
            {ITEM_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
          <Select id="condition" label="Condition" value={condition} onChange={(event) => resetToFirstPage(setCondition)(event.target.value)}>
            <option value="">Any condition</option>
            {ITEM_CONDITIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
          <Select id="sort" label="Sort by" value={sort} onChange={(event) => resetToFirstPage(setSort)(event.target.value)}>
            <option value="newest">Newest</option>
            <option value="title">Title</option>
          </Select>
        </div>
        <div className="mt-4 grid items-end gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="free-from" className="block text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">
              Free from
            </label>
            <input
              id="free-from"
              type="date"
              value={freeFrom}
              min={todayISO()}
              onChange={(event) => resetToFirstPage(setFreeFrom)(event.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="free-until" className="block text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">
              Free until
            </label>
            <input
              id="free-until"
              type="date"
              value={freeUntil}
              min={freeFrom || todayISO()}
              onChange={(event) => resetToFirstPage(setFreeUntil)(event.target.value)}
              className={fieldClass}
            />
          </div>
          <div className="pb-1 text-sm text-ink-soft">
            {freeFrom || freeUntil ? (
              <>
                {freeFrom && freeUntil ? 'Showing only items nobody has booked for these dates. ' : 'Choose both dates to filter. '}
                <button
                  type="button"
                  onClick={() => {
                    setFreeFrom('');
                    setFreeUntil('');
                    setPage(1);
                  }}
                  className="font-bold text-forest underline underline-offset-4"
                >
                  Clear dates
                </button>
              </>
            ) : (
              'Optional: only show items free for your dates.'
            )}
          </div>
        </div>
      </section>

      <section aria-label="Results" className={`mt-8 transition-opacity duration-300 ${isFetching && !isPending ? 'opacity-60' : 'opacity-100'}`}>
        {isPending && (
          <div role="status" aria-label="Loading items" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-72 rounded-3xl" />
            ))}
          </div>
        )}
        {isError && !data && error.status === 400 && error.errors?.length > 0 && (
          <p role="alert" className="rounded-2xl border border-clay/30 bg-clay/5 px-5 py-4 font-medium text-clay">
            {error.errors[0].message}
          </p>
        )}
        {isError && !data && !(error.status === 400 && error.errors?.length > 0) && (
          <ErrorState message="We could not load items." onRetry={refetch} />
        )}
        {data && data.items.length === 0 && <EmptyState>No items match your search.</EmptyState>}
        {data && data.items.length > 0 && (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {data.items.map((item, index) => (
                  <motion.li key={item.id} layout variants={cardVariants} custom={index} initial="hidden" animate="show" exit="exit">
                    <ItemCard item={item} isOwn={item.owner.id === user?.id} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
          </>
        )}
      </section>
    </>
  );
}
