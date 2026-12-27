import { useNavigate } from 'react-router-dom';

import { Em, PageHeader } from '../../../components/ui/PageHeader.jsx';
import { fieldErrors, ItemForm } from '../components/ItemForm.jsx';
import { useCreateItem } from '../items.hooks.js';

export function CreateItemPage() {
  const createItem = useCreateItem();
  const navigate = useNavigate();

  return (
    <>
      <PageHeader
        eyebrow="Your shelf"
        title={
          <>
            Add an <Em>item.</Em>
          </>
        }
        description="Something sitting unused? List it and let a classmate put it to work."
        size="md"
      />
      <div className="mt-8 rounded-3xl border border-forest/10 bg-white p-6 shadow-card sm:p-8">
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
