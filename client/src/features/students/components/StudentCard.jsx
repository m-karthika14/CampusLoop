import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT, trackPointer } from '../../../components/motion/primitives.jsx';
import { Avatar, toneFor } from '../../../components/ui/Avatar.jsx';
import { formatRating, reviewCountLabel } from '../../../utils/formatRating.js';
import { StarRating } from '../../reviews/components/StarRating.jsx';

const cardVariants = {
  hidden: { opacity: 0, y: 22, scale: 0.97 },
  show: (index) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, delay: Math.min(index, 8) * 0.05, ease: EASE_OUT },
  }),
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.15 } },
};

/** Concentric arcs behind the avatar, tinted to the student's colour so every card feels its own. */
function BandPattern({ color }) {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 320 88" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {[28, 52, 76, 100].map((radius) => (
        <circle key={radius} cx="268" cy="62" r={radius} fill="none" stroke={color} strokeOpacity="0.2" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

function CardBody({ student, isYou }) {
  const tone = toneFor(student.id);
  const details = [student.college, student.department].filter(Boolean);

  return (
    <>
      <div className="relative h-[88px] overflow-hidden" style={{ backgroundColor: tone.bg }}>
        <BandPattern color={tone.fg} />
        {student.studyYear && (
          <span
            className="absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold tracking-wide"
            style={{ backgroundColor: `${tone.fg}26`, color: tone.fg }}
          >
            Year {student.studyYear}
          </span>
        )}
      </div>
      <div className="px-5 pb-5">
        <div className="-mt-9 flex items-end justify-between">
          <span className="inline-flex rounded-full ring-4 ring-white transition-transform duration-500 group-hover:rotate-[8deg]">
            <Avatar name={student.name} seed={student.id} src={student.avatarUrl} size={72} />
          </span>
          {isYou && (
            <span className="mb-1 rounded-full bg-amber-accent/25 px-2.5 py-0.5 text-xs font-bold text-forest-deep">You</span>
          )}
        </div>
        <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-forest">{student.name}</h3>
        <p className="mt-0.5 text-sm text-ink-soft">{details.join(' · ')}</p>
        {student.rating?.count > 0 && (
          <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-forest">
            <StarRating value={Math.round(student.rating.average)} size={15} />
            {formatRating(student.rating)}
            <span className="font-normal text-ink-soft">({reviewCountLabel(student.rating.count)})</span>
          </p>
        )}
        {student.bio ? (
          <p className="mt-3 line-clamp-2 text-[0.95rem] text-ink/85">{student.bio}</p>
        ) : (
          <p className="mt-3 text-[0.95rem] italic text-ink-soft/70">No bio yet.</p>
        )}
      </div>
    </>
  );
}

const cardClass = 'group block h-full overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-card';

export function StudentCard({ student, index = 0, isYou = false }) {
  return (
    <motion.li layout variants={cardVariants} custom={index} initial="hidden" animate="show" exit="exit" className="h-full">
      <Link
        to={`/students/${student.id}`}
        onPointerMove={trackPointer}
        className={`${cardClass} spotlight transition duration-300 hover:-translate-y-1 hover:border-forest/25 hover:shadow-lift`}
      >
        <CardBody student={student} isYou={isYou} />
        <span className="flex items-center gap-1.5 border-t border-forest/10 px-5 py-3 text-sm font-bold text-forest">
          View profile
          <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1.5">
            →
          </span>
        </span>
      </Link>
    </motion.li>
  );
}

/** The same card, not clickable: shows the edit-profile form's live preview. */
export function StudentCardPreview({ student }) {
  return (
    <div className={`${cardClass} h-auto`}>
      <CardBody student={student} isYou />
    </div>
  );
}
