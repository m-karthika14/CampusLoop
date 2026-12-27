import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { Avatar } from '../../../components/ui/Avatar.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { CheckIcon } from '../../../components/ui/icons.jsx';
import { formatDate } from '../../../utils/formatDate.js';
import { timeAgo } from '../../../utils/formatTime.js';

const ACTION_LABEL = {
  confirm_handover: 'confirm the handover of',
  confirm_return: 'confirm the return of',
};

/** Requests waiting on this student (decisions first, then confirmations owed), or a calm all-clear. */
export function AttentionList({ requests, total, actions = [] }) {
  if (requests.length === 0 && actions.length === 0) {
    return (
      <div className="flex items-center gap-4 rounded-3xl border border-forest/10 bg-white p-6 shadow-card">
        <motion.span
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-moss/20 text-forest"
        >
          <CheckIcon size={28} />
        </motion.span>
        <div>
          <p className="font-display text-xl font-semibold text-forest">Nothing is waiting on you</p>
          <p className="text-ink-soft">New requests for your items will appear here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {actions.map((request, index) => {
          const other = request.viewerRole === 'lender' ? request.borrower : request.lender;
          return (
            <motion.li
              key={`action-${request.id}`}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 + index * 0.08, ease: EASE_OUT }}
              className="flex flex-wrap items-center gap-4 rounded-3xl border border-moss/50 bg-white p-4 shadow-card sm:p-5"
            >
              <Avatar name={other.name} seed={other.id} size={48} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-forest">
                  <span className="font-normal text-ink-soft">Time to</span> {ACTION_LABEL[request.nextAction]} {request.item.title}
                </p>
                <p className="text-sm text-ink-soft">
                  {request.viewerRole === 'lender' ? 'With' : 'From'} {other.name} · {formatDate(request.startDate)} – {formatDate(request.endDate)}
                </p>
              </div>
              <Link to={`/requests/${request.id}`} className={btn('primary', 'sm')}>
                Open
              </Link>
            </motion.li>
          );
        })}
        {requests.map((request, index) => (
          <motion.li
            key={request.id}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 + (index + actions.length) * 0.08, ease: EASE_OUT }}
            className="flex flex-wrap items-center gap-4 rounded-3xl border border-amber-accent/50 bg-white p-4 shadow-card sm:p-5"
          >
            <Avatar name={request.borrower.name} seed={request.borrower.id} size={48} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-forest">
                {request.borrower.name} <span className="font-normal text-ink-soft">wants</span> {request.item.title}
              </p>
              <p className="text-sm text-ink-soft">
                {formatDate(request.startDate)} – {formatDate(request.endDate)} · asked {timeAgo(request.createdAt)}
              </p>
            </div>
            <Link to="/requests/received" className={btn('primary', 'sm')}>
              Review
            </Link>
          </motion.li>
        ))}
      </ul>
      {total > requests.length && (
        <p className="text-sm text-ink-soft">
          and {total - requests.length} more.{' '}
          <Link to="/requests/received" className="font-bold text-forest underline underline-offset-4">
            See all requests
          </Link>
        </p>
      )}
    </div>
  );
}
