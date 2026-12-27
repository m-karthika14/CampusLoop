export const ITEM_CATEGORIES = [
  'Books',
  'Electronics',
  'Study Equipment',
  'Lab Equipment',
  'Sports',
  'Photography',
  'Event Equipment',
  'Other',
];

export const ITEM_CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

// 'deleted' is not a status: a deleted item is marked by deletedAt instead, so its
// history (past requests, reviews) can still reference a real document.
export const ITEM_STATUSES = ['active', 'inactive'];
