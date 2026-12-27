import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { ErrorState } from '../../../components/ui/ErrorState.jsx';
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

  if (isPending) return <p role="status">Loading item…</p>;
  if (isError) return <ErrorState message="We could not load this item." onRetry={refetch} />;
  if (item.owner.id !== user?.id) return <p role="alert">You can only edit your own listings.</p>;

  return (
    <>
      <h1 className="text-2xl font-bold text-forest">Edit listing</h1>
      <div className="mt-4">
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
