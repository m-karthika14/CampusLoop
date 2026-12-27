import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { Avatar } from '../../../components/ui/Avatar.jsx';
import { timeAgo } from '../../../utils/formatTime.js';
import { StarRating } from './StarRating.jsx';

/** One review: who wrote it, the stars, their words, the date, and which item it was about. */
export function ReviewCard({ review, index = 0 }) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index, 6) * 0.06, ease: EASE_OUT }}
      className="rounded-3xl border border-forest/10 bg-white p-5 shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar name={review.reviewer.name} seed={review.reviewer.id} size={40} />
          <div>
            <Link to={`/students/${review.reviewer.id}`} className="font-bold text-forest underline-offset-4 hover:underline">
              {review.reviewer.name}
            </Link>
            <p className="text-sm text-ink-soft">{timeAgo(review.createdAt)}</p>
          </div>
        </div>
        <StarRating value={review.rating} />
      </div>
      {review.comment ? (
        <p className="mt-3 whitespace-pre-wrap text-ink/90">{review.comment}</p>
      ) : (
        <p className="mt-3 italic text-ink-soft/70">No comment.</p>
      )}
      {review.item && <p className="mt-3 text-sm text-ink-soft">About the loan of {review.item.title}</p>}
    </motion.li>
  );
}
