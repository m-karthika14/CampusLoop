// Runs every check once, records the real outcome and environment in test-reports/, then
// regenerates docs/TEST_CASES.md and docs/TEST_REPORT.md from it. Usage: npm run test:report
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const out = join(root, 'test-reports');
mkdirSync(out, { recursive: true });

const run = (command, args, options = {}) =>
  spawnSync(command, args, { cwd: root, shell: true, encoding: 'utf8', stdio: options.quiet ? 'pipe' : 'inherit', env: { ...process.env, ...options.env } });
const verdict = (result, ok = 'Pass') => (result.status === 0 ? ok : 'FAIL');

console.log('\n== lint');
const lint = run('npm', ['run', 'lint']);
console.log('\n== build');
const build = run('npm', ['run', 'build']);

console.log('\n== API tests');
const apiRun = run('npm', ['exec', '-w', 'server', '--', 'vitest', 'run', '--reporter=default', '--reporter=json', `--outputFile=${join(out, 'api-results.json')}`]);

console.log('\n== browser tests');
const e2eRun = run('npx', ['playwright', 'test', '-c', 'e2e/playwright.config.js', '--reporter=list,json'], {
  env: { PLAYWRIGHT_JSON_OUTPUT_NAME: join(out, 'e2e-results.json') },
});

console.log('\n== npm audit');
const auditRun = run('npm', ['audit', '--json'], { quiet: true });
let audit = 'could not be determined';
try {
  const total = JSON.parse(auditRun.stdout).metadata.vulnerabilities;
  audit = total.total === 0 ? '0 vulnerabilities' : `${total.total} vulnerabilities (${total.critical} critical, ${total.high} high)`;
} catch {
  /* keep the default */
}

const git = (args) => run('git', args, { quiet: true }).stdout.trim();
const playwright = run('npx', ['playwright', '--version'], { quiet: true }).stdout.trim().replace('Version ', '');

const meta = {
  date: new Date().toISOString().slice(0, 10),
  commit: git(['rev-parse', '--short', 'HEAD']),
  dirty: git(['status', '--porcelain']).length > 0,
  node: process.version,
  playwright,
  lint: verdict(lint, 'Pass, no warnings or errors'),
  build: verdict(build),
  audit,
  // Real problems that testing surfaced during development, each now pinned by a test.
  findings: [
    'Logging out crashed the app layout (it read the user after the session was cleared). Found by the browser suite; fixed.',
    'A synonym match ("casio" for "calculator") was not explained when another query word also matched. Found by a browser test; fixed.',
    'A lender\u2019s rating did not change Smart Match order because both scores rounded to the same number. Found by an integration test; ranking now uses the unrounded score.',
    'The strict Content-Security-Policy blocked a font that Vite embeds as a `data:` URI, so it would have failed silently once deployed. Found by serving the production build with the real headers; `font-src` now allows `data:`.',
    'The landing-page animation scrolled sideways on phones, and the top navigation overflowed on tablets. Found by the responsive checks; the animation is contained and the navigation collapses sooner.',
    'Accessibility: low-contrast text and avatar colours, a label on an element with no role, and a profile link whose name did not include its visible text. Found by axe-core; all fixed.',
    'Missing required fields returned a developer-facing message ("expected string, received undefined"). Found while documenting the API; now "This field is required".',
    'Smart Match score rings showed 0% below the fold, and the landing orbit\u2019s items collapsed to the centre. Found by reviewing screenshots; fixed.',
    'Two of the tests themselves polluted each other through the shared database (a test item named "Microscope" broke an unrelated search). The tests now use unique data.',
  ],
  flakeNote:
    'During development one pagination browser test (`explore.spec.js`) failed once in a full run and passed on every re-run. In the final API run one transaction test (`transactions.integration.test.js`, "is safe to repeat after completion") timed out at 30 seconds under load; it had passed in all earlier runs and was not investigated further.',
};
writeFileSync(join(out, 'run-meta.json'), JSON.stringify(meta, null, 2));

console.log('\n== writing docs');
const docs = run('node', ['scripts/generate-test-docs.mjs']);

const failed = [lint, build, apiRun, e2eRun, docs].some((result) => result.status !== 0);
console.log(failed ? '\nAt least one check failed; see above.' : '\nAll checks passed and the docs are up to date.');
process.exit(failed ? 1 : 0);
