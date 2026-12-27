import { useId } from 'react';

import { fieldClass, FieldError } from '../../../components/shared/FormField.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { useCreateRequest } from '../requests.hooks.js';

export function RequestForm({ itemId, onSent, defaultStartDate, defaultEndDate }) {
  const createRequest = useCreateRequest();
  const startId = useId();
  const endId = useId();
  const messageId = useId();
  const fieldErrors = Object.fromEntries((createRequest.error?.errors ?? []).map((e) => [e.field, e.message]));

  return (
    <section className="rounded-3xl border border-forest/10 bg-white p-6 shadow-card sm:p-7">
      <h2 className="font-display text-2xl font-semibold text-forest">Request to borrow</h2>
      <p className="mt-1 text-ink-soft">The end date is the day you give it back, so someone else can collect it that same day.</p>
      {createRequest.error && (
        <p role="alert" className="mt-4 rounded-2xl border border-clay/30 bg-clay/5 px-4 py-3 font-medium text-clay">
          {createRequest.error.message}
        </p>
      )}
      <form
        className="mt-5 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          const values = Object.fromEntries(new FormData(event.currentTarget));
          createRequest.mutate(
            { itemId, startDate: values.startDate, endDate: values.endDate, message: values.message?.trim() || undefined },
            { onSuccess: onSent },
          );
        }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor={startId} className="block text-sm font-semibold text-forest">
              Start date
            </label>
            <input
              id={startId}
              name="startDate"
              type="date"
              required
              defaultValue={defaultStartDate}
              aria-invalid={Boolean(fieldErrors.startDate)}
              className={fieldClass}
            />
            <FieldError>{fieldErrors.startDate}</FieldError>
          </div>
          <div>
            <label htmlFor={endId} className="block text-sm font-semibold text-forest">
              End date
            </label>
            <input
              id={endId}
              name="endDate"
              type="date"
              required
              defaultValue={defaultEndDate}
              aria-invalid={Boolean(fieldErrors.endDate)}
              className={fieldClass}
            />
            <FieldError>{fieldErrors.endDate}</FieldError>
          </div>
        </div>
        <div>
          <label htmlFor={messageId} className="block text-sm font-semibold text-forest">
            Message (optional)
          </label>
          <textarea id={messageId} name="message" rows={3} className={fieldClass} placeholder="What will you use it for?" />
        </div>
        <button type="submit" disabled={createRequest.isPending} className={btn('primary', 'lg')}>
          {createRequest.isPending ? 'Sending…' : 'Send request'}
        </button>
      </form>
    </section>
  );
}
