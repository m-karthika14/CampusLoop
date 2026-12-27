import {
  AVAILABILITY_POINTS,
  COMPONENT_MAX,
  DAY_MS,
  FRESHNESS_TIERS,
  RELEVANCE_POINTS,
} from './matching.config.js';
import { tokenize, tokenizeWithWords } from './matching.normalizer.js';
import { findConcepts, getGroup } from './matching.synonyms.js';

const unique = (values) => [...new Set(values)];

/** Everything the matcher needs to know about the request, worked out once. */
export function buildQueryProfile(queryText, explicitCategory) {
  const pairs = tokenizeWithWords(queryText);
  const tokens = unique(pairs.map((pair) => pair.token));
  const wordFor = Object.fromEntries(pairs.map((pair) => [pair.token, pair.word]));
  const concepts = findConcepts(queryText);

  // The category the query is "about" when the student did not choose one: the kind of
  // thing matched most often, ties going to the dictionary's own order (stable, not random).
  const tally = new Map();
  for (const { id } of concepts) tally.set(getGroup(id).category, (tally.get(getGroup(id).category) ?? 0) + 1);
  const inferredCategory = [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const conceptIds = concepts.map((concept) => concept.id);
  const relatedIds = unique(conceptIds.flatMap((id) => getGroup(id).related)).filter((id) => !conceptIds.includes(id));

  return {
    tokens,
    wordFor,
    phrase: tokenize(queryText).join(' '),
    conceptIds,
    relatedIds,
    category: explicitCategory ?? inferredCategory,
    categoryIsExplicit: Boolean(explicitCategory),
  };
}

/** 1 star earns nothing, 5 stars earn the full reputation budget. Only called with enough reviews. */
export function reputationPoints(average) {
  return ((average - 1) / 4) * COMPONENT_MAX.reputation;
}

function freshnessPoints(createdAt, now) {
  const ageDays = (now - new Date(createdAt)) / DAY_MS;
  return FRESHNESS_TIERS.find((tier) => ageDays <= tier.maxAgeDays)?.points ?? 0;
}

const quote = (words) => `“${words.join(' ')}”`;

/**
 * Pure and deterministic: the same query profile, listing and clock always give the same
 * answer. Returns the 0-100 score, whether the listing is an exact match, whether it is
 * worth showing as an alternative, and the plain-language reasons.
 */
export function scoreCandidate({ profile, item, contested = false, now, reputation = null, lenderRating = null, location = null }) {
  const titleTokens = new Set(tokenize(item.title));
  const descriptionTokens = new Set(tokenize(item.description));
  const titlePhrase = tokenize(item.title).join(' ');

  const inTitle = profile.tokens.filter((token) => titleTokens.has(token));
  const inDescriptionOnly = profile.tokens.filter((token) => !titleTokens.has(token) && descriptionTokens.has(token));
  const covered = inTitle.length + inDescriptionOnly.length;
  const total = profile.tokens.length || 1;

  const titleConcepts = findConcepts(item.title);
  const descriptionConcepts = findConcepts(item.description);
  const titleConceptHit = titleConcepts.find((concept) => profile.conceptIds.includes(concept.id));
  const descriptionConceptHit = descriptionConcepts.find((concept) => profile.conceptIds.includes(concept.id));
  const relatedHit = [...titleConcepts, ...descriptionConcepts].find((concept) => profile.relatedIds.includes(concept.id));

  const phraseHit = Boolean(profile.phrase) && ` ${titlePhrase} `.includes(` ${profile.phrase} `);
  const categoryHit = Boolean(profile.category) && item.category === profile.category;

  let relevance = 0;
  relevance += RELEVANCE_POINTS.titleWords * (inTitle.length / total);
  if (phraseHit) relevance += RELEVANCE_POINTS.titlePhrase;
  relevance += RELEVANCE_POINTS.descriptionWords * (inDescriptionOnly.length / total);
  if (titleConceptHit) relevance += RELEVANCE_POINTS.synonym;
  else if (descriptionConceptHit) relevance += RELEVANCE_POINTS.synonym / 2;
  if (categoryHit) relevance += RELEVANCE_POINTS.category;

  const availability = contested ? AVAILABILITY_POINTS.contested : AVAILABILITY_POINTS.open;
  const freshness = freshnessPoints(item.createdAt, now);

  let earned = relevance + availability + freshness;
  let possible = COMPONENT_MAX.relevance + COMPONENT_MAX.availability + COMPONENT_MAX.freshness;
  // Only counted when real data exists: a lender with no reviews is not penalised.
  if (reputation !== null) {
    earned += reputation;
    possible += COMPONENT_MAX.reputation;
  }
  if (location !== null) {
    earned += location;
    possible += COMPONENT_MAX.location;
  }
  const rawScore = (earned / possible) * 100;
  const score = Math.round(rawScore);

  const categoryOk = !profile.categoryIsExplicit || item.category === profile.category;
  const wordsFor = (tokens) => tokens.map((token) => profile.wordFor[token] ?? token);
  const isExact = categoryOk && profile.tokens.length > 0 && (covered === profile.tokens.length || Boolean(titleConceptHit));
  const hasSignal = covered > 0 || Boolean(titleConceptHit || descriptionConceptHit || relatedHit);
  const categoryOnly = !hasSignal && categoryHit;

  const reasons = [];
  if (phraseHit && profile.tokens.length > 1) reasons.push(`Title matches ${quote(wordsFor(inTitle))} exactly`);
  else if (inTitle.length) reasons.push(`Title matches ${quote(wordsFor(inTitle))}`);
  // Explain a synonym whenever the title got there by a different word than the one typed.
  if (titleConceptHit && !profile.tokens.includes(titleConceptHit.term)) {
    reasons.push(`Title says “${titleConceptHit.term}”, a type of ${getGroup(titleConceptHit.id).label}`);
  }
  if (inDescriptionOnly.length) reasons.push(`Description mentions ${quote(wordsFor(inDescriptionOnly))}`);
  if (!inTitle.length && !inDescriptionOnly.length && descriptionConceptHit && !titleConceptHit) {
    reasons.push(`Description mentions a ${getGroup(descriptionConceptHit.id).label}`);
  }
  if (!isExact && relatedHit) {
    reasons.push(`A ${getGroup(relatedHit.id).label} often goes with a ${getGroup(profile.conceptIds.find((id) => getGroup(id).related.includes(relatedHit.id)) ?? profile.conceptIds[0]).label}`);
  }
  if (categoryHit) {
    reasons.push(profile.categoryIsExplicit ? `In the ${item.category} category you chose` : `In the ${item.category} category`);
  }
  if (!isExact && profile.categoryIsExplicit && item.category !== profile.category && hasSignal) {
    reasons.push(`Outside the ${profile.category} category you chose`);
  }
  reasons.push('Available for the requested dates');
  if (!contested) reasons.push('No one else has asked for these dates');
  if (reputation !== null && lenderRating?.average >= 4) {
    reasons.push(`Lender is rated ${lenderRating.average} from ${lenderRating.count} reviews`);
  }
  if (freshness >= 5) reasons.push('Listed in the last week');

  return {
    score,
    // Unrounded, used only for ordering: two lenders that both show "93" can still be told apart.
    rawScore,
    isExact,
    isAlternativeCandidate: !isExact && (hasSignal || categoryOnly),
    categoryOnly,
    relevance: Math.round(relevance),
    reasons: unique(reasons),
  };
}

/** Best score first; then the newer listing; then id, so equal scores never reorder between calls. */
export function compareResults(a, b) {
  return (
    b.rawScore - a.rawScore ||
    b.relevance - a.relevance ||
    new Date(b.item.createdAt) - new Date(a.item.createdAt) ||
    String(a.item._id).localeCompare(String(b.item._id))
  );
}
