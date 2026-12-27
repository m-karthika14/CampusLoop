const SORTS = {
  newest: { createdAt: -1 },
  title: { title: 1 },
};

/** Explore shows only active, non-deleted items; query params were already allowlisted by Zod. */
export function buildExploreQuery({ search, category, condition, sort }, { excludeIds = [] } = {}) {
  const filter = { status: 'active', deletedAt: null };
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (search) filter.$text = { $search: search };
  if (excludeIds.length > 0) filter._id = { $nin: excludeIds };

  const useRelevance = Boolean(search) && !sort;
  return {
    filter,
    sort: useRelevance ? { score: { $meta: 'textScore' } } : (SORTS[sort] ?? SORTS.newest),
    projection: useRelevance ? { score: { $meta: 'textScore' } } : undefined,
  };
}
