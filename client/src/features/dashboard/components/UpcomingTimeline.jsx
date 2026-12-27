import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { CalendarIcon } from '../../../components/ui/icons.jsx';
import { formatDate } from '../../../utils/formatDate.js';

function dayParts(dateOnly) {
  const date = new Date(`${dateOnly}T00:00:00Z`);
  return {
    day: date.getUTCDate(),
    month: date.toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' }),
  };
}

/** Approved bookings on a vertical line that draws itself in. */
export function UpcomingTimeline({ bookings }) {
  if (bookings.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-forest/30 bg-white/50 p-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-sage text-forest">
          <CalendarIcon size={24} />
        </span>
        <p className="mt-3 font-display text-xl font-semibold text-forest">Nothing booked yet</p>
        <p className="mt-1 text-ink-soft">Approved requests land here, in date order.</p>
        <Link to="/match" className={`${btn('primary', 'sm')} mt-4`}>
          Find something to borrow
        </Link>
      </div>
    );
  }

  return (
    <ol className="relative space-y-4 pl-1">
      <motion.span
        aria-hidden="true"
        className="absolute bottom-3 left-[2.15rem] top-3 w-px origin-top bg-forest/20"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 1, ease: EASE_OUT }}
      />
      {bookings.map((booking, index) => {
        const { day, month } = dayParts(booking.startDate);
        const lending = booking.role === 'lending';
        const other = lending ? booking.borrower.name : booking.lender.name;

        return (
          <motion.li
            key={booking.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 + index * 0.09, ease: EASE_OUT }}
            className="relative flex items-start gap-4"
          >
            <span className="relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-forest text-center text-cream shadow-card">
              <span>
                <span className="block font-display text-xl font-semibold leading-none">{day}</span>
                <span className="block text-[0.65rem] font-bold uppercase tracking-wider text-cream/70">{month}</span>
              </span>
            </span>
            <div className="min-w-0 flex-1 rounded-2xl border border-forest/10 bg-white p-4 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${
                    lending ? 'bg-amber-accent/25 text-forest-deep' : 'bg-sage text-forest'
                  }`}
                >
                  {lending ? 'Lending' : 'Borrowing'}
                </span>
              </div>
              <p className="mt-1.5 font-semibold text-forest">{booking.item.title}</p>
              <p className="text-sm text-ink-soft">
                {formatDate(booking.startDate)} – {formatDate(booking.endDate)} · {lending ? 'to' : 'from'} {other}
              </p>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
