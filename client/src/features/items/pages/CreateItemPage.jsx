import { useNavigate } from 'react-router-dom';

import { fieldErrors, ItemForm } from '../components/ItemForm.jsx';
import { useCreateItem } from '../items.hooks.js';

export function CreateItemPage() {
  const createItem = useCreateItem();
  const navigate = useNavigate();

  return (
    <>
      <h1 className="text-2xl font-bold text-forest">Add an item</h1>
      <div className="mt-4">
        <ItemForm
          submitLabel="Publish listing"
          pending={createItem.isPending}
          error={createItem.error?.message}
          errors={fieldErrors(createItem.error)}
          onSubmit={(values) => createItem.mutate(values, { onSuccess: (item) => navigate(`/items/${item.id}`) })}
        />
      </div>
    </>
  );
}
