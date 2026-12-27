export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="rounded border border-red-300 bg-red-50 px-4 py-4 text-red-800">
      <p>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-2 underline">
          Try again
        </button>
      )}
    </div>
  );
}
