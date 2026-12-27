/** Why a result was suggested, in plain words. A tick for exact matches, a diamond for alternatives. */
export function MatchReasonList({ reasons, alternative = false }) {
  return (
    <ul aria-label="Why this was suggested" className="mt-3 space-y-1.5">
      {reasons.map((reason) => (
        <li key={reason} className="flex items-start gap-2 text-[0.95rem] text-ink/90">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className={`mt-1 shrink-0 ${alternative ? 'text-amber-accent' : 'text-moss'}`}
          >
            {alternative ? (
              <path d="M8 2l5 6-5 6-5-6 5-6z" fill="currentColor" />
            ) : (
              <path d="M3 8.5l3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </svg>
          {reason}
        </li>
      ))}
    </ul>
  );
}
