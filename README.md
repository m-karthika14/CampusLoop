# CampusLoop

**Live app:** [campus-loop-liard.vercel.app](https://campus-loop-liard.vercel.app/)

## Problem

Students often need items like calculators, cameras, lab coats, or sports gear for a short time, while useful items sit unused around campus. Buying something for temporary use can be expensive and wasteful, and informal borrowing can lead to scheduling conflicts or uncertainty about handovers and returns.

## Our Solution

**Borrow it. Use it. Loop it back.** CampusLoop is a campus peer-to-peer lending app where students list items they can lend and find what they need. Students can request items, coordinate approvals, and confirm handovers and returns. Availability checks prevent overlapping approved loans, while reviews and Smart Borrow Match help students find suitable items.

![CampusLoop landing page](docs/screenshots/01-landing.png)

## Contents

[Problem](#problem) · [Our Solution](#our-solution) · [What it does](#what-it-does) · [Screenshots](#screenshots) · [How it is built](#how-it-is-built) · [Getting started](#getting-started) · [Configuration](#configuration) · [Scripts](#scripts) · [Testing](#testing) · [Security](#security) · [Project structure](#project-structure) · [Documentation](#documentation) · [Known limitations](#known-limitations) · [AI assistance](#ai-assistance)

## What it does

A calculator, a camera, a lab coat: most of it sits unused most of the year, and somebody down the hall needs it this week. CampusLoop connects the two, and makes sure nobody gets double-booked or left wondering who has what.

**Find and list**
- **Explore** every active listing with search, category and condition filters, sorting, pagination, and a **"free from / until" date filter** that hides items already booked.
- **Smart Borrow Match**: describe what you need and when ("a scientific calculator for my exam, 5 to 7 Jan"). A deterministic engine understands synonyms (*calc*, *casio*), checks every calendar, and returns **ranked matches with plain-language reasons**, plus clearly labelled **alternatives** (a tripod when no camera is free). No AI service involved.
- **List items** with photos by link, condition, availability notes and lending instructions; pause or delete them; they are protected while out on loan.

**Borrow and lend**
- **Request** an item for a date range; the lender approves or rejects. The backend **prevents overlapping approvals**, even when two lenders approve at the same instant.
- **Two-person handover and return.** The item only counts as handed over when *both* confirm; the borrower says it is back and the lender confirms. Nothing can be skipped, repeated taps are harmless, and a loan completes only after both confirmations.
- **Reviews and reputation.** After a completed loan each person reviews the other once. Ratings are calculated from real reviews, shown on profiles and in the directory, and (with enough reviews) feed Smart Match.

**Stay informed**
- A **dashboard** with live numbers, what needs your answer, what you still have to confirm, upcoming bookings and recent activity.
- **Notifications** with an unread badge, created in the same transaction as the event that causes them, delivered once, to the right person only.
- **Student directory and profiles** with ratings, completed-loan counts and active listings. Email is never shown.

**Built to be trusted**: authorization on every route, strict validation, a strict browser security policy, accessibility checked on every page, and no console errors. See [Security](#security) and [Testing](#testing).

## Screenshots

All images are real captures of the running app, produced by `npm run screenshots` (see [docs/screenshots](docs/screenshots)).

| | |
|---|---|
| ![Dashboard](docs/screenshots/03-dashboard.png)<br/>**Dashboard** | ![Smart Match](docs/screenshots/12-smart-match.png)<br/>**Smart Match**: ranked, explained results |
| ![Loan details](docs/screenshots/10-loan-in-progress.png)<br/>**Loan details**: whose turn it is, who has confirmed | ![Review](docs/screenshots/14-loan-review.png)<br/>**Reviews** after a completed loan |
| ![Student profile](docs/screenshots/06-student-profile.png)<br/>**Profile** with rating and loan history | ![Explore](docs/screenshots/04-explore.png)<br/>**Explore** with filters |
| ![Students](docs/screenshots/05-students.png)<br/>**Student directory** | ![Notifications](docs/screenshots/11-notifications.png)<br/>**Notifications** |
| ![Mobile dashboard](docs/screenshots/15-mobile-dashboard.png)<br/>**Phone** | ![Mobile menu](docs/screenshots/16-mobile-menu.png)<br/>**Phone navigation** |

More: [register](docs/screenshots/02-register.png) · [edit profile](docs/screenshots/07-edit-profile.png) · [my items](docs/screenshots/08-my-items.png) · [received requests](docs/screenshots/09-requests-received.png) · [item details](docs/screenshots/13-item-details.png)

## How it is built

```mermaid
flowchart LR
    SPA["React app<br/>(Vite, Tailwind, TanStack Query)"] -- "/api/v1, same origin, cookie" --> V["Vercel<br/>static files + security headers"]
    V -- "rewrite /api/*" --> API["Express API<br/>(Node 24)"]
    API -- "Mongoose, transactions" --> DB[("MongoDB Atlas<br/>replica set")]
```

| | |
|---|---|
| **Frontend** | React 19, React Router 7, TanStack Query 5, Tailwind CSS 4, `motion` |
| **Backend** | Node 24, Express 5, Zod 4, Mongoose 9, JWT in an `httpOnly` cookie, bcryptjs, helmet, pino |
| **Database** | MongoDB (a replica set: several workflows are transactional) |
| **Tests** | Vitest + Supertest (API), Playwright + axe-core (browser) |
| **Delivery** | Vercel (web), Render (API), MongoDB Atlas; a GitHub Actions workflow is provided but not yet enabled |

The ideas worth knowing before reading the code:

- **One state machine** governs a loan: `pending → approved → handover_pending → borrowed → return_pending → completed` (plus `rejected` and `cancelled`). A unit test checks every pair of states.
- **Booking integrity is enforced by the database,** not just the UI: half-open date ranges, an overlap check inside the approval transaction, and a lock counter that makes concurrent approvals queue up.
- **The server decides what you may do next** and sends it with every request (`nextAction`), so the interface can only offer actions the server would accept.
- **A resource you may not see is a 404, not a 403,** so private records cannot be probed.
- **Notifications and reviews are written in the same transaction** as the change that causes them, and are idempotent.
- **Smart Match is deterministic:** the same inputs always give the same ranking, every weight lives in one file, and every result carries its reasons.

Full diagrams (system, request pipeline, data model, lifecycle, booking race, matching pipeline) are in **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Getting started

**You need:** Node.js 24 (22.9 or newer works) and a MongoDB **replica set**. A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster is the easiest; a plain local `mongod` will not do, because transactions require a replica set.

```bash
git clone https://github.com/m-karthika14/CampusLoop.git
cd CampusLoop
npm install

cp server/.env.example server/.env      # then edit it (below)
npm run dev
```

Edit `server/.env`:

```dotenv
MONGODB_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/campusloop
JWT_SECRET=<32 or more random characters>
```

Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

Open **http://localhost:5173** (the API runs on port 5000; Vite proxies `/api` to it). Register two accounts in two browsers, list an item with one and borrow it with the other: that is the whole product.

The automated tests never touch your database: they start their own in-memory MongoDB replica set.

## Configuration

**Server** (`server/.env`, validated at startup; the process refuses to start with a clear message if something is wrong, and never prints secret values):

| Variable | Required | Default | Purpose |
|---|:-:|---|---|
| `MONGODB_URI` | ✔ | | MongoDB connection string |
| `JWT_SECRET` | ✔ | | 32+ characters; signs session tokens |
| `CLIENT_ORIGIN` | ✔ | `http://localhost:5173` | The web app's address (CORS and CSRF check) |
| `NODE_ENV` | | `development` | `production` makes the session cookie `Secure` |
| `PORT` | | `5000` | |
| `SESSION_TTL_HOURS` | | `24` | Session lifetime |
| `TRUST_PROXY_HOPS` | | `0` | Reverse proxies in front of the API |
| `LOG_LEVEL` | | `info` | |

**Client** (`client/.env`, optional): `VITE_API_BASE_URL` defaults to `/api/v1`. Anything starting with `VITE_` is public in the browser bundle: never put a secret in it.

Secrets are never committed: `.env` is git-ignored and only `.env.example` files are tracked.

## Scripts

Run from the repository root.

| Command | Does |
|---|---|
| `npm run dev` | API and web app together, with reload |
| `npm run lint` | ESLint over the whole repository |
| `npm test` | API tests (in-memory MongoDB replica set) |
| `npm run test:e2e` | Browser tests; first time run `npx playwright install chromium` |
| `npm run build` | Production build of the web app |
| `npm run test:report` | Runs lint, build, both test suites and `npm audit`, then regenerates [docs/TEST_CASES.md](docs/TEST_CASES.md) and [docs/TEST_REPORT.md](docs/TEST_REPORT.md) |
| `npm run screenshots` | Re-captures every image in `docs/screenshots` from the running app |

## Testing

**Last full run (see the report for the exact environment and every test):**

- **Browser tests: 81 of 81 passed**, none flaky.
- **API tests: 295 of 296 passed.** One transaction test (`transactions.integration.test.js`, "is safe to repeat after completion") hit its 30-second timeout during that run while the machine was busy. It had passed in every earlier run and has **not been investigated further yet**, so it is reported as it happened.
- **`npm audit`: 0 vulnerabilities.** Production build: passed.
- **Lint:** that run flagged the new `scripts/` folder, because the ESLint config did not cover `.mjs` files. The config is fixed in this repository.

The full results are in **[docs/TEST_REPORT.md](docs/TEST_REPORT.md)** and **[docs/TEST_CASES.md](docs/TEST_CASES.md)**. Both are generated from a real run, never typed by hand, so they record the one timeout and the lint finding too.

| Layer | Covers |
|---|---|
| **API** (Vitest + Supertest) | Every business rule through HTTP: validation, ownership, booking overlap and concurrent approval, every loan state transition, two-person confirmations and their idempotency, reviews and duplicate prevention, notification delivery and isolation, dashboard accuracy, Smart Match ranking and determinism, security headers, cookies, token tampering, injection and log redaction |
| **Browser** (Playwright) | The real user journeys in a real browser: register to review, both sides of a loan, search and match, profiles, notifications |
| **Quality** (Playwright + axe-core) | On a realistic dataset: **no console errors or server errors** on any page, **no sideways scrolling at phone and tablet widths**, and **no WCAG 2.1 A/AA violations** across 25 page views covering every route |

Testing found real problems (a logout crash, a CSP that would have blocked a font once deployed, contrast failures, a missing Explore filter) and each is fixed and pinned by a test; they are listed in the test report.

## Security

Authentication, authorization, validation, headers, privacy and business-logic protections are described, with how each was verified and what risks remain, in **[docs/SECURITY.md](docs/SECURITY.md)**. In brief:

- Passwords hashed with bcrypt; sessions are signed JWTs in `httpOnly`, `SameSite` cookies, with the algorithm pinned and expiry enforced.
- Every state-changing request must carry a custom header and a matching origin (CSRF); CORS allows one origin.
- Every body and query is validated by a strict schema: unknown fields and Mongo operators are rejected.
- Private resources are scoped to their owner in the query itself and reported as 404 to anyone else.
- A strict Content-Security-Policy and other headers ship with the web app, tested against the production build.
- Cookies and passwords are redacted from logs; public data goes through allowlists, so email never leaves the server.
- `npm audit`: 0 vulnerabilities. Known gaps (for example, logout cannot revoke a copied token) are stated plainly in SECURITY.md.

## Project structure

```
client/      React app: features/ (one folder per feature), components/ (design system), app/
server/      Express API: modules/ (one folder per feature), models/, middleware/, config/
e2e/         Playwright tests, fixtures, screenshot capture
docs/        Architecture, API, security, tests, deployment, limitations
scripts/     Test report generation
render.yaml  API deployment blueprint        client/vercel.json  Web deployment and headers
```

Each backend module follows the same shape (`routes → validation → controller → service → dto`); see [Architecture](docs/ARCHITECTURE.md#3-repository-layout).

## Documentation

| Document | What it is |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | The system as built: diagrams, data model, lifecycle, concurrency, matching, decisions and trade-offs |
| [docs/API.md](docs/API.md) | Every endpoint, rules and real example responses |
| [docs/SECURITY.md](docs/SECURITY.md) | Controls, how each was verified, residual risks |
| [docs/TEST_CASES.md](docs/TEST_CASES.md) | Scenario register mapped to real tests (generated) |
| [docs/TEST_REPORT.md](docs/TEST_REPORT.md) | Actual results, environment, findings and fixes (generated) |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Atlas, Render and Vercel setup, environment reference, troubleshooting |
| [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) | What it does not do, and what would come next |
| [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md) | Records of Code0 activity |

## Known limitations

The honest version is in [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md). The ones worth knowing up front: an **approved booking cannot be cancelled**; there is **no email** (verification, password reset or notifications); images are **links, not uploads**; the notification bell **polls** rather than pushing; Smart Match's dictionary covers about 25 kinds of item; browser tests run in **Chromium only**; and the app is **not yet deployed** from this repository.

## AI assistance

The project was built with AI coding assistants and is documented accordingly: what Code0 did, and what it did not, is recorded in [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md). Every claim in these docs about tests, results and behaviour comes from running the code, and the generated test documents are rebuilt from real runs.

## Git workflow

Commits follow the plan's style (`feat(scope): …`, `fix:`, `docs:`, `chore:`), one per delivered phase, on `main`. CI is **not enabled yet**: a ready-made GitHub Actions workflow is in `docs/ci-workflow.yml`. It was not pushed to `.github/workflows/` because GitHub rejected the push (the credential used lacked the `workflow` scope). To enable it, run `gh auth refresh -s workflow`, then copy it to `.github/workflows/ci.yml` and push.
