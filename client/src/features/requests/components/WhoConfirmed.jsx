import { motion } from 'motion/react';

import { Avatar } from '../../../components/ui/Avatar.jsx';
import { CheckIcon, ClockIcon } from '../../../components/ui/icons.jsx';
import { timeAgo } from '../../../utils/formatTime.js';

function Row({ person, label, confirmedAt, isYou }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-cream px-4 py-3">
      <Avatar name={person.name} seed={person.id} size={36} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-forest">
          {isYou ? 'You' : person.name} <span className="font-normal text-ink-soft">({label})</span>
        </p>
        <p className="text-sm text-ink-soft">{confirmedAt ? `Confirmed ${timeAgo(confirmedAt)}` : 'Not yet confirmed'}</p>
      </div>
      <motion.span
        key={confirmedAt ? 'done' : 'waiting'}
        initial={{ scale: 0.5 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 16 }}
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${confirmedAt ? 'bg-moss text-white' : 'bg-forest/10 text-forest/50'}`}
      >
        {confirmedAt ? <CheckIcon size={16} /> : <ClockIcon size={16} />}
      </motion.span>
    </li>
  );
}

/** The two people and whether each has confirmed this step: the heart of a two-party confirmation. */
export function WhoConfirmed({ request, step }) {
  const stamps = request[step];
  return (
    <ul aria-label="Confirmations" className="mt-4 grid gap-2 sm:grid-cols-2">
      <Row person={request.lender} label="lender" confirmedAt={stamps.lenderConfirmedAt} isYou={request.viewerRole === 'lender'} />
      <Row person={request.borrower} label="borrower" confirmedAt={stamps.borrowerConfirmedAt} isYou={request.viewerRole === 'borrower'} />
    </ul>
  );
}
