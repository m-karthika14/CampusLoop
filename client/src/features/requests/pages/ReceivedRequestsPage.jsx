import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { Em, PageHeader } from '../../../components/ui/PageHeader.jsx';
import { Skeleton } from '../../../components/ui/Skeleton.jsx';
import { RequestCard } from '../components/RequestCard.jsx';
import { RequestsSubNav } from '../components/RequestsSubNav.jsx';
import { useDecideRequest, useReceivedRequests } from '../requests.hooks.js';

function DecisionButtons({ requestId }) {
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

export function ReceivedRequestsPage() {
  const { data: requests, isPending, isError, refetch } = useReceivedRequests();

  return (
    <>
      <PageHeader
        eyebrow="Requests"
        title={
          <>
            Asked of <Em>you.</Em>
          </>
        }
        description="Students who want to borrow your items. Approve to lock in the dates."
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
        {requests && requests.length === 0 && <EmptyState>No one has requested your items yet.</EmptyState>}
        {requests && requests.length > 0 && (
          <ul className="space-y-4">
            {requests.map((req, index) => (
              <RequestCard key={req.id} request={req} index={index} counterpartLabel="Borrower" counterpart={req.borrower}>
                {req.status === 'pending' && <DecisionButtons requestId={req.id} />}
              </RequestCard>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
