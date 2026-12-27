import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT, Reveal, WordReveal } from '../../../components/motion/primitives.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { BoxIcon, CheckIcon, ClockIcon, HandIcon, InboxIcon, SendIcon, SparkIcon, TrophyIcon } from '../../../components/ui/icons.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { greeting } from '../../../utils/formatTime.js';
import { useCurrentUser } from '../../auth/auth.hooks.js';
import { NotificationItem } from '../../notifications/components/NotificationItem.jsx';
import { AttentionList } from '../components/AttentionList.jsx';
import { DashboardStat, ListingSplit } from '../components/DashboardStat.jsx';
import { GettingStarted } from '../components/GettingStarted.jsx';
import { UpcomingTimeline } from '../components/UpcomingTimeline.jsx';
import { useDashboard } from '../dashboard.hooks.js';

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

function headline({ requests, unreadNotifications }) {
  if (requests.incomingPending > 0) {
    return `${plural(requests.incomingPending, 'request is', 'requests are')} waiting for your answer.`;
  }
  if (requests.pendingActions > 0) {
    return `${plural(requests.pendingActions, 'handover or return needs', 'handovers or returns need')} your confirmation.`;
  }
  if (unreadNotifications > 0) return `You have ${plural(unreadNotifications, 'unread notification', 'unread notifications')}.`;
  return 'You are all caught up.';
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading your dashboard" className="space-y-8">
      <Skeleton className="h-64 rounded-[2rem]" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="h-40 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { data: user } = useCurrentUser();
  const { data, isPending, isError, refetch } = useDashboard();

  if (isPending) return <DashboardSkeleton />;
  if (isError) return <ErrorState message="We could not load your dashboard." onRetry={refetch} />;

  const { listings, requests, unreadNotifications, incoming, actions, upcoming, recent } = data;
  const hasListings = listings.active + listings.inactive > 0;
  const steps = [
    { label: 'Add your first item', to: '/items/new', done: hasListings },
    { label: 'Tell students about yourself', to: '/profile', done: Boolean(user.bio) },
    { label: 'Send your first request', to: '/match', done: requests.outgoingPending + requests.borrowing + requests.completed > 0 },
  ];

  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-[2rem] bg-forest px-6 py-10 text-cream sm:px-12 sm:py-14">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 400"
          className="pointer-events-none absolute -right-28 -top-28 h-[30rem] w-[30rem] animate-spin-slow text-cream"
          fill="none"
          stroke="currentColor"
        >
          {[60, 100, 140, 180].map((radius) => (
            <circle key={radius} cx="200" cy="200" r={radius} strokeOpacity={0.14 - radius / 2200} strokeWidth="1.5" strokeDasharray={radius > 100 ? '2 9' : undefined} />
          ))}
        </svg>
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 animate-drift rounded-full bg-moss/25 blur-3xl" aria-hidden="true" />

        <div className="relative">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-sm font-bold uppercase tracking-[0.18em] text-amber-accent">
            {greeting()}
          </motion.p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold leading-[1.05] sm:text-6xl">
            <WordReveal text={`Welcome, ${user.name}`} delay={0.15} />
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6, ease: EASE_OUT }}
            className="mt-5 max-w-xl text-lg text-cream/85"
          >
            {headline(data)}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.6, ease: EASE_OUT }}
            className="mt-7 flex flex-wrap gap-3"
          >
            <Link to="/match" className={btn('amber', 'lg')}>
              <SparkIcon size={20} />
              Find something to borrow
            </Link>
            <Link to="/items/new" className={btn('light', 'lg')}>
              List an item
            </Link>
            {unreadNotifications > 0 && (
              <Link to="/notifications" className="inline-flex items-center rounded-full border border-cream/30 px-5 py-3 text-sm font-bold transition hover:bg-white/10">
                {plural(unreadNotifications, 'unread notification', 'unread notifications')}
              </Link>
            )}
          </motion.div>
        </div>
      </section>

      <section aria-labelledby="attention-heading">
        <Reveal>
          <h2 id="attention-heading" className="font-display text-3xl font-semibold text-forest">
            Needs your attention
          </h2>
        </Reveal>
        <div className="mt-5">
          <AttentionList requests={incoming} total={requests.incomingPending} actions={actions} />
        </div>
      </section>

      <section aria-labelledby="glance-heading">
        <Reveal>
          <h2 id="glance-heading" className="font-display text-3xl font-semibold text-forest">
            At a glance
          </h2>
          <p className="mt-1 text-ink-soft">Live numbers from your listings and requests.</p>
        </Reveal>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          <DashboardStat label="Active listings" value={listings.active} icon={BoxIcon} tone="forest" to="/my-items" delay={0.05}>
            <ListingSplit active={listings.active} inactive={listings.inactive} />
          </DashboardStat>
          <DashboardStat label="Inactive listings" value={listings.inactive} icon={ClockIcon} tone="lake" to="/my-items" hint="Hidden from Explore" delay={0.1} />
          <DashboardStat label="Incoming requests" value={requests.incomingPending} icon={InboxIcon} tone="amber" to="/requests/received" hint="Waiting for you" delay={0.15} />
          <DashboardStat label="Outgoing requests" value={requests.outgoingPending} icon={SendIcon} tone="amber" to="/requests/sent" hint="Waiting on a lender" delay={0.2} />
          <DashboardStat label="Borrowing now" value={requests.borrowing} icon={HandIcon} tone="moss" to="/requests/sent" hint="Approved items" delay={0.25} />
          <DashboardStat label="Lending now" value={requests.lending} icon={BoxIcon} tone="moss" to="/requests/received" hint="Items out on loan" delay={0.3} />
          <DashboardStat
            label="Awaiting handover or return"
            value={requests.pendingActions}
            icon={CheckIcon}
            tone="clay"
            to={requests.pendingActions > 0 ? `/requests/${actions[0].id}` : undefined}
            hint="Needs your confirmation"
            delay={0.35}
          />
          <DashboardStat label="Completed" value={requests.completed} icon={TrophyIcon} tone="forest" hint="Loans finished" delay={0.4} />
        </ul>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="upcoming-heading">
          <Reveal>
            <h2 id="upcoming-heading" className="font-display text-3xl font-semibold text-forest">
              Coming up
            </h2>
          </Reveal>
          <div className="mt-5">
            <UpcomingTimeline bookings={upcoming} />
          </div>
        </section>

        <section aria-labelledby="activity-heading">
          <Reveal>
            <div className="flex items-end justify-between gap-4">
              <h2 id="activity-heading" className="font-display text-3xl font-semibold text-forest">
                Recent activity
              </h2>
              <Link to="/notifications" className="text-sm font-bold text-forest underline underline-offset-4">
                See all
              </Link>
            </div>
          </Reveal>
          <div className="mt-5">
            {recent.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-forest/30 bg-white/50 p-6 text-center text-ink-soft">
                Nothing yet. Requests and decisions will appear here.
              </p>
            ) : (
              <ul className="space-y-3">
                {recent.map((notification, index) => (
                  <NotificationItem key={notification.id} notification={notification} index={index} compact />
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <GettingStarted steps={steps} />
    </div>
  );
}
