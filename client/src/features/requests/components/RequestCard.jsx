import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { Avatar, toneFor } from '../../../components/ui/Avatar.jsx';
import { ArrowRightIcon } from '../../../components/ui/icons.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { formatDate } from '../../../utils/formatDate.js';
import { timeAgo } from '../../../utils/formatTime.js';
import { RequestStatusBadge } from './RequestStatusBadge.jsx';

function Thumbnail({ item }) {
  const tone = toneFor(item.id);
  return item.imageUrl ? (
    <img src={item.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
  ) : (
    <div className="grid h-full w-full place-items-center font-display text-3xl font-semibold" style={{ backgroundColor: tone.bg, color: tone.fg }} aria-hidden="true">
      {item.title.charAt(0).toUpperCase()}
    </div>
  );
}

const YOUR_TURN = {
  confirm_handover: 'Your turn: confirm the handover',
  initiate_return: 'Given it back? Mark it returned',
  confirm_return: 'Your turn: confirm the return',
};

export function RequestCard({ request, counterpartLabel, counterpart, index = 0, children }) {
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index, 6) * 0.06, ease: EASE_OUT }}
      className="grid overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-card sm:grid-cols-[8rem_minmax(0,1fr)]"
    >
      <div className="h-28 sm:h-auto">
        <Thumbnail item={request.item} />
      </div>
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold leading-snug text-forest">
            <Link to={`/items/${request.item.id}`} className="underline-offset-4 hover:underline">
              {request.item.title}
            </Link>
          </h2>
          <RequestStatusBadge status={request.status} />
        </div>

        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-ink">
          <span className="rounded-xl bg-cream px-3 py-1">{formatDate(request.startDate)}</span>
          <span aria-hidden="true" className="text-forest/40">
            <ArrowRightIcon size={18} />
          </span>
          <span className="sr-only">to</span>
          <span className="rounded-xl bg-cream px-3 py-1">{formatDate(request.endDate)}</span>
        </p>

        <p className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
          <Avatar name={counterpart.name} seed={counterpart.id} size={24} />
          {counterpartLabel}:{' '}
          <Link to={`/students/${counterpart.id}`} className="font-semibold text-forest underline-offset-4 hover:underline">
            {counterpart.name}
          </Link>
          <span aria-hidden="true">·</span>
          {timeAgo(request.createdAt)}
        </p>

        {request.message && <p className="mt-3 border-l-2 border-amber-accent pl-3 italic text-ink/85">“{request.message}”</p>}
        {YOUR_TURN[request.nextAction] && (
          <p className="mt-4 inline-block rounded-full bg-amber-accent/25 px-3 py-1 text-sm font-bold text-forest-deep">
            {YOUR_TURN[request.nextAction]}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {children}
          <Link to={`/requests/${request.id}`} className={btn('secondary', 'sm')}>
            View details
          </Link>
        </div>
      </div>
    </motion.li>
  );
}
