import { formatDate } from '../../../utils/formatDate.js';
import { RequestStatusBadge } from './RequestStatusBadge.jsx';

export function RequestCard({ request, counterpartLabel, counterpartName, children }) {
  return (
    <li className="rounded border border-forest/20 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-forest">{request.item.title}</p>
        <RequestStatusBadge status={request.status} />
      </div>
      <p className="mt-1 text-sm">
        {formatDate(request.startDate)} – {formatDate(request.endDate)}
      </p>
      <p className="mt-1 text-sm text-forest/70">
        {counterpartLabel}: {counterpartName}
      </p>
      {request.message && <p className="mt-2 text-sm italic">"{request.message}"</p>}
      {children && <div className="mt-3 flex gap-2">{children}</div>}
    </li>
  );
}
