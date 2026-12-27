import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { CountUp, EASE_OUT, Reveal, WordReveal } from '../../../components/motion/primitives.jsx';
import { Avatar } from '../../../components/ui/Avatar.jsx';
import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { Pagination } from '../../../components/ui/Pagination.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { formatRating, reviewCountLabel } from '../../../utils/formatRating.js';
import { useCurrentUser } from '../../auth/auth.hooks.js';
import { ItemCard } from '../../items/components/ItemCard.jsx';
import { ReviewCard } from '../../reviews/components/ReviewCard.jsx';
import { useStudentReviews } from '../../reviews/reviews.hooks.js';
import { getStudent } from '../students.api.js';

const AVATAR_SIZE = 128;
const RING_RADIUS = 72;

function memberSince(isoDate) {
  return new Date(isoDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

/** The ring draws itself around the avatar, with a small amber dot orbiting it. */
function AvatarHalo({ student }) {
  const box = (RING_RADIUS + 8) * 2;
  return (
    <div className="relative shrink-0" style={{ width: box, height: box }}>
      <svg width={box} height={box} viewBox={`0 0 ${box} ${box}`} className="absolute inset-0" fill="none" aria-hidden="true">
        <motion.circle
          cx={box / 2}
          cy={box / 2}
          r={RING_RADIUS}
          stroke="#e99a55"
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ pathLength: 0, rotate: -90 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, ease: EASE_OUT, delay: 0.2 }}
          style={{ originX: '50%', originY: '50%' }}
        />
      </svg>
      <div className="absolute inset-0 animate-orbit" aria-hidden="true">
        <span className="absolute left-1/2 top-[4px] h-3 w-3 -translate-x-1/2 rounded-full bg-cream shadow-[0_0_0_4px_rgb(233_154_85_/_0.35)]" />
      </div>
      <motion.div
        className="absolute inset-0 grid place-items-center"
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: EASE_OUT }}
      >
        <Avatar name={student.name} seed={student.id} src={student.avatarUrl} size={AVATAR_SIZE} />
      </motion.div>
    </div>
  );
}

function Stat({ label, children, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: EASE_OUT }}
      className="rounded-2xl bg-white/10 px-5 py-4 backdrop-blur-sm"
    >
      <p className="font-display text-3xl font-semibold text-cream">{children}</p>
      <p className="mt-0.5 text-xs font-bold uppercase tracking-[0.14em] text-cream/65">{label}</p>
    </motion.div>
  );
}

const REVIEWS_PER_PAGE = 5;

function ReviewsSection({ studentId, studentName, isYou }) {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, refetch } = useStudentReviews(studentId, { page, limit: REVIEWS_PER_PAGE });

  return (
    <section aria-labelledby="reviews-heading" className="mt-14">
      <Reveal>
        <h2 id="reviews-heading" className="font-display text-3xl font-semibold text-forest">
          Reviews
        </h2>
        {data && (
          <p className="mt-1 text-ink-soft">
            {data.rating.count > 0
              ? `${formatRating(data.rating)} average from ${reviewCountLabel(data.rating.count)}.`
              : `${isYou ? 'You have' : `${studentName} has`} no reviews yet.`}
          </p>
        )}
      </Reveal>
      <div className="mt-6">
        {isPending && <Skeleton className="h-28 rounded-3xl" />}
        {isError && !data && <ErrorState message="We could not load reviews." onRetry={refetch} />}
        {data && data.reviews.length === 0 && <EmptyState>No reviews yet. They appear after a loan is completed.</EmptyState>}
        {data && data.reviews.length > 0 && (
          <>
            <ul className="space-y-4">
              {data.reviews.map((review, index) => (
                <ReviewCard key={review.id} review={review} index={index} />
              ))}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </section>
  );
}

function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading profile" className="space-y-8">
      <Skeleton className="h-80 rounded-[2rem]" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-56 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

export function StudentProfilePage() {
  const { studentId } = useParams();
  const { data: user } = useCurrentUser();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['students', 'detail', studentId],
    queryFn: () => getStudent(studentId),
    retry: (count, failure) => failure.status !== 404 && count < 2,
  });

  if (isPending) return <ProfileSkeleton />;
  if (isError && error.status === 404) {
    return (
      <EmptyState
        action={
          <Link to="/students" className="rounded-full bg-forest px-5 py-2 font-bold text-cream">
            Back to students
          </Link>
        }
      >
        We could not find that student.
      </EmptyState>
    );
  }
  if (isError) return <ErrorState message="We could not load this profile." onRetry={refetch} />;

  const { student, items, stats } = data;
  const isYou = student.id === user?.id;
  const rating = formatRating(student.rating);
  const details = [student.college, student.department, student.studyYear && `Year ${student.studyYear}`].filter(Boolean);

  return (
    <>
      <Link to="/students" className="group inline-flex items-center gap-2 text-sm font-bold text-forest">
        <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1">
          ←
        </span>
        All students
      </Link>

      <section className="relative mt-5 overflow-hidden rounded-[2rem] bg-forest px-6 py-10 text-cream sm:px-12 sm:py-14">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 400"
          className="pointer-events-none absolute -right-24 -top-24 h-[28rem] w-[28rem] animate-spin-slow text-cream"
          fill="none"
          stroke="currentColor"
        >
          {[60, 100, 140, 180].map((radius) => (
            <circle key={radius} cx="200" cy="200" r={radius} strokeOpacity={0.14 - radius / 2200} strokeWidth="1.5" strokeDasharray={radius > 100 ? '2 9' : undefined} />
          ))}
        </svg>
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 animate-drift rounded-full bg-moss/25 blur-3xl" aria-hidden="true" />

        <div className="relative flex flex-col items-start gap-8 md:flex-row md:items-center">
          <AvatarHalo student={student} />
          <div className="min-w-0">
            <h1 className="text-4xl font-semibold leading-[1.05] sm:text-6xl">
              <WordReveal text={student.name} delay={0.25} />
            </h1>
            <motion.ul
              className="mt-4 flex flex-wrap gap-2"
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.7 } } }}
            >
              {details.map((detail) => (
                <motion.li
                  key={detail}
                  variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
                  className="rounded-full border border-cream/25 px-3.5 py-1 text-sm font-semibold"
                >
                  {detail}
                </motion.li>
              ))}
            </motion.ul>
            {student.bio && (
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.95, duration: 0.6, ease: EASE_OUT }}
                className="mt-5 max-w-xl whitespace-pre-wrap text-lg text-cream/85"
              >
                {student.bio}
              </motion.p>
            )}
            {isYou && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mt-6">
                <Link
                  to="/profile"
                  className="inline-block rounded-full bg-amber-accent px-5 py-2.5 text-sm font-bold text-forest-deep transition hover:-translate-y-0.5"
                >
                  Edit your profile
                </Link>
                <span className="ml-3 text-sm text-cream/70">This is how other students see you.</span>
              </motion.div>
            )}
          </div>
        </div>

        <div className="relative mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Active items" delay={0.9}>
            <CountUp value={items.length} immediate />
          </Stat>
          <Stat label={rating ? `Rating · ${reviewCountLabel(student.rating.count)}` : 'Rating · no reviews yet'} delay={1}>
            {rating ?? '—'}
          </Stat>
          <Stat label={`Loans completed · ${stats.lent} lent, ${stats.borrowed} borrowed`} delay={1.1}>
            <CountUp value={stats.lent + stats.borrowed} immediate />
          </Stat>
          <Stat label="On CampusLoop since" delay={1.2}>
            {memberSince(student.memberSince)}
          </Stat>
        </div>
      </section>

      <section aria-labelledby="shelf-heading" className="mt-14">
        <Reveal>
          <h2 id="shelf-heading" className="font-display text-3xl font-semibold text-forest">
            On the shelf
          </h2>
          <p className="mt-1 text-ink-soft">
            {items.length === 0
              ? `${isYou ? 'You have' : `${student.name} has`} nothing listed right now.`
              : `${items.length} ${items.length === 1 ? 'item' : 'items'} ${isYou ? 'you are' : 'they are'} happy to lend.`}
          </p>
        </Reveal>

        <div className="mt-6">
          {items.length === 0 ? (
            <EmptyState
              action={
                isYou && (
                  <Link to="/items/new" className="rounded-full bg-forest px-5 py-2 font-bold text-cream">
                    List your first item
                  </Link>
                )
              }
            >
              Nothing on the shelf yet.
            </EmptyState>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item, index) => (
                <Reveal as="li" key={item.id} delay={(index % 3) * 0.08}>
                  <ItemCard item={item} isOwn={isYou} showOwner={false} />
                </Reveal>
              ))}
            </ul>
          )}
        </div>
      </section>

      <ReviewsSection studentId={student.id} studentName={student.name} isYou={isYou} />
    </>
  );
}
