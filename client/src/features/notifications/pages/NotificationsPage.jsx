import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { BellIcon, CheckIcon } from '../../../components/ui/icons.jsx';
import { Pagination } from '../../../components/ui/Pagination.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { Em, PageHeader } from '../../../components/ui/PageHeader.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { dayLabel } from '../../../utils/formatTime.js';
import { NotificationItem } from '../components/NotificationItem.jsx';
import { useMarkAllRead, useNotifications } from '../notifications.hooks.js';

const PAGE_SIZE = 20;

function Tab({ active, onClick, children, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative rounded-full px-5 py-2 text-sm font-bold transition-colors ${active ? 'text-cream' : 'text-forest hover:bg-forest/5'}`}
    >
      {active && (
        <motion.span
          layoutId="notification-tab"
          className="absolute inset-0 rounded-full bg-forest"
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        />
      )}
      <span className="relative flex items-center gap-2">
        {children}
        {count > 0 && (
          <span className={`rounded-full px-2 text-xs ${active ? 'bg-amber-accent text-forest-deep' : 'bg-clay text-white'}`}>{count}</span>
        )}
      </span>
    </button>
  );
}

/** Consecutive notifications from the same day sit under one heading. */
function groupByDay(notifications) {
  const groups = [];
  for (const notification of notifications) {
    const label = dayLabel(notification.createdAt);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(notification);
    else groups.push({ label, items: [notification] });
  }
  return groups;
}

export function NotificationsPage() {
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const unreadOnly = tab === 'unread';
  const { data, isPending, isError, refetch } = useNotifications({ page, limit: PAGE_SIZE, unread: unreadOnly });
  const markAll = useMarkAllRead();
  const unreadCount = data?.unreadCount ?? 0;

  function switchTab(next) {
    setTab(next);
    setPage(1);
  }

  return (
    <>
      <PageHeader
        eyebrow="Notifications"
        title={
          <>
            What’s <Em>happening.</Em>
          </>
        }
        description="Requests, decisions and updates about your items and your borrowing, in one place."
        size="md"
        actions={
          <button type="button" onClick={() => markAll.mutate()} disabled={unreadCount === 0 || markAll.isPending} className={btn('secondary')}>
            <CheckIcon size={18} />
            Mark all as read
          </button>
        }
      />

      <div className="mt-8 inline-flex gap-1 rounded-full border border-forest/10 bg-white/70 p-1 shadow-card" role="group" aria-label="Show">
        <Tab active={tab === 'all'} onClick={() => switchTab('all')}>
          All
        </Tab>
        <Tab active={tab === 'unread'} onClick={() => switchTab('unread')} count={unreadCount}>
          Unread
        </Tab>
      </div>

      <div className="mt-8">
        {isPending && (
          <div role="status" aria-label="Loading notifications" className="space-y-3">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-24 rounded-2xl" />
            ))}
          </div>
        )}
        {isError && !data && <ErrorState message="We could not load your notifications." onRetry={refetch} />}

        {data && data.notifications.length === 0 && (
          <EmptyState
            action={
              unreadOnly && (
                <button type="button" onClick={() => switchTab('all')} className={btn('primary')}>
                  See all notifications
                </button>
              )
            }
          >
            <span className="mb-3 grid place-items-center text-forest/50">
              <BellIcon size={34} />
            </span>
            {unreadOnly ? 'You are all caught up. Nothing unread.' : 'No notifications yet. Requests and decisions will show up here.'}
          </EmptyState>
        )}

        {data && data.notifications.length > 0 && (
          <div className="space-y-8">
            <AnimatePresence mode="wait">
              <motion.div key={`${tab}-${page}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-8">
                {groupByDay(data.notifications).map((group) => (
                  <section key={group.label} aria-label={group.label}>
                    <h2 className="mb-3 font-display text-xl font-semibold text-forest">{group.label}</h2>
                    <ul className="space-y-3">
                      {group.items.map((notification, index) => (
                        <NotificationItem key={notification.id} notification={notification} index={index} />
                      ))}
                    </ul>
                  </section>
                ))}
              </motion.div>
            </AnimatePresence>
            <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>
    </>
  );
}
