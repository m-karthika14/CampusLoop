import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { ConfirmDialog } from '../../../components/shared/ConfirmDialog.jsx';
import { toneFor } from '../../../components/ui/Avatar.jsx';
import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { Em, PageHeader } from '../../../components/ui/PageHeader.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { listMyItems } from '../items.api.js';
import { useDeleteItem, useSetItemStatus } from '../items.hooks.js';

function MyItemCard({ item, index }) {
  const setStatus = useSetItemStatus(item.id);
  const deleteItem = useDeleteItem(item.id);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const tone = toneFor(item.category);
  const active = item.status === 'active';

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index, 8) * 0.05, ease: EASE_OUT }}
      className="flex flex-col overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-card"
    >
      <div className="relative h-32">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center font-display text-4xl font-semibold" style={{ backgroundColor: tone.bg, color: tone.fg }} aria-hidden="true">
            {item.category.charAt(0)}
          </div>
        )}
        <span
          className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
            active ? 'bg-white text-forest' : 'bg-forest-deep/85 text-cream'
          }`}
        >
          {active ? 'Active' : 'Inactive'}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h2 className="font-display text-xl font-semibold leading-snug text-forest">
          <Link to={`/items/${item.id}`} className="underline-offset-4 hover:underline">
            {item.title}
          </Link>
        </h2>
        <p className="mt-0.5 text-sm text-ink-soft">
          {item.category} · {item.condition}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Link to={`/items/${item.id}/edit`} className={btn('secondary', 'sm')}>
            Edit
          </Link>
          <button
            type="button"
            onClick={() => setStatus.mutate(active ? 'inactive' : 'active')}
            disabled={setStatus.isPending}
            className={btn('secondary', 'sm')}
          >
            {active ? 'Deactivate' : 'Activate'}
          </button>
          <button type="button" onClick={() => setConfirmingDelete(true)} className={btn('danger', 'sm')}>
            Delete
          </button>
        </div>
        {setStatus.isError && (
          <p role="alert" className="mt-3 text-sm font-medium text-clay">
            {setStatus.error.message}
          </p>
        )}
      </div>
      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this listing?"
        description="This cannot be undone. The listing will no longer be visible to anyone."
        confirmLabel="Delete listing"
        pending={deleteItem.isPending}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => deleteItem.mutate(undefined, { onSuccess: () => setConfirmingDelete(false) })}
      />
    </motion.li>
  );
}

export function MyItemsPage() {
  const { data: items, isPending, isError, refetch } = useQuery({ queryKey: ['items', 'mine'], queryFn: listMyItems });

  return (
    <>
      <PageHeader
        eyebrow="Your shelf"
        title={
          <>
            My <Em>items.</Em>
          </>
        }
        description="Everything you have listed. Pause a listing any time without losing it."
        size="md"
        actions={
          <Link to="/items/new" className={btn('amber', 'lg')}>
            Add an item
          </Link>
        }
      />
      <div className="mt-10">
        {isPending && (
          <div role="status" aria-label="Loading your items" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((card) => (
              <Skeleton key={card} className="h-64 rounded-3xl" />
            ))}
          </div>
        )}
        {isError && <ErrorState message="We could not load your items." onRetry={refetch} />}
        {items && items.length === 0 && (
          <EmptyState
            action={
              <Link to="/items/new" className={btn('primary')}>
                List your first item
              </Link>
            }
          >
            You have not listed any items yet.
          </EmptyState>
        )}
        {items && items.length > 0 && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, index) => (
              <MyItemCard key={item.id} item={item} index={index} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
