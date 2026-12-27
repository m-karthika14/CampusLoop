import { toItemSummary } from '../items/item.dto.js';

/** One ranked result. Only what a student needs: no raw sub-scores or internal weights. */
export function toMatch(result, matchType) {
  return {
    itemId: String(result.item._id),
    score: result.score,
    matchType,
    matchReasons: result.reasons,
    item: toItemSummary(result.item),
  };
}
