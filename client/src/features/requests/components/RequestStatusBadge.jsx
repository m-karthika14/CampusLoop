const LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export function RequestStatusBadge({ status }) {
  return <span className="rounded border border-forest/40 px-2 py-0.5 text-sm">{LABELS[status] ?? status}</span>;
}
