import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { BellIcon } from '../../../components/ui/icons.jsx';
import { useUnreadCount } from '../notifications.hooks.js';

/** The nav bell. The count pops in when it changes and the bell gives a small ring. */
export function NotificationBell({ active }) {
  const { data: unread = 0 } = useUnreadCount();
  const label = unread > 0 ? `Notifications, ${unread} unread` : 'Notifications';

  return (
    <Link
      to="/notifications"
      aria-label={label}
      title="Notifications"
      aria-current={active ? 'page' : undefined}
      className={`relative grid h-10 w-10 place-items-center rounded-full transition hover:bg-white/10 ${active ? 'bg-white/15' : ''}`}
    >
      <motion.span
        key={unread}
        initial={unread > 0 ? { rotate: -18 } : false}
        animate={{ rotate: [0, -16, 14, -8, 4, 0] }}
        transition={{ duration: 0.7 }}
        className="inline-flex origin-top"
      >
        <BellIcon size={22} />
      </motion.span>
      <AnimatePresence>
        {unread > 0 && (
          <motion.span
            key="badge"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 grid min-w-[1.25rem] place-items-center rounded-full bg-amber-accent px-1 text-[0.7rem] font-extrabold leading-5 text-forest-deep ring-2 ring-forest"
          >
            {unread > 99 ? '99+' : unread}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}
