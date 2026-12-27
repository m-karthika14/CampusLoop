import { useEffect, useRef } from 'react';

/** A native <dialog>: the browser already handles the focus trap and Escape-to-close. */
export function ConfirmDialog({ open, title, description, confirmLabel, pending, onConfirm, onCancel }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={dialogRef} onCancel={onCancel} className="rounded-lg p-0 backdrop:bg-black/40">
      <div className="max-w-sm p-6">
        <h2 className="text-lg font-semibold text-forest">{title}</h2>
        <p className="mt-2">{description}</p>
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="px-3 py-1 underline">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className="rounded bg-red-700 px-3 py-1 font-medium text-white disabled:opacity-60"
          >
            {pending ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
