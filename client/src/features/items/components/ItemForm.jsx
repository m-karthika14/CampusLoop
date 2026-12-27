import { FormField } from '../../../components/shared/FormField.jsx';
import { ITEM_CATEGORIES, ITEM_CONDITIONS } from '../item.constants.js';

function Select({ label, name, defaultValue, options, error }) {
  return (
    <div>
      <label htmlFor={name} className="block font-medium">
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue ?? ''}
        required
        aria-invalid={Boolean(error)}
        className="mt-1 w-full rounded border border-forest/40 bg-white px-3 py-2"
      >
        <option value="" disabled>
          Choose…
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

function Textarea({ label, name, defaultValue, required, error }) {
  return (
    <div>
      <label htmlFor={name} className="block font-medium">
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        defaultValue={defaultValue}
        required={required}
        rows={4}
        aria-invalid={Boolean(error)}
        className="mt-1 w-full rounded border border-forest/40 bg-white px-3 py-2"
      />
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function ItemForm({ defaultValues = {}, submitLabel, pending, error, errors = {}, onSubmit }) {
  return (
    <>
      {error && (
        <p role="alert" className="mb-4 rounded border border-red-300 bg-red-50 px-3 py-2 text-red-800">
          {error}
        </p>
      )}
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const values = Object.fromEntries(new FormData(event.currentTarget));
          onSubmit({ ...values, imageUrl: values.imageUrl?.trim() || undefined, lendingInstructions: values.lendingInstructions?.trim() || undefined });
        }}
      >
        <FormField label="Title" name="title" defaultValue={defaultValues.title} required error={errors.title} />
        <Textarea label="Description" name="description" defaultValue={defaultValues.description} required error={errors.description} />
        <Select label="Category" name="category" defaultValue={defaultValues.category} options={ITEM_CATEGORIES} error={errors.category} />
        <Select label="Condition" name="condition" defaultValue={defaultValues.condition} options={ITEM_CONDITIONS} error={errors.condition} />
        <FormField
          label="Image link (optional)"
          name="imageUrl"
          type="url"
          defaultValue={defaultValues.imageUrl ?? ''}
          placeholder="https://…"
          error={errors.imageUrl}
        />
        <Textarea
          label="Availability note"
          name="availabilityNote"
          defaultValue={defaultValues.availabilityNote}
          required
          error={errors.availabilityNote}
        />
        <Textarea
          label="Lending instructions (optional)"
          name="lendingInstructions"
          defaultValue={defaultValues.lendingInstructions ?? ''}
          error={errors.lendingInstructions}
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-forest px-4 py-2 font-medium text-cream disabled:opacity-60"
        >
          {pending ? 'Please wait…' : submitLabel}
        </button>
      </form>
    </>
  );
}

export function fieldErrors(error) {
  return Object.fromEntries((error?.errors ?? []).map(({ field, message }) => [field, message]));
}
