import { useState } from 'react';

import { fieldClass, FieldError } from '../../../components/shared/FormField.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { fieldErrors } from '../../auth/components/AuthForm.jsx';
import { useCreateReview } from '../reviews.hooks.js';
import { StarRatingInput } from './StarRating.jsx';

const COMMENT_LIMIT = 500;

/** The reviewer and reviewee are worked out by the server; this only sends the stars and the words. */
export function ReviewForm({ transactionId, revieweeName }) {
  const create = useCreateReview();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [missingRating, setMissingRating] = useState(false);
  const errors = fieldErrors(create.error);
  const generalError = create.isError && !create.error.errors?.length ? create.error.message : null;

  function submit(event) {
    event.preventDefault();
    if (!rating) {
      setMissingRating(true);
      return;
    }
    create.mutate({ transactionId, rating, ...(comment.trim() && { comment }) });
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-3xl border border-forest/10 bg-white p-6 shadow-card sm:p-7">
      <h3 className="font-display text-2xl font-semibold text-forest">How was {revieweeName}?</h3>
      <p className="mt-1 text-ink-soft">Your review is public and helps other students decide who to lend to and borrow from.</p>

      {generalError && (
        <p role="alert" className="mt-4 rounded-2xl border border-clay/30 bg-clay/5 px-4 py-3 font-medium text-clay">
          {generalError}
        </p>
      )}

      <div className="mt-5">
        <StarRatingInput
          value={rating}
          onChange={(value) => {
            setRating(value);
            setMissingRating(false);
          }}
          error={missingRating ? 'Choose a rating from 1 to 5' : errors.rating}
        />
      </div>

      <div className="mt-5">
        <div className="flex items-end justify-between gap-3">
          <label htmlFor="review-comment" className="block text-sm font-semibold text-forest">
            Comment (optional)
          </label>
          <span className={`text-sm tabular-nums ${comment.length > COMMENT_LIMIT ? 'font-bold text-clay' : 'text-ink-soft'}`}>
            {comment.length} / {COMMENT_LIMIT}
          </span>
        </div>
        <textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          aria-invalid={Boolean(errors.comment)}
          placeholder="Clear communication? Returned in good condition?"
          className={fieldClass}
        />
        <FieldError>{errors.comment}</FieldError>
      </div>

      <button type="submit" disabled={create.isPending} className={`${btn('primary', 'lg')} mt-6`}>
        {create.isPending ? 'Submitting…' : 'Submit review'}
      </button>
    </form>
  );
}
