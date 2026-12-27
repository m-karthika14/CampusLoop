export function AuthForm({ title, submitLabel, pending, error, onSubmit, children }) {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold text-forest">{title}</h1>
      {error && (
        <p role="alert" className="mt-4 rounded border border-red-300 bg-red-50 px-3 py-2 text-red-800">
          {error}
        </p>
      )}
      <form
        className="mt-4 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
        }}
      >
        {children}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded bg-forest px-4 py-2 font-medium text-cream disabled:opacity-60"
        >
          {pending ? 'Please wait…' : submitLabel}
        </button>
      </form>
    </div>
  );
}

export function fieldErrors(error) {
  return Object.fromEntries((error?.errors ?? []).map(({ field, message }) => [field, message]));
}
