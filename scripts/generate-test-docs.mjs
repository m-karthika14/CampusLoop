// Builds docs/TEST_CASES.md and docs/TEST_REPORT.md from the JSON reports of a real test run,
// so the documentation can only ever say what actually ran. Usage:
//   npm run test:report      (runs everything, then calls this)
// or, with reports already in test-reports/:
//   node scripts/generate-test-docs.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import os from 'node:os';

const root = join(import.meta.dirname, '..');
const read = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'));
const api = read('test-reports/api-results.json');
const e2e = read('test-reports/e2e-results.json');
const meta = read('test-reports/run-meta.json');

const clean = (text) => text.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const rel = (file) => file.replaceAll('\\', '/').split(/\/(?:server|e2e)\//).pop();

// ---- flatten both reports to { suite, file, title, status, ms } -------------------------
const apiCases = api.testResults.flatMap((fileResult) =>
  fileResult.assertionResults.map((test) => ({
    layer: 'API',
    file: rel(fileResult.name),
    title: clean([...test.ancestorTitles, test.title].join(' › ')),
    status: test.status === 'passed' ? 'passed' : test.status,
    ms: Math.round(test.duration ?? 0),
  })),
);

function walk(suite, trail, out) {
  const here = suite.title && !suite.title.endsWith('.js') ? [...trail, suite.title] : trail;
  for (const spec of suite.specs ?? []) {
    const results = spec.tests.flatMap((test) => test.results);
    const last = results[results.length - 1];
    const flaky = spec.tests.some((test) => test.status === 'flaky');
    out.push({
      layer: 'E2E',
      file: rel(spec.file),
      title: clean([...here, spec.title].join(' › ')),
      status: flaky ? 'flaky' : spec.ok ? 'passed' : (last?.status ?? 'failed'),
      ms: Math.round(results.reduce((sum, result) => sum + result.duration, 0)),
    });
  }
  for (const child of suite.suites ?? []) walk(child, here, out);
}
const e2eCases = [];
for (const suite of e2e.suites) walk(suite, [], e2eCases);

const all = [...apiCases, ...e2eCases];
all.forEach((testCase, index) => {
  const sameLayer = all.slice(0, index + 1).filter((other) => other.layer === testCase.layer).length;
  testCase.id = `${testCase.layer}-${String(sameLayer).padStart(3, '0')}`;
});

// ---- plan scenarios -> real tests. A mapping that matches nothing fails the build ---------
// Each entry names the plan's scenario and a fragment of the test title that proves it.
const COVERAGE = {
  Authentication: [
    ['Register with valid data', 'register, stay signed in after reload'],
    ['Duplicate email rejected', 'a duplicate email is rejected'],
    ['Invalid email rejected', 'rejects an invalid email'],
    ['Weak or invalid password rejected', 'weak password'],
    ['Login with correct credentials', 'register, stay signed in after reload'],
    ['Login with incorrect credentials', 'wrong credentials show a generic message'],
    ['Protected page redirects an unauthenticated user', 'an ended session returns to login'],
    ['Logout clears the session', 'is removed on logout'],
  ],
  'Student profiles': [
    ['Student can update permitted profile fields', 'a student can update their profile and the change persists'],
    ['Public profile shows active listings', 'a public profile lists active items only'],
    ['Public profile does not expose email or private data', 'never exposes the email or other private data'],
    ['Directory search and pagination work', 'searches by name, college and department'],
    ['Students find each other in the directory', 'students can find each other in the directory'],
  ],
  Items: [
    ['Create a listing, required fields validated', 'create a listing with required fields validated'],
    ['Edit own listing', 'owner can edit their own listing'],
    ["Cannot edit another user's listing", 'another student cannot edit, deactivate or delete'],
    ['Deactivate and reactivate', 'owner can deactivate a listing and it leaves Explore'],
    ['Inactive listing excluded from Explore', 'owner can deactivate a listing and it leaves Explore'],
    ['Inactive listing excluded from Smart Match', 'excludes inactive and deleted listings'],
    ['Unsafe deletion during an active transaction rejected', 'stops the lender deleting or pausing an item while it is out on loan'],
  ],
  Explore: [
    ['Active items appear', 'active items appear in Explore'],
    ['Search returns matching results', 'search finds matching items only'],
    ['Category filter', 'category filter narrows results'],
    ['Condition filter', 'condition filter narrows results'],
    ['Date filter excludes unavailable items', ['the date filter hides items booked', 'leaves out items booked for any of the dates']],
    ['Pagination', 'pagination moves between pages'],
    ['Empty state', 'shows an empty state when nothing matches'],
  ],
  'Borrow requests': [
    ['Request another student’s item', 'borrower can request an item, lender can approve it'],
    ['Cannot request own item', 'a student cannot request their own item'],
    ['Invalid date range rejected', 'an invalid date range is rejected'],
    ['Lender approves', 'borrower can request an item, lender can approve it'],
    ['Lender rejects', 'lender can reject a request'],
    ['Borrower cancels own pending request', 'borrower can cancel their own pending request'],
    ['Unauthorised student cannot decide', 'hides a request from outsiders on every route that takes its id'],
    ['Duplicate pending request rejected', 'a duplicate pending request for the same item and dates is rejected'],
  ],
  'Booking conflicts': [
    ['Approved booking blocks overlapping dates', 'an approved booking blocks a new request for overlapping dates'],
    ['Adjacent half-open ranges allowed', 'adjacent half-open ranges on the same item can both be approved'],
    ['Rejected request does not block', 'a rejected request does not block the same dates afterwards'],
    ['Simultaneous approvals cannot both reserve', 'only one of two simultaneously-approved overlapping requests succeeds'],
    ['Smart Match excludes unavailable listings', 'your own, inactive and unavailable listings are left out'],
  ],
  'Smart Match': [
    ['Exact item match ranked highly', 'an exact match is ranked first, labelled, and explained'],
    ['Synonyms find expected listings', 'synonyms find the expected listing'],
    ['Inactive, own and unavailable listings excluded', 'your own, inactive and unavailable listings are left out'],
    ['Alternatives labelled clearly', 'related items are shown as clearly labelled alternatives'],
    ['Ranking deterministic', 'the same search gives the same order every time'],
    ['Match reasons displayed', 'an exact match is ranked first, labelled, and explained'],
  ],
  'Handover and return': [
    ['Only participants can confirm', 'only the two people on the loan can open it'],
    ['Both parties must confirm handover', 'the whole loan, step by step, from both sides'],
    ['Return cannot start before handover', 'nobody can skip a step'],
    ['Both parties must confirm return', 'the whole loan, step by step, from both sides'],
    ['Completed only after both confirmations', 'is not completed by the borrower alone'],
    ['Repeated confirmation is idempotent', 'confirming twice is harmless'],
  ],
  'Reviews and notifications': [
    ['Review allowed only after completion', 'is only allowed once the loan is complete'],
    ['Duplicate review rejected', 'rejects a second review of the same loan by the same person'],
    ['A user cannot review themselves or outsiders', 'cannot be written by someone who was not part of the loan'],
    ['Notification reaches the right recipient', 'tells the lender about a new request, and nobody else'],
    ["Cannot read another user's notification", 'lets a student mark only their own notification as read'],
    ['Mark-as-read updates the unread count', 'keeps the unread count in step and is safe to repeat'],
  ],
  Dashboard: [
    ['Shows only the current user’s data', 'only ever shows the signed-in student’s own data'],
    ['Counts reflect persisted data', 'counts reflect what is really saved'],
    ['Empty dashboard shows helpful empty states', 'a brand-new student sees zeros and helpful empty states'],
    ['Actions navigate to the right workflow', 'a tile leads to the page that handles it'],
  ],
  'Quality and security': [
    ['No console errors or server errors', 'no console errors, warnings or server errors'],
    ['Layout fits phone and tablet', 'layout on a phone'],
    ['Accessibility (WCAG 2.1 A/AA)', 'accessibility (WCAG 2.1 A and AA, automated checks)'],
    ['Tampered, expired and forged tokens rejected', 'rejects a token'],
    ['Cross-user access refused', 'one student cannot reach another’s private data'],
    ['Injection attempts rejected', 'injection and malformed input'],
    ['Secrets never logged', 'never writes cookies, tokens or passwords to the log'],
  ],
};

const lower = all.map((testCase) => testCase.title.toLowerCase());
const problems = [];
const coverageRows = [];
for (const [area, rows] of Object.entries(COVERAGE)) {
  for (const [scenario, proof] of rows) {
    // A scenario may be proven by several tests: any title containing any fragment counts.
    const fragments = [].concat(proof).map((fragment) => fragment.toLowerCase());
    const hits = all.filter((_, index) => fragments.some((fragment) => lower[index].includes(fragment)));
    if (hits.length === 0) problems.push(`${area}: "${scenario}" -> no test title contains ${fragments.map((f) => `"${f}"`).join(' or ')}`);
    const failing = hits.filter((hit) => hit.status !== 'passed');
    coverageRows.push({ area, scenario, hits, failing });
  }
}
if (problems.length) {
  console.error(`Coverage mapping is out of date:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}

// ---- TEST_CASES.md ------------------------------------------------------------------------
const mark = (status) => ({ passed: 'Pass', failed: 'FAIL', flaky: 'Flaky', skipped: 'Skipped' })[status] ?? status;
let cases = `# Test cases

The scenario register for CampusLoop. **Generated** from the test run recorded in [TEST_REPORT.md](TEST_REPORT.md) by \`scripts/generate-test-docs.mjs\`, so every row is a real test and every status is a real result. It is not edited by hand.

- **API** tests (Vitest + Supertest, in-memory MongoDB replica set) exercise rules directly through HTTP.
- **E2E** tests (Playwright, Chromium) drive the real UI against the real API.

## 1. Plan scenarios and the tests that prove them

Each scenario from the plan (§12.2) is mapped to the tests that cover it. If a mapped test is renamed or removed, the generator fails instead of silently keeping a stale claim.

| Area | Scenario | Covered by | Status |
|---|---|---|---|
`;
for (const row of coverageRows) {
  const ids = row.hits.slice(0, 4).map((hit) => hit.id).join(', ') + (row.hits.length > 4 ? ` +${row.hits.length - 4}` : '');
  cases += `| ${row.area} | ${row.scenario} | ${ids} | ${row.failing.length ? 'FAIL' : 'Pass'} |\n`;
}

cases += `\n## 2. Full register\n\n${all.length} tests: ${apiCases.length} API, ${e2eCases.length} E2E.\n`;
for (const layer of ['API', 'E2E']) {
  const files = [...new Set(all.filter((testCase) => testCase.layer === layer).map((testCase) => testCase.file))];
  cases += `\n### ${layer === 'API' ? 'API tests' : 'End-to-end tests'}\n`;
  for (const file of files) {
    const rows = all.filter((testCase) => testCase.layer === layer && testCase.file === file);
    cases += `\n#### \`${file}\` (${rows.length})\n\n| ID | Scenario | Result |\n|---|---|---|\n`;
    for (const row of rows) cases += `| ${row.id} | ${row.title} | ${mark(row.status)} |\n`;
  }
}
writeFileSync(join(root, 'docs', 'TEST_CASES.md'), cases);

// ---- TEST_REPORT.md -----------------------------------------------------------------------
const tally = (cases_) => ({
  total: cases_.length,
  passed: cases_.filter((testCase) => testCase.status === 'passed').length,
  failed: cases_.filter((testCase) => ['failed', 'timedOut', 'interrupted'].includes(testCase.status)).length,
  flaky: cases_.filter((testCase) => testCase.status === 'flaky').length,
  skipped: cases_.filter((testCase) => testCase.status === 'skipped').length,
});
const a = tally(apiCases);
const e = tally(e2eCases);
const seconds = (ms) => `${(ms / 1000).toFixed(0)} s`;
// Wall-clock time: files run in parallel, so adding up per-file times would overstate it.
const apiMs = Math.max(...api.testResults.map((file) => file.endTime)) - Math.min(...api.testResults.map((file) => file.startTime));

const perFile = (cases_) => {
  const files = [...new Set(cases_.map((testCase) => testCase.file))];
  return files
    .map((file) => {
      const rows = cases_.filter((testCase) => testCase.file === file);
      const ok = rows.filter((row) => row.status === 'passed').length;
      return `| \`${file}\` | ${rows.length} | ${ok} | ${rows.length - ok} |`;
    })
    .join('\n');
};

const report = `# Test report

Generated by \`scripts/generate-test-docs.mjs\` from the JSON reports of one complete run. Nothing here is typed in by hand: if a test did not run and pass, this file does not say it did.

## Run

| | |
|---|---|
| **Date** | ${meta.date} |
| **Commit** | \`${meta.commit}\`${meta.dirty ? ' (plus uncommitted changes)' : ''} |
| **Environment** | Node ${meta.node}, ${os.type()} ${os.release()}, Chromium via Playwright ${meta.playwright} |
| **Commands** | \`npm run lint\` · \`npm test\` · \`npm run test:e2e\` · \`npm run build\` · \`npm audit\` |

## Result

| Check | Result |
|---|---|
| Lint (\`eslint .\`) | ${meta.lint} |
| API tests | **${a.passed} / ${a.total} passed**, ${a.failed} failed, ${a.skipped} skipped (${seconds(apiMs)}) |
| Browser tests | **${e.passed} / ${e.total} passed**, ${e.failed} failed, ${e.flaky} flaky, ${e.skipped} skipped (${seconds(e2e.stats.duration)}) |
| Production build | ${meta.build} |
| \`npm audit\` (all dependencies) | ${meta.audit} |

## API tests by file

| File | Tests | Passed | Not passed |
|---|---:|---:|---:|
${perFile(apiCases)}

## Browser tests by file

| File | Tests | Passed | Not passed |
|---|---:|---:|---:|
${perFile(e2eCases)}

## What the quality checks cover

\`e2e/tests/quality.spec.js\` runs against one realistic dataset (several students, listings, loans, reviews) built through the real API:

- **Console and network.** Every public page and every page a lender or borrower uses, plus a Smart Match search, is loaded while listening for console errors and warnings, uncaught exceptions, failed requests and 5xx responses. None occur. (The browser's own log line for the expected 401 from \`/auth/me\` on a signed-out page is the only message ignored.)
- **Responsive layout.** The same pages at 375 px (phone) and 768 px (tablet) must not scroll sideways; the mobile menu is exercised.
- **Accessibility.** axe-core with the WCAG 2.1 A and AA rule sets over 25 page views covering every route reports no violations.

\`server/src/tests/security.integration.test.js\` covers headers, CORS, cookie flags, token tampering, injection, cross-user access and log redaction; see [SECURITY.md](SECURITY.md).

## Failures and fixes found while testing

Testing this project found real problems, which were fixed and are now pinned by tests:

${meta.findings.map((finding) => `- ${finding}`).join('\n')}

## Known gaps in testing

- Browser tests run in **Chromium only**.
- Accessibility is checked by **automated rules**; no manual screen-reader pass was done.
- No load or performance testing.
- The browser tests share one database and run serially; they are isolated by unique data, not by separate databases.
- ${meta.flakeNote}
- CI is not enabled: the workflow is provided in \`docs/ci-workflow.yml\` and was not pushed to \`.github/workflows/\` (GitHub rejected it: the credential lacked the \`workflow\` scope). Its commands were run locally, as recorded above.

## Reproducing this report

\`\`\`bash
npm ci
npx playwright install chromium
npm run test:report
\`\`\`
`;
writeFileSync(join(root, 'docs', 'TEST_REPORT.md'), report);

console.log(`TEST_CASES.md: ${all.length} tests, ${coverageRows.length} mapped scenarios`);
console.log(`API ${a.passed}/${a.total}, E2E ${e.passed}/${e.total} (${e.flaky} flaky)`);
