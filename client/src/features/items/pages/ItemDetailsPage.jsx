import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { ConfirmDialog } from '../../../components/shared/ConfirmDialog.jsx';
import { Avatar, toneFor } from '../../../components/ui/Avatar.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { CalendarIcon, CheckIcon } from '../../../components/ui/icons.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { useCurrentUser } from '../../auth/auth.hooks.js';
import { RequestForm } from '../../requests/components/RequestForm.jsx';
import { useDeleteItem, useSetItemStatus } from '../items.hooks.js';
import { getItem } from '../items.api.js';

// Smart Match links here with the dates already searched; anything that is not a plain date is ignored.
const dateParam = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value ?? '') ? value : undefined);

function Media({ item }) {
  const tone = toneFor(item.category);
  return item.imageUrl ? (
    <img src={item.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
  ) : (
    <div className="grid h-full min-h-72 w-full place-items-center font-display text-9xl font-semibold" style={{ backgroundColor: tone.bg, color: tone.fg }} aria-hidden="true">
      {item.category.charAt(0)}
    </div>
  );
}

function InfoBlock({ icon: Icon, title, children }) {
  return (
    <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-ink-soft">
        <Icon size={18} />
        {title}
      </h2>
      <p className="mt-2 whitespace-pre-wrap text-ink">{children}</p>
    </div>
  );
}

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

  if (isPending) {
    return (
      <div role="status" aria-label="Loading item" className="grid gap-8 md:grid-cols-2">
        <Skeleton className="h-96 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    );
  }
  if (isError) return <ErrorState message="We could not load this item." onRetry={refetch} />;

  const active = item.status === 'active';

  return (
    <>
      <Link to="/explore" className="group inline-flex items-center gap-2 text-sm font-bold text-forest">
        <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1">
          ←
        </span>
        Explore
      </Link>

      <div className="mt-5 grid gap-8 md:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
          className="overflow-hidden rounded-[2rem] border border-forest/10 shadow-card"
        >
          <Media item={item} />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT }}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-sage px-3 py-1 text-sm font-bold text-forest">{item.category}</span>
            <span className="rounded-full border border-forest/20 px-3 py-1 text-sm font-bold text-forest">{item.condition}</span>
            {isOwner && (
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${active ? 'bg-moss/20 text-forest' : 'bg-forest-deep text-cream'}`}>
                {active ? 'Active' : 'Inactive'}
              </span>
            )}
          </div>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.08] text-forest sm:text-5xl">{item.title}</h1>
          <p className="mt-4 whitespace-pre-wrap text-lg text-ink/90">{item.description}</p>

          <div className="mt-6 flex items-center gap-3 rounded-2xl bg-white/70 p-3 pr-5">
            <Avatar name={item.owner.name} seed={item.owner.id} size={44} />
            <p className="text-ink-soft">
              {isOwner ? (
                'This is your listing.'
              ) : (
                <>
                  Lent by{' '}
                  <Link to={`/students/${item.owner.id}`} className="font-bold text-forest underline underline-offset-4">
                    {item.owner.name}
                  </Link>
                </>
              )}
            </p>
          </div>

          <div className="mt-6 grid gap-4">
            <InfoBlock icon={CalendarIcon} title="Availability">
              {item.availabilityNote}
            </InfoBlock>
            {item.lendingInstructions && (
              <InfoBlock icon={CheckIcon} title="Lending instructions">
                {item.lendingInstructions}
              </InfoBlock>
            )}
          </div>

          {isOwner && (
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={`/items/${item.id}/edit`} className={btn('secondary')}>
                Edit
              </Link>
              <button
                type="button"
                onClick={() => setStatus.mutate(active ? 'inactive' : 'active')}
                disabled={setStatus.isPending}
                className={btn('secondary')}
              >
                {active ? 'Deactivate' : 'Activate'}
              </button>
              <button type="button" onClick={() => setConfirmingDelete(true)} className={btn('danger')}>
                Delete
              </button>
            </div>
          )}
          {setStatus.isError && (
            <p role="alert" className="mt-3 font-medium text-clay">
              {setStatus.error.message}
            </p>
          )}
        </motion.div>
      </div>

      {!isOwner && (
        <div className="mx-auto mt-10 max-w-3xl">
          {requestSent ? (
            <motion.p
              role="status"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 rounded-3xl border border-moss/40 bg-sage px-6 py-5 font-medium text-forest"
            >
              <CheckIcon size={24} />
              <span>
                Request sent. You can track it on your{' '}
                <Link to="/requests/sent" className="font-bold underline underline-offset-4">
                  sent requests
                </Link>{' '}
                page.
              </span>
            </motion.p>
          ) : (
            <RequestForm
              itemId={item.id}
              onSent={() => setRequestSent(true)}
              defaultStartDate={dateParam(searchParams.get('start'))}
              defaultEndDate={dateParam(searchParams.get('end'))}
            />
          )}
        </div>
      )}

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
