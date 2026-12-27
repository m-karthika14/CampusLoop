import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { ClockIcon, HandIcon, TrophyIcon } from '../../../components/ui/icons.jsx';
import { formatDate } from '../../../utils/formatDate.js';
import { useConfirmHandover, useConfirmReturn, useInitiateReturn } from '../requests.hooks.js';
import { CancelButton, DecisionButtons } from './RequestActions.jsx';
import { WhoConfirmed } from './WhoConfirmed.jsx';

function Panel({ tone = 'white', icon: Icon, title, children }) {
  const tones = {
    white: 'border-forest/10 bg-white',
    amber: 'border-amber-accent/60 bg-white',
    sage: 'border-moss/40 bg-sage',
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
      className={`rounded-3xl border p-6 shadow-card sm:p-7 ${tones[tone]}`}
    >
      <div className="flex items-start gap-4">
        {Icon && (
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-forest/10 text-forest">
            <Icon size={24} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl font-semibold text-forest">{title}</h2>
          {children}
        </div>
      </div>
    </motion.section>
  );
}

function StepButton({ label, pendingLabel, mutation, variant = 'primary' }) {
  return (
    <div className="mt-5">
      <button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending} className={btn(variant, 'lg')}>
        {mutation.isPending ? pendingLabel : label}
      </button>
      {mutation.isError && (
        <p role="alert" className="mt-3 font-medium text-clay">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}

/**
 * What to do now. The server decides `nextAction`, so this page only ever offers a button the
 * server would accept; there is no second copy of the rules here to drift out of date.
 */
export function NextStepPanel({ request }) {
  const handover = useConfirmHandover(request.id);
  const startReturn = useInitiateReturn(request.id);
  const confirmReturn = useConfirmReturn(request.id);
  const isLender = request.viewerRole === 'lender';
  const other = isLender ? request.borrower : request.lender;

  switch (request.nextAction) {
    case 'decide':
      return (
        <Panel tone="amber" icon={HandIcon} title="Waiting for your answer">
          <p className="mt-1 text-ink-soft">
            {request.borrower.name} would like to borrow your {request.item.title}. Approving locks in these dates.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <DecisionButtons requestId={request.id} />
          </div>
        </Panel>
      );

    case 'waiting_decision':
      return (
        <Panel icon={ClockIcon} title={`Waiting for ${request.lender.name}`}>
          <p className="mt-1 text-ink-soft">You will be notified as soon as they respond. You can cancel until then.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <CancelButton requestId={request.id} />
          </div>
        </Panel>
      );

    case 'confirm_handover':
      return (
        <Panel tone="amber" icon={HandIcon} title="Meet up and hand it over">
          <p className="mt-1 text-ink-soft">
            {isLender
              ? `Give ${request.item.title} to ${request.borrower.name}.`
              : `Collect ${request.item.title} from ${request.lender.name}.`}{' '}
            Confirm only once it has really changed hands. Both of you need to confirm.
          </p>
          <WhoConfirmed request={request} step="handover" />
          <StepButton label="Confirm handover" pendingLabel="Confirming…" mutation={handover} />
        </Panel>
      );

    case 'waiting_handover':
      return (
        <Panel icon={ClockIcon} title={`Waiting for ${other.name} to confirm`}>
          <p className="mt-1 text-ink-soft">You have confirmed the handover. It is complete as soon as {other.name} does the same.</p>
          <WhoConfirmed request={request} step="handover" />
        </Panel>
      );

    case 'on_loan':
      return (
        <Panel icon={HandIcon} title={`On loan to ${request.borrower.name}`}>
          <p className="mt-1 text-ink-soft">
            Due back by {formatDate(request.endDate)}. {request.borrower.name} will tell you when it is returned, and you confirm you have it.
          </p>
        </Panel>
      );

    case 'initiate_return':
      return (
        <Panel tone="amber" icon={HandIcon} title="Given it back?">
          <p className="mt-1 text-ink-soft">
            Due back by {formatDate(request.endDate)}. Tell {request.lender.name} it is returned so they can confirm they have it.
          </p>
          <StepButton label="I've returned it" pendingLabel="Sending…" mutation={startReturn} />
        </Panel>
      );

    case 'waiting_return':
      return (
        <Panel icon={ClockIcon} title={`Waiting for ${request.lender.name} to confirm`}>
          <p className="mt-1 text-ink-soft">You said it is back. The loan is complete as soon as {request.lender.name} confirms.</p>
          <WhoConfirmed request={request} step="return" />
        </Panel>
      );

    case 'confirm_return':
      return (
        <Panel tone="amber" icon={HandIcon} title={`${request.borrower.name} says it is back`}>
          <p className="mt-1 text-ink-soft">Check you have {request.item.title} again, then confirm to finish the loan.</p>
          <WhoConfirmed request={request} step="return" />
          <StepButton label="Confirm return" pendingLabel="Confirming…" mutation={confirmReturn} />
        </Panel>
      );

    default:
      break;
  }

  if (request.status === 'completed') {
    return (
      <Panel tone="sage" icon={TrophyIcon} title="Loan complete">
        <p className="mt-1 text-forest">
          {request.item.title} is back with {request.lender.name}. Thank you for keeping the loop going.
        </p>
      </Panel>
    );
  }

  if (request.status === 'rejected' || request.status === 'cancelled') {
    return (
      <Panel icon={ClockIcon} title={request.status === 'rejected' ? 'This request was declined' : 'This request was cancelled'}>
        <p className="mt-1 text-ink-soft">The dates were never reserved, so nothing else is needed.</p>
        <Link to="/match" className={`${btn('primary', 'sm')} mt-5`}>
          Find something else
        </Link>
      </Panel>
    );
  }

  return null;
}
