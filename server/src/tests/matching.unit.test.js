import { describe, expect, it } from 'vitest';

import { AVAILABILITY_POINTS, COMPONENT_MAX, FRESHNESS_TIERS, RELEVANCE_POINTS } from '../modules/matching/matching.config.js';
import { normalizeText, stem, tokenize } from '../modules/matching/matching.normalizer.js';
import { buildQueryProfile, compareResults, reputationPoints, scoreCandidate } from '../modules/matching/matching.scorer.js';
import { SYNONYM_GROUPS, findConcepts, getGroup } from '../modules/matching/matching.synonyms.js';

const NOW = new Date('2026-03-01T12:00:00Z');
const daysAgo = (days) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);

const item = (overrides = {}) => ({
  _id: 'a'.repeat(24),
  title: 'Scientific Calculator',
  description: 'A reliable calculator for exams.',
  category: 'Study Equipment',
  createdAt: daysAgo(2),
  ...overrides,
});

const score = (query, listing, options = {}) =>
  scoreCandidate({ profile: buildQueryProfile(query, options.category), item: listing, now: NOW, ...options });

describe('scoring configuration', () => {
  it('relevance points add up to the relevance budget', () => {
    const total = Object.values(RELEVANCE_POINTS).reduce((sum, points) => sum + points, 0);
    expect(total).toBe(COMPONENT_MAX.relevance);
  });

  it('component budgets add up to the plan’s 100 points', () => {
    expect(Object.values(COMPONENT_MAX).reduce((sum, points) => sum + points, 0)).toBe(100);
  });

  it('keeps availability and freshness within their budgets', () => {
    expect(Math.max(...Object.values(AVAILABILITY_POINTS))).toBe(COMPONENT_MAX.availability);
    expect(Math.max(...FRESHNESS_TIERS.map((tier) => tier.points))).toBe(COMPONENT_MAX.freshness);
  });
});

describe('text normalizer', () => {
  it('lowercases, strips punctuation and accents, and collapses whitespace', () => {
    expect(normalizeText('  Café-Ready,   DSLR!!  Camera?  ')).toBe('cafe ready dslr camera');
  });

  it('drops filler words but keeps the thing asked for', () => {
    expect(tokenize('I need to borrow a scientific calculator please')).toEqual(['scientific', 'calculator']);
  });

  it('treats plurals as the same word', () => {
    expect(tokenize('calculators')).toEqual(tokenize('calculator'));
    expect(stem('batteries')).toBe('battery');
    expect(stem('glasses')).toBe('glass');
    expect(stem('lenses')).toBe('lens');
  });

  it('keeps model numbers', () => {
    expect(tokenize('Casio fx-991 EX')).toContain('991');
  });

  it('copes with empty and non-string input', () => {
    expect(tokenize('')).toEqual([]);
    expect(tokenize(undefined)).toEqual([]);
    expect(tokenize('the a an')).toEqual([]);
  });
});

describe('synonym dictionary', () => {
  it('has unique group ids and every related id exists', () => {
    const ids = SYNONYM_GROUPS.map((group) => group.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const group of SYNONYM_GROUPS) {
      for (const related of group.related) expect(getGroup(related), `${group.id} → ${related}`).toBeDefined();
    }
  });

  it('uses only real item categories', () => {
    const categories = new Set(['Books', 'Electronics', 'Study Equipment', 'Lab Equipment', 'Sports', 'Photography', 'Event Equipment', 'Other']);
    for (const group of SYNONYM_GROUPS) expect(categories.has(group.category), group.id).toBe(true);
  });

  it('finds a kind of thing from a synonym', () => {
    expect(findConcepts('my old casio').map((concept) => concept.id)).toContain('calculator');
    expect(findConcepts('Canon DSLR body').map((concept) => concept.id)).toContain('camera');
  });

  it('matches multi-word terms and whole words only', () => {
    expect(findConcepts('Anker Power Bank 10000').map((concept) => concept.id)).toContain('charger');
    expect(findConcepts('spiral notebook').map((concept) => concept.id)).not.toContain('textbook');
  });
});

describe('query profile', () => {
  it('infers the category from what was asked for', () => {
    const profile = buildQueryProfile('need a dslr for the weekend', undefined);
    expect(profile.category).toBe('Photography');
    expect(profile.categoryIsExplicit).toBe(false);
  });

  it('prefers a category the student chose over an inferred one', () => {
    const profile = buildQueryProfile('dslr', 'Electronics');
    expect(profile.category).toBe('Electronics');
    expect(profile.categoryIsExplicit).toBe(true);
  });

  it('remembers the student’s own words for the reasons', () => {
    const profile = buildQueryProfile('Calculators', undefined);
    expect(profile.wordFor.calculator).toBe('calculators');
  });
});

describe('scoring a listing', () => {
  it('treats a title match as exact and quotes it back', () => {
    const result = score('scientific calculator', item());
    expect(result.isExact).toBe(true);
    expect(result.reasons).toContain('Title matches “scientific calculator” exactly');
    expect(result.reasons).toContain('Available for the requested dates');
  });

  it('ranks a title match above a description-only match', () => {
    const inTitle = score('tripod', item({ title: 'Carbon Tripod', description: 'Light and sturdy.', category: 'Photography' }));
    const inDescription = score('tripod', item({ title: 'Camera Bag', description: 'Fits a tripod on the side.', category: 'Photography' }));
    expect(inTitle.score).toBeGreaterThan(inDescription.score);
  });

  it('finds a listing through a synonym', () => {
    const result = score('calculator', item({ title: 'Casio fx-991', description: 'Great for exams.' }));
    expect(result.isExact).toBe(true);
    expect(result.reasons.join(' ')).toContain('a type of calculator');
  });

  it('still explains a synonym when another word in the query also matched the title', () => {
    const result = score('zorblax calculator', item({ title: 'Zorblax Casio fx-991', description: 'Great for exams.' }));
    expect(result.isExact).toBe(true);
    expect(result.reasons.join(' ')).toContain('Title says “casio”, a type of calculator');
  });

  it('does not call a literal match a synonym', () => {
    const result = score('calculator', item());
    expect(result.reasons.join(' ')).not.toContain('a type of');
  });

  it('is not exact for a related kind of thing, but offers it as an alternative', () => {
    const result = score('camera', item({ title: 'Carbon Tripod', description: 'Sturdy legs.', category: 'Photography' }));
    expect(result.isExact).toBe(false);
    expect(result.isAlternativeCandidate).toBe(true);
    expect(result.reasons.join(' ')).toContain('often goes with');
  });

  it('is not exact for a different kind of thing in the same lab category', () => {
    const result = score('lab coat', item({ title: 'Safety Goggles', description: 'Clear lenses.', category: 'Lab Equipment' }));
    expect(result.isExact).toBe(false);
  });

  it('does not make an exact match of a listing outside the category the student chose', () => {
    const result = score('camera', item({ title: 'Camera Strap', description: 'Padded.', category: 'Other' }), { category: 'Photography' });
    expect(result.isExact).toBe(false);
    expect(result.isAlternativeCandidate).toBe(true);
    expect(result.reasons).toContain('Outside the Photography category you chose');
  });

  it('ignores a listing with nothing in common', () => {
    const result = score('calculator', item({ title: 'Football', description: 'Size 5.', category: 'Sports' }));
    expect(result.isExact).toBe(false);
    expect(result.isAlternativeCandidate).toBe(false);
  });

  it('flags a category-only match so it can be held back when better results exist', () => {
    const result = score('calculator', item({ title: 'Protractor Set', description: 'Plastic.', category: 'Study Equipment' }));
    expect(result.isExact).toBe(false);
    expect(result.categoryOnly).toBe(false); // a protractor is a related kind, not just the same category
    const plain = score('calculator', item({ title: 'Highlighter Pens', description: 'Yellow.', category: 'Study Equipment' }));
    expect(plain.categoryOnly).toBe(true);
  });

  it('scores a contested listing lower than an open one, and says so only for the open one', () => {
    const open = score('calculator', item());
    const contested = score('calculator', item(), { contested: true });
    expect(open.score).toBeGreaterThan(contested.score);
    expect(open.reasons).toContain('No one else has asked for these dates');
    expect(contested.reasons).not.toContain('No one else has asked for these dates');
  });

  it('rewards fresher listings by tier', () => {
    const fresh = score('calculator', item({ createdAt: daysAgo(1) }));
    const month = score('calculator', item({ createdAt: daysAgo(20) }));
    const old = score('calculator', item({ createdAt: daysAgo(400) }));
    expect(fresh.score).toBeGreaterThan(month.score);
    expect(month.score).toBeGreaterThan(old.score);
  });

  it('does not penalise missing reputation or location data', () => {
    const without = score('calculator', item(), { reputation: null, location: null });
    // A lender with no reviews scores exactly like one nobody has rated: the signal is left out, not zeroed.
    expect(without.score).toBe(score('calculator', item()).score);
    // Real data changes the score only because it is real.
    const rated = score('calculator', item(), { reputation: COMPONENT_MAX.reputation });
    expect(rated.score).toBeGreaterThanOrEqual(without.score);
  });

  it('turns a lender’s average into reputation points, and only counts them when given', () => {
    expect(reputationPoints(5)).toBe(COMPONENT_MAX.reputation);
    expect(reputationPoints(1)).toBe(0);
    expect(reputationPoints(3)).toBe(COMPONENT_MAX.reputation / 2);

    const lenderRating = { average: 4.8, count: 6 };
    const rated = score('calculator', item(), { reputation: reputationPoints(4.8), lenderRating });
    expect(rated.reasons).toContain('Lender is rated 4.8 from 6 reviews');
    expect(score('calculator', item()).reasons.join(' ')).not.toContain('rated');
  });

  it('ranks a poorly rated lender below an unrated one, and a well rated one above', () => {
    const unrated = score('calculator', item());
    const poor = score('calculator', item(), { reputation: reputationPoints(1.5), lenderRating: { average: 1.5, count: 5 } });
    const good = score('calculator', item(), { reputation: reputationPoints(5), lenderRating: { average: 5, count: 5 } });

    expect(poor.rawScore).toBeLessThan(unrated.rawScore);
    expect(good.rawScore).toBeGreaterThan(unrated.rawScore);
  });

  it('keeps every score between 0 and 100', () => {
    for (const listing of [item(), item({ title: 'x', description: 'y', createdAt: daysAgo(900) })]) {
      const { score: value } = score('calculator', listing, { contested: true });
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });

  it('gives the same answer every time for the same input', () => {
    expect(score('scientific calculator', item())).toEqual(score('scientific calculator', item()));
  });
});

describe('ordering', () => {
  const result = (overrides) => {
    const entry = { score: 80, relevance: 30, item: { _id: 'b'.repeat(24), createdAt: daysAgo(5) }, ...overrides };
    return { rawScore: entry.score, ...entry };
  };

  it('orders by score, then relevance, then newest, then id', () => {
    const ordered = [
      result({ score: 70 }),
      result({ score: 90 }),
      result({ relevance: 40 }),
      result({ item: { _id: 'c'.repeat(24), createdAt: daysAgo(1) } }),
      result({ item: { _id: 'a'.repeat(24), createdAt: daysAgo(5) } }),
    ].sort(compareResults);

    expect(ordered.map((entry) => entry.score)).toEqual([90, 80, 80, 80, 70]);
    expect(ordered[1].relevance).toBe(40);
    expect(String(ordered[2].item._id)).toBe('c'.repeat(24));
    expect(String(ordered[3].item._id)).toBe('a'.repeat(24));
  });

  it('uses the unrounded score, so equal-looking scores keep their true order', () => {
    const better = result({ rawScore: 80.4, score: 80 });
    const worse = result({ rawScore: 79.6, score: 80, item: { _id: 'a'.repeat(24), createdAt: daysAgo(1) } });
    expect([worse, better].sort(compareResults)).toEqual([better, worse]);
  });

  it('is stable regardless of the order the database returned things in', () => {
    const entries = Array.from({ length: 6 }, (_, index) => result({ item: { _id: String(index).repeat(24), createdAt: daysAgo(3) } }));
    const forward = [...entries].sort(compareResults).map((entry) => entry.item._id);
    const backward = [...entries].reverse().sort(compareResults).map((entry) => entry.item._id);
    expect(forward).toEqual(backward);
  });
});
