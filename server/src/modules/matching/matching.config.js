/**
 * Every tunable number for Smart Match lives here, so ranking can be reviewed and tested in
 * one place. Relevance, availability and freshness are always scored. Location and
 * reputation are part of the plan's 100 points but only count once the data behind them
 * exists (no coarse location is stored yet, and reviews arrive in a later phase): a missing
 * signal is left out of the maths, never scored as zero or invented.
 */
export const COMPONENT_MAX = {
  relevance: 50,
  availability: 25,
  location: 10,
  reputation: 10,
  freshness: 5,
};

/** How the 50 relevance points are earned. Must add up to COMPONENT_MAX.relevance. */
export const RELEVANCE_POINTS = {
  titleWords: 24,
  titlePhrase: 6,
  descriptionWords: 6,
  synonym: 8,
  category: 6,
};

export const AVAILABILITY_POINTS = {
  // Free for the dates and nobody else has asked for them.
  open: 25,
  // Free for the dates, but another student's pending request is also waiting on them.
  contested: 18,
};

/** Newest tier whose maxAgeDays still covers the listing wins. */
export const FRESHNESS_TIERS = [
  { maxAgeDays: 7, points: 5 },
  { maxAgeDays: 30, points: 3 },
  { maxAgeDays: 90, points: 1 },
];

export const RESULT_LIMITS = {
  matches: 10,
  alternatives: 6,
  // How many listings are pulled from the database to be scored in memory.
  candidates: 300,
};

export const DAY_MS = 24 * 60 * 60 * 1000;
