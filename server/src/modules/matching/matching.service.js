import { MIN_REVIEWS_FOR_REPUTATION } from '../../constants/review.constants.js';
import { Item } from '../../models/Item.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { parseDateOnly, todayUTC } from '../../utils/dateRange.js';
import { findBookingStatuses } from '../requests/availability.service.js';
import { getRatingSummaries } from '../reviews/review.service.js';
import { RESULT_LIMITS } from './matching.config.js';
import { toMatch } from './matching.dto.js';
import { buildQueryProfile, compareResults, reputationPoints, scoreCandidate } from './matching.scorer.js';
import { getGroup } from './matching.synonyms.js';

const OWNER_PUBLIC_FIELDS = 'name';
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function invalid(field, message) {
  return new ApiError(400, message, { code: 'VALIDATION_ERROR', errors: [{ field, message }] });
}

/** A loose database pre-filter: the real judging happens in the scorer. */
function candidateFilter(profile, requesterId) {
  const stems = profile.tokens.map((token) => token.replace(/(y|e)$/, '')).filter((token) => token.length >= 3);
  const conceptTerms = [...profile.conceptIds, ...profile.relatedIds].flatMap((id) => getGroup(id).terms);
  const patterns = [...new Set([...stems, ...conceptTerms.map((term) => term.toLowerCase())])].map(escapeRegex);

  const relatedCategories = profile.relatedIds.map((id) => getGroup(id).category);
  const categories = [...new Set([profile.category, ...relatedCategories].filter(Boolean))];

  const or = [];
  if (patterns.length) {
    const regex = new RegExp(patterns.join('|'), 'i');
    or.push({ title: regex }, { description: regex });
  }
  if (categories.length) or.push({ category: { $in: categories } });

  return {
    status: 'active',
    deletedAt: null,
    owner: { $ne: requesterId },
    ...(or.length && { $or: or }),
  };
}

export async function searchMatches({ requester, query, startDate: startInput, endDate: endInput, category, now = new Date() }) {
  const startDate = parseDateOnly(startInput);
  const endDate = parseDateOnly(endInput);
  if (startDate >= endDate) throw invalid('endDate', 'The end date must be after the start date');
  if (startDate < todayUTC()) throw invalid('startDate', 'The start date cannot be in the past');

  const profile = buildQueryProfile(query, category);
  if (profile.tokens.length === 0) {
    throw invalid('query', 'Describe the item you need, for example “scientific calculator”');
  }

  const candidates = await Item.find(candidateFilter(profile, requester._id))
    .sort({ createdAt: -1, _id: -1 })
    .limit(RESULT_LIMITS.candidates)
    .populate('owner', OWNER_PUBLIC_FIELDS);

  // The same availability rules approval uses, applied to every candidate in one query.
  const { blocked, contested } = await findBookingStatuses({
    itemIds: candidates.map((item) => item._id),
    startDate,
    endDate,
  });

  const available = candidates.filter((item) => !blocked.has(String(item._id)));

  // A lender's rating counts only once enough real reviews back it; before that the signal is
  // left out entirely, so a new lender is never marked down for having no history.
  const ratings = await getRatingSummaries([...new Set(available.map((item) => String(item.owner._id)))]);

  const scored = available.map((item) => {
    const lenderRating = ratings.get(String(item.owner._id)) ?? null;
    const reputation = lenderRating && lenderRating.count >= MIN_REVIEWS_FOR_REPUTATION ? reputationPoints(lenderRating.average) : null;
    return { item, ...scoreCandidate({ profile, item, contested: contested.has(String(item._id)), now, reputation, lenderRating }) };
  });

  const exact = scored.filter((result) => result.isExact).sort(compareResults);
  // A category and nothing else is a weak reason: only offered when nothing matched better.
  const alternatives = scored
    .filter((result) => result.isAlternativeCandidate && (!result.categoryOnly || exact.length === 0))
    .sort(compareResults);

  const matches = exact.slice(0, RESULT_LIMITS.matches).map((result) => toMatch(result, 'exact'));
  const alternativeMatches = alternatives.slice(0, RESULT_LIMITS.alternatives).map((result) => toMatch(result, 'alternative'));

  let message = null;
  if (matches.length === 0 && alternativeMatches.length === 0) {
    message = 'Nothing is available for those dates. Try different dates, fewer words, or another category.';
  } else if (matches.length === 0) {
    message = 'No exact match is free for those dates, but these related items are.';
  }

  return {
    matches,
    alternatives: alternativeMatches,
    message,
    query: {
      query: query.trim(),
      startDate: startInput,
      endDate: endInput,
      category: category ?? null,
      understood: {
        keywords: profile.tokens.map((token) => profile.wordFor[token] ?? token),
        category: profile.category,
        kinds: profile.conceptIds.map((id) => getGroup(id).label),
      },
    },
  };
}
