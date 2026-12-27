import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { ConfirmDialog } from '../../../components/shared/ConfirmDialog.jsx';
import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { listMyItems } from '../items.api.js';
import { useDeleteItem, useSetItemStatus } from '../items.hooks.js';

function MyItemRow({ item }) {
  const setStatus = useSetItemStatus(item.id);
  const deleteItem = useDeleteItem(item.id);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded border border-forest/20 bg-white p-4">
      <div>
        <Link to={`/items/${item.id}`} className="font-semibold text-forest">
          {item.title}
        </Link>
        <p className="text-sm">
          {item.status === 'active' ? 'Active' : 'Inactive'} · {item.category}
        </p>
      </div>
      <div className="flex gap-2">
        <Link to={`/items/${item.id}/edit`} className="rounded border border-forest px-3 py-1 text-sm">
          Edit
        </Link>
        <button
          type="button"
          onClick={() => setStatus.mutate(item.status === 'active' ? 'inactive' : 'active')}
          disabled={setStatus.isPending}
          className="rounded border border-forest px-3 py-1 text-sm disabled:opacity-60"
        >
          {item.status === 'active' ? 'Deactivate' : 'Activate'}
        </button>
        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          className="rounded border border-red-700 px-3 py-1 text-sm text-red-700"
        >
          Delete
        </button>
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
    </li>
  );
}

export function MyItemsPage() {
  const { data: items, isPending, isError, refetch } = useQuery({ queryKey: ['items', 'mine'], queryFn: listMyItems });

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-forest">My items</h1>
        <Link to="/items/new" className="rounded bg-forest px-3 py-2 text-sm text-cream">
          Add an item
        </Link>
      </div>
      <div className="mt-4">
        {isPending && <p role="status">Loading your items…</p>}
        {isError && <ErrorState message="We could not load your items." onRetry={refetch} />}
        {items && items.length === 0 && <EmptyState>You have not listed any items yet.</EmptyState>}
        {items && items.length > 0 && (
          <ul className="space-y-3">
            {items.map((item) => (
              <MyItemRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
