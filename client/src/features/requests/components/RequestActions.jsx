import { btn } from '../../../components/ui/buttonStyles.js';
import { useCancelRequest, useDecideRequest } from '../requests.hooks.js';

/** Approve or reject: the same buttons wherever a lender decides, in a list or on the details page. */
export function DecisionButtons({ requestId }) {
  const decide = useDecideRequest(requestId);

  return (
    <>
      <button type="button" onClick={() => decide.mutate('approved')} disabled={decide.isPending} className={btn('primary', 'sm')}>
        Approve
      </button>
      <button type="button" onClick={() => decide.mutate('rejected')} disabled={decide.isPending} className={btn('danger', 'sm')}>
        Reject
      </button>
      {decide.isError && (
        <p role="alert" className="w-full text-sm font-medium text-clay">
          {decide.error.message}
        </p>
      )}
    </>
  );
}

export function CancelButton({ requestId }) {
  const cancel = useCancelRequest(requestId);

  return (
    <>
      <button type="button" onClick={() => cancel.mutate()} disabled={cancel.isPending} className={btn('secondary', 'sm')}>
        Cancel request
      </button>
      {cancel.isError && (
        <p role="alert" className="w-full text-sm font-medium text-clay">
          {cancel.error.message}
        </p>
      )}
    </>
  );
}
