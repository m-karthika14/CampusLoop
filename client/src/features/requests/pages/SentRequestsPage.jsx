import { Link } from 'react-router-dom';

import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { Em, PageHeader } from '../../../components/ui/PageHeader.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { RequestCard } from '../components/RequestCard.jsx';
import { RequestsSubNav } from '../components/RequestsSubNav.jsx';
import { useCancelRequest, useSentRequests } from '../requests.hooks.js';

function CancelButton({ requestId }) {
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

export function SentRequestsPage() {
  const { data: requests, isPending, isError, refetch } = useSentRequests();

  return (
    <>
      <PageHeader
        eyebrow="Requests"
        title={
          <>
            Asked <Em>by you.</Em>
          </>
        }
        description="The items you have asked to borrow, and where each request stands."
        size="md"
      />
      <RequestsSubNav />
      <div className="mt-8">
        {isPending && (
          <div role="status" aria-label="Loading requests" className="space-y-4">
            {[0, 1].map((row) => (
              <Skeleton key={row} className="h-40 rounded-3xl" />
            ))}
          </div>
        )}
        {isError && <ErrorState message="We could not load your requests." onRetry={refetch} />}
        {requests && requests.length === 0 && (
          <EmptyState
            action={
              <Link to="/match" className={btn('primary')}>
                Find something to borrow
              </Link>
            }
          >
            You have not requested to borrow anything yet.
          </EmptyState>
        )}
        {requests && requests.length > 0 && (
          <ul className="space-y-4">
            {requests.map((req, index) => (
              <RequestCard key={req.id} request={req} index={index} counterpartLabel="Lender" counterpart={req.lender}>
                {req.status === 'pending' && <CancelButton requestId={req.id} />}
              </RequestCard>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
