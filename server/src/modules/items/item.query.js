const SORTS = {
  newest: { createdAt: -1 },
  title: { title: 1 },
};

/** Explore shows only active, non-deleted items; query params were already allowlisted by Zod. */
export function buildExploreQuery({ search, category, condition, sort }) {
  const filter = { status: 'active', deletedAt: null };
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (search) filter.$text = { $search: search };

  const useRelevance = Boolean(search) && !sort;
  return {
    filter,
    sort: useRelevance ? { score: { $meta: 'textScore' } } : (SORTS[sort] ?? SORTS.newest),
    projection: useRelevance ? { score: { $meta: 'textScore' } } : undefined,
  };
}
