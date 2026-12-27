import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { approvedRequest, dayISO, HEADERS, newListing, newStudent } from './helpers.js';
import { startTestApp } from './setup.js';

describe('Explore date filter', () => {
  let testApp;

  beforeAll(async () => {
    testApp = await startTestApp({ RATE_LIMIT_SCALE: '1000' });
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  const explore = (who, query) => who.agent.get(`/api/v1/items?${new URLSearchParams(query)}`);
  const titles = (response) => response.body.data.items.map((item) => item.title);

  async function bookedItem(word) {
    const lender = await newStudent(testApp);
    const borrower = await newStudent(testApp);
    const seeker = await newStudent(testApp);
    const booked = await newListing(lender, `${word} Booked`);
    const free = await newListing(lender, `${word} Free`);
    await approvedRequest(lender, borrower, booked.id, 10, 14);
    return { lender, borrower, seeker, booked, free, word };
  }

  it('leaves out items booked for any of the dates, and keeps the rest', async () => {
    const { seeker, word } = await bookedItem('Zebrafish');

    const response = await explore(seeker, { search: word, startDate: dayISO(12), endDate: dayISO(16) });

    expect(response.status).toBe(200);
    expect(titles(response)).toEqual([`${word} Free`]);
  });

  it('shows everything when no dates are given', async () => {
    const { seeker, word } = await bookedItem('Kingfisher');

    const response = await explore(seeker, { search: word });
    expect(titles(response).sort()).toEqual([`${word} Booked`, `${word} Free`]);
  });

  it('uses half-open dates: a booking that ends the day yours starts does not block it', async () => {
    const { seeker, word } = await bookedItem('Marmoset');

    const after = await explore(seeker, { search: word, startDate: dayISO(14), endDate: dayISO(16) });
    const before = await explore(seeker, { search: word, startDate: dayISO(8), endDate: dayISO(10) });
    const overlapping = await explore(seeker, { search: word, startDate: dayISO(13), endDate: dayISO(15) });

    expect(titles(after)).toContain(`${word} Booked`);
    expect(titles(before)).toContain(`${word} Booked`);
    expect(titles(overlapping)).not.toContain(`${word} Booked`);
  });

  it('does not treat a pending request as a booking', async () => {
    const lender = await newStudent(testApp);
    const asker = await newStudent(testApp);
    const seeker = await newStudent(testApp);
    const item = await newListing(lender, 'Capybara Pending');
    await asker.agent.post('/api/v1/requests').set(HEADERS).send({ itemId: item.id, startDate: dayISO(10), endDate: dayISO(12) });

    const response = await explore(seeker, { search: 'Capybara', startDate: dayISO(10), endDate: dayISO(12) });
    expect(titles(response)).toContain('Capybara Pending');
  });

  it('counts and paginates only the items that are free', async () => {
    const lender = await newStudent(testApp);
    const borrower = await newStudent(testApp);
    const seeker = await newStudent(testApp);
    const word = 'Wombat';
    const booked = await newListing(lender, `${word} Booked`);
    for (const index of [1, 2, 3]) await newListing(lender, `${word} Free ${index}`);
    await approvedRequest(lender, borrower, booked.id, 10, 14);

    const first = await explore(seeker, { search: word, startDate: dayISO(11), endDate: dayISO(13), limit: '2' });
    const second = await explore(seeker, { search: word, startDate: dayISO(11), endDate: dayISO(13), limit: '2', page: '2' });

    expect(first.body.data).toMatchObject({ total: 3, totalPages: 2 });
    expect(titles(first)).toHaveLength(2);
    expect(titles(second)).toHaveLength(1);
    expect([...titles(first), ...titles(second)]).not.toContain(`${word} Booked`);
  });

  it('can be combined with the category filter', async () => {
    const { seeker, word } = await bookedItem('Narwhal');
    const response = await explore(seeker, { search: word, category: 'Study Equipment', startDate: dayISO(12), endDate: dayISO(16) });
    expect(titles(response)).toEqual([`${word} Free`]);
  });

  it.each([
    ['only a start date', { startDate: dayISO(10) }, 'endDate'],
    ['only an end date', { endDate: dayISO(12) }, 'endDate'],
    ['an end date that is not after the start', { startDate: dayISO(12), endDate: dayISO(12) }, 'endDate'],
    ['a start date in the past', { startDate: dayISO(-2), endDate: dayISO(3) }, 'startDate'],
    ['a badly formatted date', { startDate: '10/01/2027', endDate: dayISO(12) }, 'startDate'],
    ['a date that does not exist', { startDate: '2026-02-30', endDate: dayISO(12) }, 'startDate'],
  ])('rejects %s, naming the field', async (label, query, field) => {
    const seeker = await newStudent(testApp);
    const response = await explore(seeker, query);

    expect(response.status).toBe(400);
    expect(response.body.errors.map((error) => error.field)).toContain(field);
  });
});
