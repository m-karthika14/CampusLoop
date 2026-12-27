import { btn } from '../../../components/ui/buttonStyles.js';

export function AuthForm({ title, subtitle, submitLabel, pending, error, onSubmit, children }) {
  return (
    <div>
      <h1 className="text-4xl font-semibold leading-tight text-forest">{title}</h1>
      {subtitle && <p className="mt-2 text-ink-soft">{subtitle}</p>}
      {error && (
        <p role="alert" className="mt-5 rounded-2xl border border-clay/30 bg-clay/5 px-4 py-3 font-medium text-clay">
          {error}
        </p>
      )}
      <form
        className="mt-6 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
        }}
      >
        {children}
        <button type="submit" disabled={pending} className={`${btn('primary', 'lg')} w-full`}>
          {pending ? 'Please wait…' : submitLabel}
        </button>
      </form>
    </div>
  );
}

export function fieldErrors(error) {
  return Object.fromEntries((error?.errors ?? []).map(({ field, message }) => [field, message]));
}
