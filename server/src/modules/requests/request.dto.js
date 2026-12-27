function personSummary(user) {
  return { id: String(user._id ?? user), name: user.name };
}

function itemSummary(item) {
  return { id: String(item._id ?? item), title: item.title, imageUrl: item.imageUrl ?? null };
}

/** For both the borrower and the lender: the request is private to its two participants. */
export function toRequestSummary(request) {
  return {
    id: String(request._id),
    item: itemSummary(request.item),
    borrower: personSummary(request.borrower),
    lender: personSummary(request.lender),
    startDate: request.startDate.toISOString().slice(0, 10),
    endDate: request.endDate.toISOString().slice(0, 10),
    message: request.message ?? null,
    status: request.status,
    createdAt: request.createdAt,
  };
}
