const buttonClass =
  'rounded-full border border-forest/25 bg-white px-4 py-1.5 text-sm font-semibold text-forest transition hover:border-forest hover:bg-forest hover:text-cream disabled:pointer-events-none disabled:opacity-40';

export function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-4">
      <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} className={buttonClass}>
        Previous
      </button>
      <span className="text-sm text-ink-soft tabular-nums">
        Page {page} of {totalPages}
      </span>
      <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} className={buttonClass}>
        Next
      </button>
    </nav>
  );
}
