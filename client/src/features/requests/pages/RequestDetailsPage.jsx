import { motion } from 'motion/react';
import { Link, useParams } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { Avatar, toneFor } from '../../../components/ui/Avatar.jsx';
import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { ArrowRightIcon } from '../../../components/ui/icons.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { formatDate } from '../../../utils/formatDate.js';
import { ReviewCard } from '../../reviews/components/ReviewCard.jsx';
import { ReviewForm } from '../../reviews/components/ReviewForm.jsx';
import { NextStepPanel } from '../components/NextStepPanel.jsx';
import { RequestStatusBadge } from '../components/RequestStatusBadge.jsx';
import { RequestStepper } from '../components/RequestStepper.jsx';
import { useRequest } from '../requests.hooks.js';

function Thumbnail({ item }) {
  const tone = toneFor(item.id);
  return item.imageUrl ? (
    <img src={item.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
  ) : (
    <div className="grid h-full w-full place-items-center font-display text-4xl font-semibold" style={{ backgroundColor: tone.bg, color: tone.fg }} aria-hidden="true">
      {item.title.charAt(0).toUpperCase()}
    </div>
  );
}

function Person({ label, person }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={person.name} seed={person.id} size={40} />
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">{label}</p>
        <Link to={`/students/${person.id}`} className="font-bold text-forest underline-offset-4 hover:underline">
          {person.name}
        </Link>
      </div>
    </div>
  );
}

export function RequestDetailsPage() {
  const { requestId } = useParams();
  const { data: request, isPending, isError, error, refetch } = useRequest(requestId);

  if (isPending) {
    return (
      <div role="status" aria-label="Loading transaction" className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-40 rounded-3xl" />
        <Skeleton className="h-24 rounded-3xl" />
        <Skeleton className="h-56 rounded-3xl" />
      </div>
    );
  }
  if (isError && error.status === 404) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          action={
            <Link to="/requests/received" className={btn('primary')}>
              Back to requests
            </Link>
          }
        >
          We could not find that request.
        </EmptyState>
      </div>
    );
  }
  if (isError) return <ErrorState message="We could not load this request." onRetry={refetch} />;

  const isLender = request.viewerRole === 'lender';
  const other = isLender ? request.borrower : request.lender;
  const finished = request.status === 'completed';
  const stopped = request.status === 'rejected' || request.status === 'cancelled';
  const otherReviewed = request.reviews.some((review) => review.reviewer.id === other.id);
  const myReview = request.reviews.find((review) => review.reviewer.id !== other.id);

  return (
    <div className="mx-auto max-w-4xl">
      <Link to={isLender ? '/requests/received' : '/requests/sent'} className="group inline-flex items-center gap-2 text-sm font-bold text-forest">
        <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1">
          ←
        </span>
        {isLender ? 'Received requests' : 'Sent requests'}
      </Link>

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: EASE_OUT }}
        className="mt-5 grid overflow-hidden rounded-[2rem] border border-forest/10 bg-white shadow-card sm:grid-cols-[10rem_minmax(0,1fr)]"
      >
        <div className="h-32 sm:h-auto">
          <Thumbnail item={request.item} />
        </div>
        <div className="p-6 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-clay">Loan details</p>
            <RequestStatusBadge status={request.status} />
          </div>
          <h1 className="mt-2 text-3xl font-semibold leading-tight text-forest sm:text-4xl">
            <Link to={`/items/${request.item.id}`} className="underline-offset-4 hover:underline">
              {request.item.title}
            </Link>
          </h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-ink">
            <span className="rounded-xl bg-cream px-3 py-1">{formatDate(request.startDate)}</span>
            <span aria-hidden="true" className="text-forest/40">
              <ArrowRightIcon size={18} />
            </span>
            <span className="sr-only">to</span>
            <span className="rounded-xl bg-cream px-3 py-1">{formatDate(request.endDate)}</span>
          </p>
          <div className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
            <Person label="Lender" person={request.lender} />
            <Person label="Borrower" person={request.borrower} />
          </div>
          {request.message && <p className="mt-4 border-l-2 border-amber-accent pl-3 italic text-ink/85">“{request.message}”</p>}
        </div>
      </motion.header>

      {!stopped && (
        <section aria-label="Where this loan is up to" className="mt-8 rounded-3xl border border-forest/10 bg-white px-4 py-6 shadow-card sm:px-8">
          <RequestStepper status={request.status} />
        </section>
      )}

      <div className="mt-8">
        <NextStepPanel request={request} />
      </div>

      {finished && (
        <section aria-labelledby="reviews-heading" className="mt-12">
          <h2 id="reviews-heading" className="font-display text-3xl font-semibold text-forest">
            Reviews
          </h2>
          <div className="mt-5 space-y-5">
            {request.canReview && <ReviewForm transactionId={request.id} revieweeName={other.name} />}
            {!request.canReview && myReview && !otherReviewed && (
              <p role="status" className="rounded-2xl border border-moss/40 bg-sage px-5 py-4 font-medium text-forest">
                Thanks for reviewing {other.name}. They have not reviewed you yet.
              </p>
            )}
            {request.reviews.length > 0 ? (
              <ul className="space-y-4">
                {request.reviews.map((review, index) => (
                  <ReviewCard key={review.id} review={review} index={index} />
                ))}
              </ul>
            ) : (
              !request.canReview && <p className="text-ink-soft">No reviews yet.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
