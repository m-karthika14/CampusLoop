import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { CountUp } from '../../../components/motion/primitives.jsx';
import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { Pagination } from '../../../components/ui/Pagination.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { useDebounce } from '../../../hooks/useDebounce.js';
import { useCurrentUser } from '../../auth/auth.hooks.js';
import { StudentCard } from '../components/StudentCard.jsx';
import { listStudents } from '../students.api.js';

const YEARS = [1, 2, 3, 4, 5, 6];

function Chip({ active, onClick, children, group, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={`relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
        active ? 'text-cream' : 'text-forest hover:bg-forest/5'
      }`}
    >
      {active && (
        <motion.span
          layoutId={`chip-${group}`}
          className="absolute inset-0 rounded-full bg-forest"
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        />
      )}
      <span className="relative">{children}</span>
    </button>
  );
}

function FloatingRings() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 hidden h-72 w-72 lg:block">
      <svg viewBox="0 0 300 300" className="h-full w-full animate-drift text-forest" fill="none" strokeWidth="1.5">
        <circle cx="120" cy="150" r="96" stroke="currentColor" strokeOpacity="0.2" />
        <circle cx="190" cy="150" r="96" stroke="#e99a55" strokeOpacity="0.7" strokeWidth="2.5" />
      </svg>
      <svg viewBox="0 0 120 120" className="absolute -bottom-6 left-2 h-24 w-24 animate-drift-slow" fill="none">
        <circle cx="60" cy="60" r="44" stroke="#6f8f55" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="3 7" />
      </svg>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div role="status" aria-label="Loading students" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-72 rounded-3xl" />
      ))}
    </div>
  );
}

export function StudentsPage() {
  const { data: user } = useCurrentUser();
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [studyYear, setStudyYear] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const params = { search: debouncedSearch, department, studyYear, page };
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ['students', 'list', params],
    queryFn: () => listStudents(params),
    placeholderData: keepPreviousData,
  });

  const hasFilters = Boolean(search || department || studyYear);
  const refreshing = isFetching && !isPending;

  function change(setter) {
    return (value) => {
      setter(value);
      setPage(1);
    };
  }

  function clearAll() {
    setSearch('');
    setDepartment('');
    setStudyYear('');
    setPage(1);
  }

  return (
    <>
      <section className="relative pb-2 pt-2">
        <FloatingRings />
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-clay">Students</p>
        <h1 className="mt-3 max-w-2xl text-5xl font-semibold leading-[1.02] text-forest sm:text-6xl">
          Everyone in <em className="font-medium text-clay">the loop.</em>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-ink-soft">
          Find the person with the lab coat, the DSLR or the spare textbook. Browse by name, department or year.
        </p>
        <p className="mt-5 text-sm font-semibold text-forest" aria-live="polite">
          {data ? (
            <>
              <CountUp value={data.total} className="font-display text-2xl" />{' '}
              {hasFilters ? (data.total === 1 ? 'student found' : 'students found') : data.total === 1 ? 'student on campus' : 'students on campus'}
            </>
          ) : (
            <span className="text-ink-soft">Counting heads…</span>
          )}
        </p>
      </section>

      <section aria-label="Filters" className="mt-8 space-y-4 rounded-3xl border border-forest/10 bg-white/70 p-4 shadow-card backdrop-blur sm:p-5">
        <div className="relative">
          <label htmlFor="student-search" className="sr-only">
            Search students
          </label>
          <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-forest/60" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="9" cy="9" r="6" />
            <path d="M14 14l4 4" />
          </svg>
          <input
            id="student-search"
            type="search"
            value={search}
            onChange={(event) => change(setSearch)(event.target.value)}
            placeholder="Search by name, college or department…"
            className="w-full rounded-2xl border border-forest/20 bg-cream py-3.5 pl-12 pr-4 text-lg text-ink transition placeholder:text-ink-soft/60 hover:border-forest/40 focus:border-forest focus:outline-none focus:ring-4 focus:ring-amber-accent/30"
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2" role="group" aria-label="Study year">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">Year</span>
          <div className="flex flex-wrap gap-1 rounded-full bg-cream p-1">
            <Chip group="year" active={studyYear === ''} onClick={() => change(setStudyYear)('')}>
              All
            </Chip>
            {YEARS.map((year) => (
              <Chip
                key={year}
                group="year"
                label={`Year ${year}`}
                active={studyYear === year}
                onClick={() => change(setStudyYear)(year)}
              >
                {year}
              </Chip>
            ))}
          </div>
        </div>

        {data?.departments.length > 0 && (
          <div className="flex items-center gap-3" role="group" aria-label="Department">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">Dept</span>
            <div className="scrollbar-none flex gap-1 overflow-x-auto rounded-full bg-cream p-1">
              <Chip group="department" active={department === ''} onClick={() => change(setDepartment)('')}>
                All departments
              </Chip>
              {data.departments.map((name) => (
                <Chip key={name} group="department" active={department === name} onClick={() => change(setDepartment)(name)}>
                  {name}
                </Chip>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {hasFilters && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <button type="button" onClick={clearAll} className="text-sm font-bold text-clay underline underline-offset-4">
                Clear all filters
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <section aria-label="Results" className={`mt-8 transition-opacity duration-300 ${refreshing ? 'opacity-60' : 'opacity-100'}`}>
        {isPending && <ResultsSkeleton />}
        {isError && !data && <ErrorState message="We could not load students." onRetry={refetch} />}
        {data && data.students.length === 0 && (
          <EmptyState
            action={
              hasFilters && (
                <button type="button" onClick={clearAll} className="rounded-full bg-forest px-5 py-2 font-bold text-cream">
                  Clear filters
                </button>
              )
            }
          >
            No students match that search. Try a different name or fewer filters.
          </EmptyState>
        )}
        {data && data.students.length > 0 && (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {data.students.map((student, index) => (
                  <StudentCard key={student.id} student={student} index={index} isYou={student.id === user?.id} />
                ))}
              </AnimatePresence>
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
          </>
        )}
      </section>

      <p className="mt-12 text-center text-sm text-ink-soft">
        Want to be easier to find?{' '}
        <Link to="/profile" className="font-bold text-forest underline underline-offset-4">
          Polish your profile
        </Link>
      </p>
    </>
  );
}
