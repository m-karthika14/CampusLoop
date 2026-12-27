import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Item } from '../models/Item.model.js';
import { startTestApp } from './setup.js';

const HEADERS = { 'X-Requested-With': 'campusloop' };

function dayISO(offset) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

const WINDOW = { startDate: dayISO(10), endDate: dayISO(12) };

async function student(testApp, overrides = {}) {
  const agent = request.agent(testApp.app);
  const response = await agent
    .post('/api/v1/auth/register')
    .set(HEADERS)
    .send({
      name: 'Match Student',
      email: `student-${Math.random().toString(36).slice(2)}@example.edu`,
      password: 'Passw0rd-long',
      college: 'Example College',
      ...overrides,
    });
  return { agent, id: response.body.data.user.id };
}

async function list(lender, overrides = {}) {
  const response = await lender.agent
    .post('/api/v1/items')
    .set(HEADERS)
    .send({
      title: 'Scientific Calculator',
      description: 'A reliable scientific calculator, barely used this semester.',
      category: 'Study Equipment',
      condition: 'Good',
      availabilityNote: 'Weekdays after 4pm.',
      ...overrides,
    });
  return response.body.data.item;
}

const search = (who, body) => who.agent.post('/api/v1/matching/search').set(HEADERS).send({ ...WINDOW, ...body });
const titles = (results) => results.map((match) => match.item.title);

async function book(lender, borrower, itemId, startDate, endDate, decision = 'approved') {
  const created = await borrower.agent.post('/api/v1/requests').set(HEADERS).send({ itemId, startDate, endDate });
  expect(created.status).toBe(201);
  if (decision) {
    const decided = await lender.agent
      .patch(`/api/v1/requests/${created.body.data.request.id}/decision`)
      .set(HEADERS)
      .send({ decision });
    expect(decided.status).toBe(200);
  }
  return created.body.data.request;
}

describe('Smart Borrow Match API', () => {
  let testApp;

  beforeAll(async () => {
    testApp = await startTestApp({ RATE_LIMIT_SCALE: '1000' });
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  describe('access and validation', () => {
    it('requires a session', async () => {
      const response = await request(testApp.app).post('/api/v1/matching/search').set(HEADERS).send({ query: 'calculator', ...WINDOW });
      expect(response.status).toBe(401);
    });

    it('requires the CSRF header', async () => {
      const seeker = await student(testApp);
      const response = await seeker.agent.post('/api/v1/matching/search').send({ query: 'calculator', ...WINDOW });
      expect(response.status).toBe(403);
    });

    it.each([
      ['no query', { query: undefined }],
      ['a one-letter query', { query: 'x' }],
      ['an over-long query', { query: 'a'.repeat(201) }],
      ['a missing start date', { startDate: undefined }],
      ['a badly formatted date', { startDate: '05/01/2026' }],
      ['a calendar date that does not exist', { startDate: '2026-02-30' }],
      ['an unknown category', { category: 'Vehicles' }],
      ['an unknown field', { limit: 500 }],
    ])('rejects %s', async (label, change) => {
      const seeker = await student(testApp);
      const response = await seeker.agent
        .post('/api/v1/matching/search')
        .set(HEADERS)
        .send({ query: 'calculator', ...WINDOW, ...change });
      expect(response.status).toBe(400);
    });

    it('rejects an end date that is not after the start date, and one in the past', async () => {
      const seeker = await student(testApp);
      const same = await search(seeker, { query: 'calculator', endDate: WINDOW.startDate });
      expect(same.status).toBe(400);
      expect(same.body.errors[0].field).toBe('endDate');

      const past = await search(seeker, { query: 'calculator', startDate: dayISO(-3), endDate: dayISO(2) });
      expect(past.status).toBe(400);
      expect(past.body.errors[0].field).toBe('startDate');
    });

    it('asks for a real description when the query is only filler words', async () => {
      const seeker = await student(testApp);
      const response = await search(seeker, { query: 'I need to borrow a' });
      expect(response.status).toBe(400);
      expect(response.body.errors[0].field).toBe('query');
    });
  });

  describe('matching', () => {
    it('ranks an exact title match first and explains why', async () => {
      const lender = await student(testApp);
      const seeker = await student(testApp);
      const exact = await list(lender, { title: 'Zorblax Telescope', description: 'Eight inch reflector for stargazing nights.', category: 'Other' });
      await list(lender, { title: 'Star Chart Poster', description: 'Helps you find Zorblax and other things.', category: 'Other' });

      const response = await search(seeker, { query: 'zorblax telescope' });

      expect(response.status).toBe(200);
      const [first] = response.body.data.matches;
      expect(first.itemId).toBe(exact.id);
      expect(first.matchType).toBe('exact');
      expect(first.score).toBeGreaterThan(0);
      expect(first.matchReasons).toContain('Available for the requested dates');
      expect(first.matchReasons.join(' ')).toMatch(/Title matches/);
    });

    it('finds listings through synonyms', async () => {
      const lender = await student(testApp);
      const seeker = await student(testApp);
      await list(lender, { title: 'Casio fx-991EX', description: 'Solar powered, great for exams.' });

      const response = await search(seeker, { query: 'calculator' });

      expect(titles(response.body.data.matches)).toContain('Casio fx-991EX');
      const match = response.body.data.matches.find((entry) => entry.item.title === 'Casio fx-991EX');
      expect(match.matchReasons.join(' ')).toContain('a type of calculator');
    });

    it('understands plurals and filler words in a natural request', async () => {
      const lender = await student(testApp);
      const seeker = await student(testApp);
      await list(lender, { title: 'Quasar Badminton Racket', description: 'Lightweight carbon frame.', category: 'Sports' });

      const response = await search(seeker, { query: 'I need to borrow some badminton rackets please' });

      expect(titles(response.body.data.matches)).toContain('Quasar Badminton Racket');
      expect(response.body.data.query.understood.category).toBe('Sports');
    });

    it('excludes the searcher’s own listings', async () => {
      const lender = await student(testApp);
      await list(lender, { title: 'Hexagon Own Calculator' });

      const response = await search(lender, { query: 'hexagon calculator' });

      expect(titles([...response.body.data.matches, ...response.body.data.alternatives])).not.toContain('Hexagon Own Calculator');
    });

    it('excludes inactive and deleted listings', async () => {
      const lender = await student(testApp);
      const seeker = await student(testApp);
      const inactive = await list(lender, { title: 'Nimbus Inactive Calculator' });
      const deleted = await list(lender, { title: 'Nimbus Deleted Calculator' });
      await list(lender, { title: 'Nimbus Active Calculator' });
      await lender.agent.patch(`/api/v1/items/${inactive.id}/status`).set(HEADERS).send({ status: 'inactive' });
      await Item.updateOne({ _id: deleted.id }, { deletedAt: new Date() });

      const response = await search(seeker, { query: 'nimbus calculator' });
      const all = titles([...response.body.data.matches, ...response.body.data.alternatives]);

      expect(all).toContain('Nimbus Active Calculator');
      expect(all).not.toContain('Nimbus Inactive Calculator');
      expect(all).not.toContain('Nimbus Deleted Calculator');
    });
  });

  describe('availability', () => {
    it('excludes a listing with an approved booking that overlaps the dates', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const seeker = await student(testApp);
      const booked = await list(lender, { title: 'Vortex Booked Calculator' });
      await list(lender, { title: 'Vortex Free Calculator' });
      await book(lender, borrower, booked.id, dayISO(11), dayISO(13));

      const response = await search(seeker, { query: 'vortex calculator' });
      const all = titles([...response.body.data.matches, ...response.body.data.alternatives]);

      expect(all).toContain('Vortex Free Calculator');
      expect(all).not.toContain('Vortex Booked Calculator');
    });

    it('keeps a listing whose booking ends the day the search begins (half-open dates)', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const seeker = await student(testApp);
      const adjacent = await list(lender, { title: 'Prism Adjacent Calculator' });
      await book(lender, borrower, adjacent.id, dayISO(8), WINDOW.startDate);

      const response = await search(seeker, { query: 'prism calculator' });
      expect(titles(response.body.data.matches)).toContain('Prism Adjacent Calculator');
    });

    it('keeps a listing with only a pending request, but ranks it below an uncontested one', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const seeker = await student(testApp);
      const contested = await list(lender, { title: 'Ember Calculator Contested' });
      await list(lender, { title: 'Ember Calculator Quiet' });
      await book(lender, borrower, contested.id, WINDOW.startDate, WINDOW.endDate, null);

      const response = await search(seeker, { query: 'ember calculator' });
      const ranked = titles(response.body.data.matches);

      expect(ranked).toContain('Ember Calculator Contested');
      expect(ranked.indexOf('Ember Calculator Quiet')).toBeLessThan(ranked.indexOf('Ember Calculator Contested'));
    });

    it('excludes a listing that a rejected or cancelled request once held', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const seeker = await student(testApp);
      const freed = await list(lender, { title: 'Cobalt Freed Calculator' });
      await book(lender, borrower, freed.id, WINDOW.startDate, WINDOW.endDate, 'rejected');

      const response = await search(seeker, { query: 'cobalt calculator' });
      expect(titles(response.body.data.matches)).toContain('Cobalt Freed Calculator');
    });
  });

  describe('alternatives', () => {
    it('labels related items as alternatives when nothing exact is free', async () => {
      const lender = await student(testApp);
      const seeker = await student(testApp);
      await list(lender, { title: 'Aurora Carbon Tripod', description: 'Sturdy legs, quick release.', category: 'Photography' });

      const response = await search(seeker, { query: 'aurora camera' });
      const { matches, alternatives, message } = response.body.data;

      expect(matches).toHaveLength(0);
      const tripod = alternatives.find((entry) => entry.item.title === 'Aurora Carbon Tripod');
      expect(tripod.matchType).toBe('alternative');
      expect(tripod.matchReasons.join(' ')).toContain('often goes with');
      expect(message).toMatch(/No exact match/);
    });

    it('never offers an unavailable item as an alternative', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const seeker = await student(testApp);
      const tripod = await list(lender, { title: 'Borealis Carbon Tripod', category: 'Photography' });
      await book(lender, borrower, tripod.id, WINDOW.startDate, WINDOW.endDate);

      const response = await search(seeker, { query: 'borealis camera' });

      expect(titles(response.body.data.alternatives)).not.toContain('Borealis Carbon Tripod');
      expect(titles(response.body.data.matches)).not.toContain('Borealis Carbon Tripod');
    });

    it('returns a helpful empty result when nothing relates at all', async () => {
      const seeker = await student(testApp);
      const response = await search(seeker, { query: 'quixotic submarine periscope' });

      expect(response.status).toBe(200);
      expect(response.body.data.matches).toEqual([]);
      expect(response.body.data.alternatives).toEqual([]);
      expect(response.body.data.message).toMatch(/different dates|another category/);
    });

    it('does not pad exact results with weak same-category alternatives', async () => {
      const lender = await student(testApp);
      const seeker = await student(testApp);
      await list(lender, { title: 'Marlin Exact Calculator' });
      // Same category as a calculator, but nothing else in common: a weak reason on its own.
      await list(lender, { title: 'Highlighter Pens Marlinless', description: 'Yellow, pack of four.', category: 'Study Equipment' });

      const response = await search(seeker, { query: 'marlin calculator' });

      expect(titles(response.body.data.matches)).toContain('Marlin Exact Calculator');
      expect(titles(response.body.data.alternatives)).not.toContain('Highlighter Pens Marlinless');
    });

    it('treats a chosen category as a requirement for exact matches', async () => {
      const lender = await student(testApp);
      const seeker = await student(testApp);
      await list(lender, { title: 'Sparrow Camera Strap', description: 'Padded neck strap.', category: 'Other' });
      await list(lender, { title: 'Sparrow Camera Body', description: 'Sixteen megapixels.', category: 'Photography' });

      const response = await search(seeker, { query: 'sparrow camera', category: 'Photography' });
      const { matches, alternatives } = response.body.data;

      expect(titles(matches)).toEqual(['Sparrow Camera Body']);
      const strap = alternatives.find((entry) => entry.item.title === 'Sparrow Camera Strap');
      expect(strap.matchReasons).toContain('Outside the Photography category you chose');
    });
  });

  describe('determinism and privacy', () => {
    it('returns identical results, in identical order, for repeated searches', async () => {
      const lender = await student(testApp);
      const seeker = await student(testApp);
      for (let index = 0; index < 4; index += 1) await list(lender, { title: `Tundra Calculator ${index}` });

      const first = await search(seeker, { query: 'tundra calculator' });
      const second = await search(seeker, { query: 'tundra calculator' });

      expect(second.body.data).toEqual(first.body.data);
      const scores = first.body.data.matches.map((match) => match.score);
      expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    });

    it('shows only public lender details and no ranking internals', async () => {
      const lender = await student(testApp, { name: 'Public Lender' });
      const seeker = await student(testApp);
      await list(lender, { title: 'Glacier Calculator' });

      const response = await search(seeker, { query: 'glacier calculator' });
      const [match] = response.body.data.matches;

      expect(match.item.owner).toEqual({ id: lender.id, name: 'Public Lender' });
      expect(Object.keys(match).sort()).toEqual(['item', 'itemId', 'matchReasons', 'matchType', 'score']);
      expect(JSON.stringify(response.body)).not.toMatch(/@example\.edu|passwordHash|bookingLockTick/);
    });

    it('echoes back what it understood so the student can correct it', async () => {
      const seeker = await student(testApp);
      const response = await search(seeker, { query: 'DSLR camera' });

      expect(response.body.data.query).toMatchObject({
        query: 'DSLR camera',
        ...WINDOW,
        understood: { category: 'Photography', keywords: ['dslr', 'camera'] },
      });
    });
  });
});
