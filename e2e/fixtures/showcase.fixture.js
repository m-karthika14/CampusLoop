import { daysFromNowISO } from './dates.js';
import { createItemViaApi } from './items.fixture.js';
import { completeLoanViaApi, createRequestViaApi, decideRequestViaApi, stepViaApi } from './requests.fixture.js';
import { registerStudent } from './users.fixture.js';

const API = { headers: { 'X-Requested-With': 'campusloop' } };

/**
 * A believable slice of campus built through the real API: a lender with a rating from three
 * finished loans, a borrower with a request mid-handover, and a stranger with a pending request.
 * Used by the quality checks and by the documentation screenshots, so both look at the same app.
 */
export async function seedShowcase(browser, baseURL, { viewport = { width: 1280, height: 800 } } = {}) {
  const contexts = [];
  const student = async (name, details = {}) => {
    const context = await browser.newContext({ baseURL, viewport });
    contexts.push(context);
    const page = await context.newPage();
    const account = await registerStudent(page, { name, college: 'Northfield College', ...details });
    const me = await page.request.get('/api/v1/auth/me');
    return { page, name, email: account.email, id: (await me.json()).data.user.id };
  };

  const lender = await student('Meera Nair');
  await lender.page.request.patch('/api/v1/users/me', {
    ...API,
    data: { department: 'Physics', studyYear: 3, bio: 'I lend out lab gear, a calculator and my DSLR. Weekdays after 4pm.' },
  });
  const borrower = await student('Arjun Rao');
  const third = await student('Sofia Mendes');

  const calculator = await createItemViaApi(lender.page, {
    title: 'Casio fx-991EX Scientific Calculator',
    description: 'Solar powered, great for exams. Comes with its cover.',
    category: 'Study Equipment',
    condition: 'Like New',
  });
  const camera = await createItemViaApi(lender.page, {
    title: 'Canon EOS 200D DSLR',
    description: 'Includes the 18-55mm lens, two batteries and a 32GB card.',
    category: 'Photography',
    condition: 'Good',
    lendingInstructions: 'Please return it with a full battery.',
  });
  const scope = await createItemViaApi(lender.page, {
    title: 'Digital Oscilloscope',
    description: 'Two channel, 100MHz. Probes included.',
    category: 'Lab Equipment',
  });
  const paused = await createItemViaApi(lender.page, { title: 'Soldering Kit', category: 'Lab Equipment' });
  await lender.page.request.patch(`/api/v1/items/${paused.id}/status`, { ...API, data: { status: 'inactive' } });

  // Three finished, reviewed loans give the lender a real rating.
  const reviewers = [];
  for (const [index, [rating, comment]] of [
    [5, 'Spotless and on time. Easy handover.'],
    [4, 'Great, would borrow again.'],
    [5, 'Lovely lender, clear instructions.'],
  ].entries()) {
    const reviewer = await student(`Past Borrower ${index + 1}`);
    const request = await createRequestViaApi(reviewer.page, {
      itemId: calculator.id,
      startDate: daysFromNowISO(40 + index * 10),
      endDate: daysFromNowISO(42 + index * 10),
    });
    await decideRequestViaApi(lender.page, request.id, 'approved');
    await completeLoanViaApi(lender.page, reviewer.page, request.id);
    await reviewer.page.request.post('/api/v1/reviews', { ...API, data: { transactionId: request.id, rating, comment } });
    reviewers.push(reviewer);
  }

  // A completed loan between the two main students, still to be reviewed by the borrower.
  const completed = await createRequestViaApi(borrower.page, {
    itemId: scope.id,
    startDate: daysFromNowISO(100),
    endDate: daysFromNowISO(102),
  });
  await decideRequestViaApi(lender.page, completed.id, 'approved');
  await completeLoanViaApi(lender.page, borrower.page, completed.id);

  // A booking in progress: approved, the lender has confirmed the handover and the borrower has not.
  const inProgress = await createRequestViaApi(borrower.page, {
    itemId: camera.id,
    startDate: daysFromNowISO(6),
    endDate: daysFromNowISO(9),
    message: 'Shooting a short film for class.',
  });
  await decideRequestViaApi(lender.page, inProgress.id, 'approved');
  await stepViaApi(lender.page, inProgress.id, 'handover-confirmations');

  // Still waiting on the lender.
  const pending = await createRequestViaApi(third.page, {
    itemId: calculator.id,
    startDate: daysFromNowISO(20),
    endDate: daysFromNowISO(22),
  });

  return {
    lender,
    borrower,
    third,
    reviewers,
    items: { calculator, camera, scope, paused },
    requests: { completed: completed.id, inProgress: inProgress.id, pending: pending.id },
    close: () => Promise.all(contexts.map((context) => context.close())),
  };
}
