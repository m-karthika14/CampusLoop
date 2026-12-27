import { CheckIcon, ClockIcon, CrossIcon, HandIcon, RepeatIcon, TrophyIcon } from '../../../components/ui/icons.jsx';

// Colour is never the only signal: each status also has its own icon and word.
const STATUSES = {
  pending: { label: 'Pending', icon: ClockIcon, className: 'bg-amber-accent/25 text-forest-deep' },
  approved: { label: 'Approved', icon: CheckIcon, className: 'bg-moss/20 text-forest' },
  rejected: { label: 'Rejected', icon: CrossIcon, className: 'bg-clay/15 text-clay' },
  cancelled: { label: 'Cancelled', icon: RepeatIcon, className: 'bg-forest/10 text-ink-soft' },
  handover_pending: { label: 'Handover pending', icon: HandIcon, className: 'bg-lake/15 text-lake' },
  borrowed: { label: 'Borrowed', icon: HandIcon, className: 'bg-moss/20 text-forest' },
  return_pending: { label: 'Return pending', icon: RepeatIcon, className: 'bg-lake/15 text-lake' },
  completed: { label: 'Completed', icon: TrophyIcon, className: 'bg-forest/10 text-forest' },
};

export function RequestStatusBadge({ status }) {
  const { label, icon: Icon, className } = STATUSES[status] ?? STATUSES.pending;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${className}`}>
      <Icon size={15} />
      {label}
    </span>
  );
}
