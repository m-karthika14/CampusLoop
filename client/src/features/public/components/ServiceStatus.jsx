import { useQuery } from '@tanstack/react-query';

import { getHealth } from '../health.api.js';

const pill = 'inline-flex items-center gap-2.5 rounded-full border border-forest/15 bg-white/70 px-4 py-2 text-sm font-semibold text-forest';

export function ServiceStatus() {
  const { isPending, isError, refetch } = useQuery({ queryKey: ['health'], queryFn: getHealth });

  if (isPending) {
    return (
      <p role="status" className={pill}>
        <span aria-hidden="true" className="h-2.5 w-2.5 animate-pulse-soft rounded-full bg-amber-accent" />
        Checking the service…
      </p>
    );
  }

  if (isError) {
    return (
      <div role="alert" className={`${pill} border-clay/30 text-clay`}>
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-clay" />
        CampusLoop is unavailable right now.
        <button type="button" onClick={() => refetch()} className="font-bold underline underline-offset-4">
          Try again
        </button>
      </div>
    );
  }

  return (
    <p role="status" className={pill}>
      <span aria-hidden="true" className="h-2.5 w-2.5 animate-pulse-soft rounded-full bg-moss" />
      The service is online.
    </p>
  );
}
