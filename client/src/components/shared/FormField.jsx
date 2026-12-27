import { useId } from 'react';

export const fieldClass =
  'mt-1.5 w-full rounded-xl border border-forest/25 bg-white px-3.5 py-2.5 text-ink shadow-[inset_0_1px_0_rgb(22_59_50_/_0.03)] transition placeholder:text-ink-soft/60 hover:border-forest/50 focus:border-forest focus:outline-none focus:ring-4 focus:ring-amber-accent/30 aria-[invalid=true]:border-clay aria-[invalid=true]:ring-clay/20';

export function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-clay">
      {children}
    </p>
  );
}

export function SelectField({ label, error, children, ...selectProps }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-forest">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={fieldClass}
        {...selectProps}
      >
        {children}
      </select>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

export function TextAreaField({ label, error, hint, rows = 4, ...textareaProps }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-forest">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={fieldClass}
        {...textareaProps}
      />
      {hint && !error && <p className="mt-1.5 text-sm text-ink-soft">{hint}</p>}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

export function FormField({ label, error, hint, ...inputProps }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-forest">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={fieldClass}
        {...inputProps}
      />
      {hint && !error && <p className="mt-1.5 text-sm text-ink-soft">{hint}</p>}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
