const STOP_WORDS = new Set([
  'a', 'an', 'the', 'i', 'me', 'my', 'we', 'our', 'you', 'your', 'it', 'is', 'are', 'was', 'be', 'to', 'of', 'in',
  'on', 'at', 'by', 'for', 'from', 'with', 'and', 'or', 'but', 'so', 'if', 'as', 'this', 'that', 'these', 'those',
  'need', 'needs', 'want', 'wants', 'looking', 'look', 'find', 'get', 'borrow', 'lend', 'rent', 'use', 'using',
  'have', 'has', 'can', 'could', 'would', 'should', 'will', 'please', 'any', 'some', 'something', 'someone', 'one',
  'until', 'till', 'during', 'weekend', 'week', 'day', 'days', 'today', 'tomorrow', 'tonight', 'next',
]);

/** Lowercases, strips accents and punctuation, and collapses whitespace. */
export function normalizeText(text) {
  return String(text ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * A deliberately small plural stemmer. It only has to be consistent: the query and the
 * listings go through the same function, so "calculators" and "calculator" meet.
 */
export function stem(word) {
  if (word.length <= 3) return word;
  if (word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (/(sses|shes|ches|xes|zes|ses)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

/** Normalized, stop words removed, stemmed. Keeps numbers ("fx991") and drops one-letter noise. */
export function tokenize(text) {
  return normalizeText(text)
    .split(' ')
    .filter((word) => word && !STOP_WORDS.has(word))
    .map(stem)
    .filter((token) => token.length >= 2 || /\d/.test(token));
}

/** Pairs each stemmed token with the word the student typed, so reasons can quote their own words. */
export function tokenizeWithWords(text) {
  return normalizeText(text)
    .split(' ')
    .filter((word) => word && !STOP_WORDS.has(word))
    .map((word) => ({ token: stem(word), word }))
    .filter(({ token }) => token.length >= 2 || /\d/.test(token));
}
