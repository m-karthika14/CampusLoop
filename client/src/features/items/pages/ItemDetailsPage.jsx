import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { ConfirmDialog } from '../../../components/shared/ConfirmDialog.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { useCurrentUser } from '../../auth/auth.hooks.js';
import { RequestForm } from '../../requests/components/RequestForm.jsx';
import { useDeleteItem, useSetItemStatus } from '../items.hooks.js';
import { getItem } from '../items.api.js';

// Smart Match links here with the dates already searched; anything that is not a plain date is ignored.
const dateParam = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value ?? '') ? value : undefined);

export function ItemDetailsPage() {
  const { itemId } = useParams();
  const { data: user } = useCurrentUser();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  const { data: item, isPending, isError, refetch } = useQuery({
    queryKey: ['items', 'detail', itemId],
    queryFn: () => getItem(itemId),
  });
  const setStatus = useSetItemStatus(itemId);
  const deleteItem = useDeleteItem(itemId);
  const isOwner = item && user && item.owner.id === user.id;

  function afterDelete() {
    queryClient.removeQueries({ queryKey: ['items', 'detail', itemId] });
    navigate('/my-items', { replace: true });
  }

  if (isPending) return <p role="status">Loading item…</p>;
  if (isError) return <ErrorState message="We could not load this item." onRetry={refetch} />;

  return (
    <>
      <h1 className="text-2xl font-bold text-forest">{item.title}</h1>
      <p className="mt-1">
        {item.category} · {item.condition}
        {isOwner && (item.status === 'active' ? ' · Active' : ' · Inactive')}
      </p>
      {item.imageUrl && <img src={item.imageUrl} alt="" className="mt-4 max-h-80 rounded object-cover" />}
      <p className="mt-4 whitespace-pre-wrap">{item.description}</p>
      <h2 className="mt-4 font-semibold">Availability</h2>
      <p>{item.availabilityNote}</p>
      {item.lendingInstructions && (
        <>
          <h2 className="mt-4 font-semibold">Lending instructions</h2>
          <p>{item.lendingInstructions}</p>
        </>
      )}
      <p className="mt-4 text-forest/70">{isOwner ? 'This is your listing.' : `Lent by ${item.owner.name}`}</p>

      {isOwner && (
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={`/items/${item.id}/edit`} className="rounded border border-forest px-3 py-1">
            Edit
          </Link>
          <button
            type="button"
            onClick={() => setStatus.mutate(item.status === 'active' ? 'inactive' : 'active')}
            disabled={setStatus.isPending}
            className="rounded border border-forest px-3 py-1 disabled:opacity-60"
          >
            {item.status === 'active' ? 'Deactivate' : 'Activate'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="rounded border border-red-700 px-3 py-1 text-red-700"
          >
            Delete
          </button>
        </div>
      )}
      {setStatus.isError && <p role="alert" className="mt-2 text-red-800">{setStatus.error.message}</p>}

      {!isOwner && (requestSent ? (
        <p role="status" className="mt-6 rounded border border-forest/20 bg-sage px-4 py-3">
          Request sent. You can track it on your{' '}
          <Link to="/requests/sent" className="underline">
            sent requests
          </Link>{' '}
          page.
        </p>
      ) : (
        <RequestForm
          itemId={item.id}
          onSent={() => setRequestSent(true)}
          defaultStartDate={dateParam(searchParams.get('start'))}
          defaultEndDate={dateParam(searchParams.get('end'))}
        />
      ))}

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this listing?"
        description="This cannot be undone. The listing will no longer be visible to anyone."
        confirmLabel="Delete listing"
        pending={deleteItem.isPending}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => deleteItem.mutate(undefined, { onSuccess: afterDelete })}
      />
    </>
  );
}
