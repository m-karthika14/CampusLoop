import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { RequestCard } from '../components/RequestCard.jsx';
import { RequestsSubNav } from '../components/RequestsSubNav.jsx';
import { useDecideRequest, useReceivedRequests } from '../requests.hooks.js';

function DecisionButtons({ requestId }) {
  const decide = useDecideRequest(requestId);

  return (
    <>
      <button
        type="button"
        onClick={() => decide.mutate('approved')}
        disabled={decide.isPending}
        className="rounded bg-forest px-3 py-1 text-sm text-cream disabled:opacity-60"
      >
        Approve
      </button>
      <button
        type="button"
        onClick={() => decide.mutate('rejected')}
        disabled={decide.isPending}
        className="rounded border border-red-700 px-3 py-1 text-sm text-red-700 disabled:opacity-60"
      >
        Reject
      </button>
      {decide.isError && <p role="alert" className="text-sm text-red-800">{decide.error.message}</p>}
    </>
  );
}

export function ReceivedRequestsPage() {
  const { data: requests, isPending, isError, refetch } = useReceivedRequests();

  return (
    <>
      <h1 className="text-2xl font-bold text-forest">Requests for your items</h1>
      <RequestsSubNav />
      <div className="mt-4">
        {isPending && <p role="status">Loading requests…</p>}
        {isError && <ErrorState message="We could not load your requests." onRetry={refetch} />}
        {requests && requests.length === 0 && <EmptyState>No one has requested your items yet.</EmptyState>}
        {requests && requests.length > 0 && (
          <ul className="space-y-3">
            {requests.map((req) => (
              <RequestCard key={req.id} request={req} counterpartLabel="Borrower" counterpartName={req.borrower.name}>
                {req.status === 'pending' && <DecisionButtons requestId={req.id} />}
              </RequestCard>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
