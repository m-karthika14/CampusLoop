import { FormField, SelectField, TextAreaField } from '../../../components/shared/FormField.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { ITEM_CATEGORIES, ITEM_CONDITIONS } from '../item.constants.js';

export function ItemForm({ defaultValues = {}, submitLabel, pending, error, errors = {}, onSubmit }) {
  return (
    <>
      {error && (
        <p role="alert" className="mb-5 rounded-2xl border border-clay/30 bg-clay/5 px-4 py-3 font-medium text-clay">
          {error}
        </p>
      )}
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          const values = Object.fromEntries(new FormData(event.currentTarget));
          onSubmit({
            ...values,
            imageUrl: values.imageUrl?.trim() || undefined,
            lendingInstructions: values.lendingInstructions?.trim() || undefined,
          });
        }}
      >
        <FormField label="Title" name="title" defaultValue={defaultValues.title} required error={errors.title} />
        <TextAreaField label="Description" name="description" defaultValue={defaultValues.description} required error={errors.description} />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Category" name="category" defaultValue={defaultValues.category ?? ''} required error={errors.category}>
            <option value="" disabled>
              Choose…
            </option>
            {ITEM_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </SelectField>
          <SelectField label="Condition" name="condition" defaultValue={defaultValues.condition ?? ''} required error={errors.condition}>
            <option value="" disabled>
              Choose…
            </option>
            {ITEM_CONDITIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </SelectField>
        </div>
        <FormField
          label="Image link (optional)"
          name="imageUrl"
          type="url"
          defaultValue={defaultValues.imageUrl ?? ''}
          placeholder="https://…"
          hint="A secure (https) link to a photo. Without one, a coloured tile is shown."
          error={errors.imageUrl}
        />
        <TextAreaField
          label="Availability note"
          name="availabilityNote"
          rows={3}
          defaultValue={defaultValues.availabilityNote}
          required
          hint="When are you usually free to hand it over? Borrowers see this."
          error={errors.availabilityNote}
        />
        <TextAreaField
          label="Lending instructions (optional)"
          name="lendingInstructions"
          rows={3}
          defaultValue={defaultValues.lendingInstructions ?? ''}
          error={errors.lendingInstructions}
        />
        <div className="border-t border-forest/10 pt-5">
          <button type="submit" disabled={pending} className={btn('primary', 'lg')}>
            {pending ? 'Please wait…' : submitLabel}
          </button>
        </div>
      </form>
    </>
  );
}

export function fieldErrors(error) {
  return Object.fromEntries((error?.errors ?? []).map(({ field, message }) => [field, message]));
}
