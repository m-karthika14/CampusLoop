import { useQuery } from '@tanstack/react-query';

import { getHealth } from '../health.api.js';

export function ServiceStatus() {
  const { isPending, isError, refetch } = useQuery({ queryKey: ['health'], queryFn: getHealth });

  if (isPending) {
    return (
      <p role="status" className="mt-8">
        Checking the service…
      </p>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="mt-8">
        <p>CampusLoop is unavailable right now.</p>
        <button type="button" onClick={() => refetch()} className="mt-2 rounded bg-forest px-3 py-1 text-cream">
          Try again
        </button>
      </div>
    );
  }

  return (
    <p role="status" className="mt-8">
      The service is online.
    </p>
  );
}
