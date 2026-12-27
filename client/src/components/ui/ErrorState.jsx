export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="rounded-2xl border border-clay/30 bg-clay/5 px-5 py-4 text-clay">
      <p className="font-medium">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 rounded-lg font-semibold underline underline-offset-4 transition hover:text-forest-deep"
        >
          Try again
        </button>
      )}
    </div>
  );
}
