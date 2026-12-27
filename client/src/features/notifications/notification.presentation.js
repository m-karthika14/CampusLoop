import {
  CheckIcon,
  CrossIcon,
  HandIcon,
  InboxIcon,
  RepeatIcon,
  StarIcon,
  TrophyIcon,
} from '../../components/ui/icons.jsx';

export const TONES = {
  amber: 'bg-amber-accent/25 text-forest-deep',
  moss: 'bg-moss/20 text-forest',
  clay: 'bg-clay/15 text-clay',
  lake: 'bg-lake/15 text-lake',
  forest: 'bg-forest/10 text-forest',
};

/** How each notification looks and where it leads. Requests live on the Received / Sent pages. */
export const PRESENTATION = {
  request_received: { icon: InboxIcon, tone: 'amber', href: '/requests/received' },
  request_approved: { icon: CheckIcon, tone: 'moss', href: '/requests/sent' },
  request_rejected: { icon: CrossIcon, tone: 'clay', href: '/requests/sent' },
  request_cancelled: { icon: RepeatIcon, tone: 'lake', href: '/requests/received' },
  handover_confirmed: { icon: HandIcon, tone: 'moss', href: '/home' },
  return_initiated: { icon: RepeatIcon, tone: 'lake', href: '/home' },
  transaction_completed: { icon: TrophyIcon, tone: 'forest', href: '/home' },
  review_received: { icon: StarIcon, tone: 'amber', href: '/home' },
};

export const presentationFor = (type) => PRESENTATION[type] ?? { icon: InboxIcon, tone: 'forest', href: '/home' };
