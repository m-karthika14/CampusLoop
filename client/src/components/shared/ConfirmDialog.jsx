import { useEffect, useRef } from 'react';

import { btn } from '../ui/buttonStyles.js';

/** A native <dialog>: the browser already handles the focus trap and Escape-to-close. */
export function ConfirmDialog({ open, title, description, confirmLabel, pending, onConfirm, onCancel }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={dialogRef} onCancel={onCancel}>
      <div className="w-[min(92vw,26rem)] p-7">
        <h2 className="font-display text-2xl font-semibold text-forest">{title}</h2>
        <p className="mt-2 text-ink-soft">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onCancel} className={btn('ghost')}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className={`${btn('primary')} !bg-clay hover:!bg-[#9c4326]`}
          >
            {pending ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
