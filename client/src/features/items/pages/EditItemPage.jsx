import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { Em, PageHeader } from '../../../components/ui/PageHeader.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { useCurrentUser } from '../../auth/auth.hooks.js';
import { fieldErrors, ItemForm } from '../components/ItemForm.jsx';
import { getItem } from '../items.api.js';
import { useUpdateItem } from '../items.hooks.js';

export function EditItemPage() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const { data: item, isPending, isError, refetch } = useQuery({
    queryKey: ['items', 'detail', itemId],
    queryFn: () => getItem(itemId),
  });
  const updateItem = useUpdateItem(itemId);

  if (isPending) return <Skeleton className="h-96 rounded-3xl" />;
  if (isError) return <ErrorState message="We could not load this item." onRetry={refetch} />;
  if (item.owner.id !== user?.id) {
    return (
      <p role="alert" className="rounded-2xl border border-clay/30 bg-clay/5 px-5 py-4 font-medium text-clay">
        You can only edit your own listings.
      </p>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Your shelf"
        title={
          <>
            Edit <Em>listing.</Em>
          </>
        }
        size="md"
      />
      <div className="mt-8 rounded-3xl border border-forest/10 bg-white p-6 shadow-card sm:p-8">
        <ItemForm
          defaultValues={item}
          submitLabel="Save changes"
          pending={updateItem.isPending}
          error={updateItem.error?.message}
          errors={fieldErrors(updateItem.error)}
          onSubmit={(values) => updateItem.mutate(values, { onSuccess: () => navigate(`/items/${itemId}`) })}
        />
      </div>
    </>
  );
}
