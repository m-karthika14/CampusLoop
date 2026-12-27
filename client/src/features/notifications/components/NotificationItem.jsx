import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { timeAgo } from '../../../utils/formatTime.js';
import { useCurrentUser } from '../../auth/auth.hooks.js';
import { hrefFor, presentationFor, TONES } from '../notification.presentation.js';
import { useMarkRead } from '../notifications.hooks.js';

/** One notification. Opening it marks it read and goes to where it happened. */
export function NotificationItem({ notification, index = 0, compact = false }) {
  const markRead = useMarkRead();
  const { data: user } = useCurrentUser();
  const presentation = presentationFor(notification.type);
  const { icon: Icon, tone } = presentation;
  const href = hrefFor(presentation, notification, user);

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(index, 8) * 0.045, ease: EASE_OUT }}
    >
      <Link
        to={href}
        onClick={() => !notification.read && markRead.mutate(notification.id)}
        className={`group relative flex items-start gap-4 rounded-2xl border transition duration-200 hover:-translate-y-0.5 hover:shadow-card ${
          compact ? 'p-3' : 'p-4 sm:p-5'
        } ${notification.read ? 'border-forest/10 bg-white/60' : 'border-amber-accent/50 bg-white shadow-card'}`}
      >
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${TONES[tone]}`}>
          <Icon size={20} />
        </span>
        <span className="min-w-0 flex-1">
          {!notification.read && <span className="sr-only">Unread. </span>}
          <span className={`block ${notification.read ? 'text-ink-soft' : 'font-semibold text-forest'}`}>{notification.message}</span>
          <span className="mt-1 block text-sm text-ink-soft">{timeAgo(notification.createdAt)}</span>
        </span>
        {!notification.read && (
          <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-clay shadow-[0_0_0_4px_rgb(181_80_47_/_0.15)]" />
        )}
      </Link>
    </motion.li>
  );
}
