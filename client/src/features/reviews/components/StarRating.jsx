import { useState } from 'react';

const STAR_PATH = 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5z';

function Star({ filled, size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        d={STAR_PATH}
        fill={filled ? '#e99a55' : 'none'}
        stroke={filled ? '#e99a55' : '#163b32'}
        strokeOpacity={filled ? 1 : 0.35}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Read-only stars. The value is spoken as text so it never depends on colour alone. */
export function StarRating({ value, size = 18, className = '' }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className={`inline-flex gap-0.5 ${className}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} filled={star <= value} size={size} />
      ))}
    </span>
  );
}

/**
 * Choosing a rating: five real radio buttons, so the keyboard and screen readers work
 * without extra code. The stars light up as you hover and pop when chosen.
 */
export function StarRatingInput({ value, onChange, error }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <fieldset aria-describedby={error ? 'rating-error' : undefined}>
      <legend className="text-sm font-semibold text-forest">Rating</legend>
      <div className="mt-2 flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <label
            key={star}
            onMouseEnter={() => setHover(star)}
            className="cursor-pointer rounded-lg p-1 transition-transform duration-200 hover:scale-110 has-[:checked]:scale-110 has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-amber-accent"
          >
            <input
              type="radio"
              name="rating"
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              className="sr-only"
            />
            <span className="sr-only">{star === 1 ? '1 star' : `${star} stars`}</span>
            <Star filled={star <= shown} size={38} />
          </label>
        ))}
      </div>
      {error && (
        <p id="rating-error" className="mt-1.5 text-sm font-medium text-clay">
          {error}
        </p>
      )}
    </fieldset>
  );
}
