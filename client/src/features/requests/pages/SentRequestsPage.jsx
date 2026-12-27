import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { ErrorState } from '../../../components/ui/ErrorState.jsx';
import { RequestCard } from '../components/RequestCard.jsx';
import { RequestsSubNav } from '../components/RequestsSubNav.jsx';
import { useCancelRequest, useSentRequests } from '../requests.hooks.js';

function CancelButton({ requestId }) {
  const cancel = useCancelRequest(requestId);

  return (
    <>
      <button
        type="button"
        onClick={() => cancel.mutate()}
        disabled={cancel.isPending}
        className="rounded border border-forest px-3 py-1 text-sm disabled:opacity-60"
      >
        Cancel request
      </button>
      {cancel.isError && <p role="alert" className="text-sm text-red-800">{cancel.error.message}</p>}
    </>
  );
}

export function SentRequestsPage() {
  const { data: requests, isPending, isError, refetch } = useSentRequests();

  return (
    <>
      <h1 className="text-2xl font-bold text-forest">Requests you've sent</h1>
      <RequestsSubNav />
      <div className="mt-4">
        {isPending && <p role="status">Loading requests…</p>}
        {isError && <ErrorState message="We could not load your requests." onRetry={refetch} />}
        {requests && requests.length === 0 && <EmptyState>You have not requested to borrow anything yet.</EmptyState>}
        {requests && requests.length > 0 && (
          <ul className="space-y-3">
            {requests.map((req) => (
              <RequestCard key={req.id} request={req} counterpartLabel="Lender" counterpartName={req.lender.name}>
                {req.status === 'pending' && <CancelButton requestId={req.id} />}
              </RequestCard>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
