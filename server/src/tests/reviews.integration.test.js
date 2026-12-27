import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Notification } from '../models/Notification.model.js';
import { Review } from '../models/Review.model.js';
import {
  approvedRequest,
  completedLoan,
  dayISO,
  handover,
  HEADERS,
  newListing,
  newStudent,
  review,
} from './helpers.js';
import { startTestApp } from './setup.js';

describe('reviews and reputation', () => {
  let testApp;

  beforeAll(async () => {
    testApp = await startTestApp({ RATE_LIMIT_SCALE: '1000' });
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  async function finishedLoan() {
    const lender = await newStudent(testApp, { name: 'Lena Lender' });
    const borrower = await newStudent(testApp, { name: 'Bo Borrower' });
    const stranger = await newStudent(testApp, { name: 'Sam Stranger' });
    const item = await newListing(lender);
    const id = await completedLoan(lender, borrower, item.id, 10, 12);
    return { lender, borrower, stranger, item, id };
  }

  describe('who may review, and when', () => {
    it('requires a session and the CSRF header', async () => {
      const { id, borrower } = await finishedLoan();
      const body = { transactionId: id, rating: 5 };
      expect((await request(testApp.app).post('/api/v1/reviews').set(HEADERS).send(body)).status).toBe(401);
      expect((await borrower.agent.post('/api/v1/reviews').send(body)).status).toBe(403);
    });

    it('is only allowed once the loan is complete', async () => {
      const lender = await newStudent(testApp);
      const borrower = await newStudent(testApp);
      const item = await newListing(lender);
      const id = await approvedRequest(lender, borrower, item.id);

      for (const status of ['approved', 'handover_pending', 'borrowed', 'return_pending']) {
        if (status === 'handover_pending') await handover(lender, id);
        if (status === 'borrowed') await handover(borrower, id);
        if (status === 'return_pending') {
          await borrower.agent.post(`/api/v1/requests/${id}/return-initiation`).set(HEADERS);
        }
        const response = await review(borrower, { transactionId: id, rating: 5 });
        expect(response.status, status).toBe(409);
      }
      expect(await Review.countDocuments({ transaction: id })).toBe(0);
    });

    it('lets each participant review the other, once each', async () => {
      const { lender, borrower, id } = await finishedLoan();

      const byBorrower = await review(borrower, { transactionId: id, rating: 5, comment: 'Lovely, clear instructions.' });
      const byLender = await review(lender, { transactionId: id, rating: 4 });

      expect(byBorrower.status).toBe(201);
      expect(byBorrower.body.data.review).toMatchObject({
        rating: 5,
        comment: 'Lovely, clear instructions.',
        reviewer: { id: borrower.id, name: 'Bo Borrower' },
        reviewee: { id: lender.id, name: 'Lena Lender' },
      });
      expect(byLender.body.data.review.reviewee.id).toBe(borrower.id);
    });

    it('works out the reviewee from the transaction and refuses a body that names one', async () => {
      const { lender, borrower, stranger, id } = await finishedLoan();

      for (const extra of [{ reviewee: stranger.id }, { reviewer: lender.id }, { average: 5 }, { rating2: 1 }]) {
        const response = await review(borrower, { transactionId: id, rating: 5, ...extra });
        expect(response.status).toBe(400);
      }
      expect(await Review.countDocuments({ transaction: id })).toBe(0);
    });

    it('cannot be written by someone who was not part of the loan', async () => {
      const { stranger, id } = await finishedLoan();
      const response = await review(stranger, { transactionId: id, rating: 1, comment: 'Never met them.' });

      expect(response.status).toBe(404);
      expect(await Review.countDocuments({ transaction: id })).toBe(0);
    });

    it('rejects a second review of the same loan by the same person', async () => {
      const { borrower, id } = await finishedLoan();
      expect((await review(borrower, { transactionId: id, rating: 5 })).status).toBe(201);

      const again = await review(borrower, { transactionId: id, rating: 1, comment: 'Changed my mind.' });
      expect(again.status).toBe(409);
      expect(await Review.countDocuments({ transaction: id, reviewer: borrower.id })).toBe(1);
      expect((await Review.findOne({ transaction: id, reviewer: borrower.id })).rating).toBe(5);
    });

    it('holds even when two copies of the same review arrive at once', async () => {
      const { borrower, id } = await finishedLoan();
      const results = await Promise.all([1, 2, 3].map(() => review(borrower, { transactionId: id, rating: 4 })));

      expect(results.filter((response) => response.status === 201)).toHaveLength(1);
      expect(await Review.countDocuments({ transaction: id })).toBe(1);
    });

    it.each([
      ['no rating', { rating: undefined }],
      ['a rating of 0', { rating: 0 }],
      ['a rating of 6', { rating: 6 }],
      ['a fractional rating', { rating: 3.5 }],
      ['a rating sent as text', { rating: '5' }],
      ['an over-long comment', { comment: 'x'.repeat(501) }],
      ['no transaction', { transactionId: undefined }],
    ])('rejects %s', async (label, change) => {
      const { borrower, id } = await finishedLoan();
      const response = await review(borrower, { transactionId: id, rating: 5, ...change });
      expect(response.status).toBe(400);
    });

    it('treats an empty comment as no comment, and an unknown id as not found', async () => {
      const { borrower, id } = await finishedLoan();
      const created = await review(borrower, { transactionId: id, rating: 3, comment: '   ' });
      expect(created.body.data.review.comment).toBeNull();

      expect((await review(borrower, { transactionId: 'nope', rating: 3 })).status).toBe(404);
      expect((await review(borrower, { transactionId: '000000000000000000000000', rating: 3 })).status).toBe(404);
    });
  });

  describe('notifications', () => {
    it('tells the reviewed person, and only them, and names the stars but not the words', async () => {
      const { lender, borrower, id } = await finishedLoan();
      const created = await review(borrower, { transactionId: id, rating: 5, comment: 'private-feeling words' });

      const notes = await Notification.find({ type: 'review_received', resourceId: created.body.data.review.id });
      expect(notes).toHaveLength(1);
      expect(String(notes[0].recipient)).toBe(lender.id);
      expect(notes[0].message).toBe('Bo Borrower gave you 5 stars');
      expect(notes[0].message).not.toContain('private-feeling');
    });

    it('does not notify anyone when the review is refused', async () => {
      const { borrower, id } = await finishedLoan();
      await review(borrower, { transactionId: id, rating: 5 });
      await review(borrower, { transactionId: id, rating: 5 });
      await review(borrower, { transactionId: id, rating: 9 });

      expect(await Notification.countDocuments({ type: 'review_received' })).toBeGreaterThanOrEqual(1);
      const mine = await borrower.agent.get('/api/v1/notifications');
      expect(mine.body.data.notifications.filter((note) => note.type === 'review_received')).toHaveLength(0);
    });
  });

  describe('transaction details', () => {
    it('shows both reviews and whether you can still write yours', async () => {
      const { lender, borrower, id } = await finishedLoan();
      const detail = (who) => who.agent.get(`/api/v1/requests/${id}`).then((response) => response.body.data.request);

      expect(await detail(borrower)).toMatchObject({ status: 'completed', canReview: true, reviews: [] });

      await review(borrower, { transactionId: id, rating: 5 });
      const afterOwn = await detail(borrower);
      expect(afterOwn.canReview).toBe(false);
      expect(afterOwn.reviews).toHaveLength(1);
      expect((await detail(lender)).canReview).toBe(true);
    });

    it('does not offer a review before the loan is complete', async () => {
      const lender = await newStudent(testApp);
      const borrower = await newStudent(testApp);
      const item = await newListing(lender);
      const id = await approvedRequest(lender, borrower, item.id);

      const detail = await borrower.agent.get(`/api/v1/requests/${id}`);
      expect(detail.body.data.request.canReview).toBe(false);
    });
  });

  describe('reputation', () => {
    it('lists a student’s reviews newest first, with an average worked out from the real ones', async () => {
      const lender = await newStudent(testApp, { name: 'Rated Lender' });
      const viewer = await newStudent(testApp);
      const item = await newListing(lender, 'Rated Calculator');
      const ratings = [5, 4, 3];
      for (const [index, rating] of ratings.entries()) {
        const borrower = await newStudent(testApp, { name: `Borrower ${index + 1}` });
        const id = await completedLoan(lender, borrower, item.id, 10 + index * 10, 12 + index * 10);
        await review(borrower, { transactionId: id, rating, comment: `Review number ${index + 1}` });
      }

      const response = await viewer.agent.get(`/api/v1/students/${lender.id}/reviews`);

      expect(response.status).toBe(200);
      expect(response.body.data.rating).toEqual({ average: 4, count: 3 });
      expect(response.body.data.reviews.map((entry) => entry.comment)).toEqual(['Review number 3', 'Review number 2', 'Review number 1']);
      expect(response.body.data.reviews[0]).toMatchObject({ reviewer: { name: 'Borrower 3' }, item: { title: 'Rated Calculator' } });
      expect(JSON.stringify(response.body)).not.toMatch(/@example\.edu|passwordHash/);
    });

    it('paginates and caps the page size', async () => {
      const { lender, stranger } = await finishedLoan();
      const page = await stranger.agent.get(`/api/v1/students/${lender.id}/reviews?limit=1`);
      expect(page.body.data).toMatchObject({ limit: 1, page: 1 });
      expect((await stranger.agent.get(`/api/v1/students/${lender.id}/reviews?limit=500`)).status).toBe(400);
    });

    it('shows no average, rather than a made-up one, for someone with no reviews', async () => {
      const viewer = await newStudent(testApp);
      const fresh = await newStudent(testApp);
      const response = await viewer.agent.get(`/api/v1/students/${fresh.id}/reviews`);

      expect(response.body.data.rating).toEqual({ average: null, count: 0 });
      expect(response.body.data.reviews).toEqual([]);
    });

    it('needs a session and a real, active student', async () => {
      const { lender } = await finishedLoan();
      expect((await request(testApp.app).get(`/api/v1/students/${lender.id}/reviews`)).status).toBe(401);

      const viewer = await newStudent(testApp);
      expect((await viewer.agent.get('/api/v1/students/not-an-id/reviews')).status).toBe(404);
      expect((await viewer.agent.get('/api/v1/students/000000000000000000000000/reviews')).status).toBe(404);
    });

    it('puts the rating on the public profile and the directory, and the loan counts on the profile', async () => {
      const { lender, borrower, id } = await finishedLoan();
      await review(borrower, { transactionId: id, rating: 4 });
      const viewer = await newStudent(testApp);

      const profile = await viewer.agent.get(`/api/v1/students/${lender.id}`);
      expect(profile.body.data.student.rating).toEqual({ average: 4, count: 1 });
      expect(profile.body.data.stats).toEqual({ lent: 1, borrowed: 0 });

      const directory = await viewer.agent.get('/api/v1/students?search=Lena%20Lender&limit=50');
      const listed = directory.body.data.students.find((student) => student.id === lender.id);
      expect(listed.rating).toEqual({ average: 4, count: 1 });
    });

    it('cannot be edited or removed by anyone, because there is no such endpoint', async () => {
      const { borrower, id } = await finishedLoan();
      const created = await review(borrower, { transactionId: id, rating: 5 });
      const reviewId = created.body.data.review.id;

      for (const method of ['patch', 'put', 'delete']) {
        const response = await borrower.agent[method](`/api/v1/reviews/${reviewId}`).set(HEADERS).send({ rating: 1 });
        expect(response.status).toBe(404);
      }
      expect((await Review.findById(reviewId)).rating).toBe(5);
    });
  });

  describe('Smart Match', () => {
    async function rateLender(lender, itemId, stars, loans, firstOffset) {
      for (let index = 0; index < loans; index += 1) {
        const borrower = await newStudent(testApp);
        const offset = firstOffset + index * 10;
        const id = await completedLoan(lender, borrower, itemId, offset, offset + 2);
        await review(borrower, { transactionId: id, rating: stars });
      }
    }

    it('uses a lender’s rating only once there are enough reviews behind it', async () => {
      const wellRated = await newStudent(testApp, { name: 'Well Rated' });
      const poorlyRated = await newStudent(testApp, { name: 'Poorly Rated' });
      const unrated = await newStudent(testApp, { name: 'Brand New' });
      const seeker = await newStudent(testApp);
      const word = `Reputax${Math.random().toString(36).slice(2, 8)}`;
      const goodItem = await newListing(wellRated, `${word} Calculator`);
      const poorItem = await newListing(poorlyRated, `${word} Calculator`);
      await newListing(unrated, `${word} Calculator`);

      const search = () =>
        seeker.agent
          .post('/api/v1/matching/search')
          .set(HEADERS)
          .send({ query: `${word} calculator`, startDate: dayISO(90), endDate: dayISO(92) })
          .then((response) => response.body.data.matches);
      const entry = (matches, owner) => matches.find((match) => match.item.owner.id === owner.id);

      // Two reviews are not enough to count: all three lenders look identical.
      await rateLender(wellRated, goodItem.id, 5, 2, 10);
      await rateLender(poorlyRated, poorItem.id, 1, 2, 10);
      const before = await search();
      expect(entry(before, wellRated).score).toBe(entry(before, unrated).score);
      expect(entry(before, poorlyRated).score).toBe(entry(before, unrated).score);
      expect(entry(before, wellRated).matchReasons.join(' ')).not.toContain('rated');

      // A third review makes each rating count.
      await rateLender(wellRated, goodItem.id, 5, 1, 40);
      await rateLender(poorlyRated, poorItem.id, 1, 1, 40);
      const after = await search();

      expect(entry(after, wellRated).matchReasons).toContain('Lender is rated 5 from 3 reviews');
      expect(entry(after, poorlyRated).matchReasons.join(' ')).not.toContain('Lender is rated');
      expect(entry(after, poorlyRated).score).toBeLessThan(entry(after, unrated).score);
      // Best rated first, then the lender nobody has reviewed yet, then the poorly rated one.
      const ours = after.filter((match) => match.item.title.startsWith(word));
      expect(ours.map((match) => match.item.owner.id)).toEqual([wellRated.id, unrated.id, poorlyRated.id]);
    });
  });
});
