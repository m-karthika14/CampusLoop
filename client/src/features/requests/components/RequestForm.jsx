import { useId } from 'react';

import { useCreateRequest } from '../requests.hooks.js';

export function RequestForm({ itemId, onSent, defaultStartDate, defaultEndDate }) {
  const createRequest = useCreateRequest();
  const startId = useId();
  const endId = useId();
  const messageId = useId();
  const fieldErrors = Object.fromEntries((createRequest.error?.errors ?? []).map((e) => [e.field, e.message]));

  return (
    <div className="mt-6 rounded border border-forest/20 bg-white p-4">
      <h2 className="font-semibold text-forest">Request to borrow</h2>
      {createRequest.error && (
        <p role="alert" className="mt-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-red-800">
          {createRequest.error.message}
        </p>
      )}
      <form
        className="mt-3 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          const values = Object.fromEntries(new FormData(event.currentTarget));
          createRequest.mutate(
            { itemId, startDate: values.startDate, endDate: values.endDate, message: values.message?.trim() || undefined },
            { onSuccess: onSent },
          );
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={startId} className="block font-medium">
              Start date
            </label>
            <input
              id={startId}
              name="startDate"
              type="date"
              required
              defaultValue={defaultStartDate}
              aria-invalid={Boolean(fieldErrors.startDate)}
              className="mt-1 w-full rounded border border-forest/40 bg-white px-3 py-2"
            />
            {fieldErrors.startDate && <p className="mt-1 text-sm text-red-700">{fieldErrors.startDate}</p>}
          </div>
          <div>
            <label htmlFor={endId} className="block font-medium">
              End date
            </label>
            <input
              id={endId}
              name="endDate"
              type="date"
              required
              defaultValue={defaultEndDate}
              aria-invalid={Boolean(fieldErrors.endDate)}
              className="mt-1 w-full rounded border border-forest/40 bg-white px-3 py-2"
            />
            {fieldErrors.endDate && <p className="mt-1 text-sm text-red-700">{fieldErrors.endDate}</p>}
          </div>
        </div>
        <div>
          <label htmlFor={messageId} className="block font-medium">
            Message (optional)
          </label>
          <textarea
            id={messageId}
            name="message"
            rows={2}
            className="mt-1 w-full rounded border border-forest/40 bg-white px-3 py-2"
          />
        </div>
        <button
          type="submit"
          disabled={createRequest.isPending}
          className="rounded bg-forest px-4 py-2 font-medium text-cream disabled:opacity-60"
        >
          {createRequest.isPending ? 'Sending…' : 'Send request'}
        </button>
      </form>
    </div>
  );
}
