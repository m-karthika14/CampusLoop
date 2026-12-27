import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { Pagination } from '../../../components/ui/Pagination.jsx';
import { useDebounce } from '../../../hooks/useDebounce.js';
import { useCurrentUser } from '../../auth/auth.hooks.js';
import { ItemCard } from '../components/ItemCard.jsx';
import { ITEM_CATEGORIES, ITEM_CONDITIONS } from '../item.constants.js';
import { listItems } from '../items.api.js';

export function ExploreItemsPage() {
  const { data: user } = useCurrentUser();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const params = { search: debouncedSearch, category, condition, sort, page };
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['items', 'explore', params],
    queryFn: () => listItems(params),
  });

  function resetToFirstPage(setter) {
    return (value) => {
      setter(value);
      setPage(1);
    };
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-forest">Explore items</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="search" className="sr-only">
            Search
          </label>
          <input
            id="search"
            type="search"
            placeholder="Search items…"
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
            className="w-full rounded border border-forest/40 bg-white px-3 py-2"
          />
        </div>
        <div>
          <label htmlFor="category" className="sr-only">
            Category
          </label>
          <select
            id="category"
            value={category}
            onChange={(event) => resetToFirstPage(setCategory)(event.target.value)}
            className="w-full rounded border border-forest/40 bg-white px-3 py-2"
          >
            <option value="">All categories</option>
            {ITEM_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="condition" className="sr-only">
            Condition
          </label>
          <select
            id="condition"
            value={condition}
            onChange={(event) => resetToFirstPage(setCondition)(event.target.value)}
            className="w-full rounded border border-forest/40 bg-white px-3 py-2"
          >
            <option value="">Any condition</option>
            {ITEM_CONDITIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-3">
        <label htmlFor="sort" className="mr-2">
          Sort by
        </label>
        <select
          id="sort"
          value={sort}
          onChange={(event) => resetToFirstPage(setSort)(event.target.value)}
          className="rounded border border-forest/40 bg-white px-3 py-2"
        >
          <option value="newest">Newest</option>
          <option value="title">Title</option>
        </select>
      </div>

      <div className="mt-6">
        {isPending && <p role="status">Loading items…</p>}
        {isError && <ErrorState message="We could not load items." onRetry={refetch} />}
        {data && data.items.length === 0 && <EmptyState>No items match your search.</EmptyState>}
        {data && data.items.length > 0 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((item) => (
                <ItemCard key={item.id} item={item} isOwn={item.owner.id === user?.id} />
              ))}
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </>
  );
}
