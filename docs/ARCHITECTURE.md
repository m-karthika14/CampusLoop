# Architecture

This describes CampusLoop **as built**. Every diagram below reflects the code in this repository, not a proposal. For the endpoint-level contract see [API.md](API.md); for the threat model see [SECURITY.md](SECURITY.md).

## 1. System at a glance

```mermaid
flowchart LR
    subgraph Browser
        SPA["React single-page app<br/>(Vite build)"]
    end

    subgraph Vercel
        STATIC["Static files<br/>+ security headers (CSP, HSTS…)"]
        REWRITE["/api/* rewrite"]
    end

    subgraph Render
        API["Express API<br/>Node 24"]
    end

    subgraph Atlas["MongoDB Atlas"]
        DB[("campusloop database<br/>replica set")]
    end

    SPA -- "page loads" --> STATIC
    SPA -- "fetch /api/v1/…<br/>(same origin, cookie)" --> REWRITE
    REWRITE -- "proxied" --> API
    API -- "Mongoose<br/>(transactions)" --> DB
```

**Why one origin.** The browser only ever talks to the Vercel address. Vercel forwards `/api/*` to Render, so the session cookie is *first-party*, `SameSite=Lax` works, and CORS is only a second line of defence. In development the Vite dev server does the same job with a proxy (`client/vite.config.js`).

**Why a replica set.** Several workflows must change more than one document atomically (approving a request, confirming a handover, writing a review and its notification). MongoDB only supports transactions on a replica set; Atlas provides one, and the tests use `MongoMemoryReplSet` for the same reason.

## 2. Technology

| Layer | Choice | Why |
|---|---|---|
| UI | React 19, React Router 7 (data router) | Route guards and per-route layout options (`handle`) |
| Server state | TanStack Query 5 | Caching, invalidation after mutations, polling for the notification bell |
| Styling | Tailwind CSS 4 with design tokens | One palette, type scale and component vocabulary |
| Motion | `motion` (Framer Motion) | Layout animation, staggered entrances; honours `prefers-reduced-motion` |
| API | Express 5 | Async errors reach the error handler without wrappers |
| Validation | Zod 4 (`strictObject`) | Unknown fields are rejected, not silently dropped |
| Database | MongoDB + Mongoose 9 | Document model fits listings, requests and reviews |
| Auth | bcryptjs (cost 12), JWT (HS256) in an `httpOnly` cookie | No token in JavaScript-reachable storage |
| Logging | pino + pino-http | Structured logs with cookie/authorization redaction |
| Tests | Vitest + Supertest (API), Playwright + axe-core (browser) | See [TEST_REPORT.md](TEST_REPORT.md) |

## 3. Repository layout

```
campusloop/
├── client/                 React app
│   └── src/
│       ├── app/            router, providers, query client
│       ├── components/     layout/, ui/ (design system), motion/, shared/
│       ├── features/       one folder per feature (auth, items, requests, matching,
│       │                   students, profile, reviews, notifications, dashboard, public)
│       ├── hooks/ lib/ utils/ styles/
├── server/
│   └── src/
│       ├── config/         env validation, database, cors, logger, cookie options
│       ├── constants/      item, request, review, notification, pagination values
│       ├── middleware/     authenticate, validate, csrfProtection, rateLimiters, errors
│       ├── models/         User, Item, BorrowRequest, Review, Notification
│       ├── modules/        auth, users, items, requests, matching, reviews,
│       │                   notifications, dashboard, health
│       ├── utils/          ApiError, dateRange, pagination, sessionToken, transaction
│       └── tests/          API integration and unit tests
├── e2e/                    Playwright tests, fixtures, screenshot capture
├── docs/                   this documentation
├── render.yaml             API deployment blueprint
└── docs/ci-workflow.yml    GitHub Actions workflow (not yet enabled)
```

## 4. Backend

### 4.1 Request pipeline

Every request passes the same stack, in this order (`server/src/app.js`):

```mermaid
flowchart TB
    A[requestId<br/>X-Request-Id] --> B[pino-http<br/>structured, redacted logs]
    B --> C[helmet<br/>security headers]
    C --> D[cors<br/>single-origin allowlist]
    D --> E[express.json<br/>100 kB limit]
    E --> F[cookie-parser]
    F --> G[csrfProtection<br/>X-Requested-With + Origin]
    G --> H["Cache-Control: no-store<br/>(all /api/v1)"]
    H --> I{Router}
    I --> J["authenticate<br/>(JWT cookie → user)"]
    J --> K["rate limiter<br/>(auth, matching only)"]
    K --> L["validateBody / validateQuery<br/>(Zod, strict)"]
    L --> M[controller]
    M --> N[service]
    N --> O[(Mongoose)]
    M --> P[DTO<br/>allowlist serializer]
    I --> Q[notFound] --> R[errorHandler]
    N -. "ApiError" .-> R
```

### 4.2 Layering rules

| Layer | Knows about | Does **not** know about |
|---|---|---|
| **Route** | middleware order | business rules |
| **Controller** | `req`/`res`, calls one service, picks a DTO | the database |
| **Service** | models, other services, transactions | Express (`req`/`res`) |
| **DTO** | the shape that may leave the server | everything else |
| **Model** | schema, indexes | HTTP |

Controllers stay a few lines long. Services are plain functions that throw `ApiError(status, message, { code })`; the central `errorHandler` turns those into the standard envelope and turns anything else into a generic 500 (the real error goes to the log with the request id, never to the client).

**DTOs are allowlists.** `toPublicStudent`, `toItemSummary`, `toRequestSummary`, `toNotification`, `toReview` name the fields that may leave the server. A field added to a model later stays private until someone names it in a DTO. `passwordHash` is also `select: false` on the schema, so it is never even loaded by accident.

### 4.3 Modules

| Module | Responsibility |
|---|---|
| `auth` | Register, login, logout, current user; bcrypt hashing; constant-time failure path |
| `users` | Own profile read/update; student directory; public student profile |
| `items` | Listing CRUD, Explore search/filter, activate/deactivate, soft delete |
| `requests` | Create, list, decide, cancel; **handover and return confirmations**; availability; state machine |
| `matching` | Smart Borrow Match: normaliser, synonym dictionary, scorer, search |
| `reviews` | Create review; list a student's reviews; rating summaries |
| `notifications` | Centralised creation (inside the caller's transaction); list, unread count, mark read |
| `dashboard` | Per-student summary aggregation |

### 4.4 Error model

All errors share one envelope. `errors` is only populated for validation failures.

```json
{ "success": false, "message": "A safe, human-readable message", "errors": [{ "field": "endDate", "message": "…" }] }
```

| Status | Used for |
|---|---|
| 400 | Validation failures, malformed JSON |
| 401 | No or invalid session |
| 403 | CSRF guard; "only the borrower can start the return" |
| 404 | Not found **and** "not yours to see" (see §8) |
| 409 | Booking conflicts, wrong state for the action, duplicate review |
| 413 | Body over 100 kB |
| 429 | Rate limited |

## 5. Data model

```mermaid
erDiagram
    USER ||--o{ ITEM : "owns"
    USER ||--o{ BORROW_REQUEST : "borrows"
    USER ||--o{ BORROW_REQUEST : "lends"
    ITEM ||--o{ BORROW_REQUEST : "requested in"
    BORROW_REQUEST ||--o{ REVIEW : "reviewed by participants"
    USER ||--o{ REVIEW : "writes"
    USER ||--o{ REVIEW : "receives"
    USER ||--o{ NOTIFICATION : "receives"

    USER {
        string name
        string email UK
        string passwordHash "select:false"
        string college
        string department
        number studyYear
        string bio
        string avatarUrl "https only"
        boolean isActive
    }
    ITEM {
        ObjectId owner FK
        string title
        string description
        enum category
        enum condition
        enum status "active|inactive"
        string imageUrl "https only"
        string availabilityNote
        date deletedAt "soft delete"
        number bookingLockTick "concurrency lock"
    }
    BORROW_REQUEST {
        ObjectId item FK
        ObjectId borrower FK
        ObjectId lender FK
        date startDate
        date endDate "exclusive"
        enum status "8 states"
        object handoverConfirmedAt "per person"
        object returnConfirmedAt "per person"
    }
    REVIEW {
        ObjectId transaction FK
        ObjectId reviewer FK
        ObjectId reviewee FK
        number rating "1-5 integer"
        string comment
    }
    NOTIFICATION {
        ObjectId recipient FK
        enum type "8 types"
        string message
        ObjectId resourceId
        date readAt
        string dedupeKey UK
    }
```

### Indexes that carry business rules

| Index | Rule it enforces |
|---|---|
| `User.email` unique | One account per email |
| `BorrowRequest {item, borrower, startDate, endDate}` unique, **partial** (`status: pending`) | A borrower cannot file the same pending request twice |
| `Review {transaction, reviewer}` unique | One review per person per loan, even under concurrent submits |
| `Notification.dedupeKey` unique (partial) | A retried workflow cannot notify twice |
| `Item {title, description}` text | Explore search |
| `Review {reviewee, createdAt}` | A profile's review list |
| `Notification {recipient, readAt, createdAt}` | Inbox and unread count |

**No derived values are stored.** Average rating, loan counts and dashboard figures are computed from the documents each time, so they cannot drift and a client cannot set them.

## 6. The loan lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending: borrower requests
    pending --> approved: lender approves
    pending --> rejected: lender rejects
    pending --> cancelled: borrower cancels
    approved --> handover_pending: first person confirms handover
    handover_pending --> borrowed: second person confirms handover
    borrowed --> return_pending: borrower says it is returned
    return_pending --> completed: lender confirms it is back
    rejected --> [*]
    cancelled --> [*]
    completed --> [*]
```

`server/src/modules/requests/request.state-machine.js` is the single definition. `canTransition(from, to)` is the only way a status may change, and a unit test checks **every pair** of the eight statuses against the table above.

- **`_pending` states mean "one of you has confirmed".** The first confirmation moves the request into the state; the second moves it on. Nothing can skip a step.
- **Handover** may be confirmed first by either person. **Return** is started by the borrower and completed by the lender: the person handing it back says so, the person receiving it confirms.
- **Idempotent.** Each confirmation stores a per-person timestamp. A repeat finds its own timestamp already set and returns the current state: no error, no second event, no second notification.
- **The server decides what to offer.** Every request response carries `viewerRole` and `nextAction` (`confirm_handover`, `initiate_return`, `confirm_return`, `waiting_*`, `on_loan`, `decide`…). The page renders exactly the button the server would accept, so the rules exist in one place.

### Why two confirmations are race-safe

Each action runs in a transaction that reads the request fresh, mutates it and saves. If the lender and the borrower confirm at the same instant, both transactions write the same document; MongoDB aborts one with a write conflict and `withTransaction` retries it, now seeing the other's confirmation. A test fires both at once and asserts the result is `borrowed`, both timestamps are set, and exactly two notifications exist.

## 7. Availability and double-booking

Dates are **half-open intervals** `[start, end)`: the end date is the day the item comes back, so another student may collect it that same day. Two ranges overlap when `a.start < b.end && a.end > b.start`. This one function (`utils/dateRange.js`) is used by request validation, approval, Smart Match and the UI hints.

Only requests in a **blocking status** reserve dates: `approved`, `handover_pending`, `borrowed`, `return_pending`. Pending requests do not block (they only lower a listing's Smart Match rank); rejected, cancelled and completed requests free the dates.

```mermaid
sequenceDiagram
    participant L1 as Lender (approve A)
    participant L2 as Lender (approve B, overlapping)
    participant API
    participant DB as MongoDB

    par two approvals at once
        L1->>API: PATCH /requests/A/decision
        API->>DB: BEGIN txn 1
        API->>DB: item.bookingLockTick += 1
    and
        L2->>API: PATCH /requests/B/decision
        API->>DB: BEGIN txn 2
        API->>DB: item.bookingLockTick += 1
    end
    Note over DB: Both write the same Item document,<br/>so MongoDB aborts one with a write conflict
    DB-->>API: txn 1 proceeds
    API->>DB: still active & not deleted? any blocking overlap?
    API->>DB: A.status = approved, notify borrower
    API->>DB: COMMIT
    DB-->>API: txn 2 retried
    API->>DB: overlap with A found
    API-->>L2: 409 "Another request for overlapping dates was already approved"
```

The `bookingLockTick` counter is not business data. Bumping it makes the two approvals contend for the same document, which turns an otherwise invisible race (two reads, two writes) into a conflict MongoDB serialises. The approval also re-checks that the item is still active and not deleted, because an owner may legitimately deactivate an item while only pending requests exist.

## 8. Authorization policy

Every protected route authenticates first. Beyond that there is **one consistent rule**:

> A resource a student is not allowed to see is reported as **404, not 403.**

A 403 would confirm the thing exists. So a stranger asking for someone else's request, notification, or loan step gets exactly the response they would get for a made-up id. The intentional 403s are where the caller *is* a participant but is doing the wrong thing (the lender trying to start a return) or the CSRF guard.

The ownership check is part of the database query itself wherever possible (`findOne({ _id, recipient: userId })`), so there is no code path that loads another student's document and merely forgets to compare.

## 9. Notifications

Notifications are created in `notifyRequestEvent` / `notifyReviewReceived`, never in a route handler, and **inside the same transaction** as the change that causes them:

```mermaid
sequenceDiagram
    participant C as Client
    participant S as request.service
    participant N as notification.service
    participant DB as MongoDB

    C->>S: POST /requests/:id/return-confirmations
    S->>DB: BEGIN transaction
    S->>DB: save request (status = completed)
    S->>N: notifyRequestEvent('transaction_completed')
    N->>DB: upsert one notification per recipient (dedupeKey)
    S->>DB: COMMIT
    S-->>C: 200 updated request
```

Either the loan completes **and** both people are told, or neither happens. The write is an upsert on `dedupeKey` (`type:resourceId:recipient`) rather than an insert, because a duplicate-key *error* would abort the whole transaction. Message text contains names, item titles and dates only: never an email address or a request message.

## 10. Smart Borrow Match

A deterministic engine: no model, no external service. The same query, listings and clock always give the same ranking.

```mermaid
flowchart TB
    Q["Query + dates + optional category"] --> V[Validate: dates, range, text]
    V --> N["Normalise: lowercase, strip accents and punctuation,<br/>drop filler words, stem plurals"]
    N --> S["Synonym dictionary:<br/>which kinds of item? (calc → calculator)"]
    S --> F["Candidate query: active, not mine, not deleted,<br/>loose text/category filter, max 300"]
    F --> A["Availability: drop anything with an overlapping<br/>blocking request (same rule as approval)"]
    A --> R["Lender ratings<br/>(only used with ≥ 3 reviews)"]
    R --> SC["Score each candidate (0–100)"]
    SC --> E{Exact?}
    E -- yes --> M[Matches, ranked]
    E -- "related / shares a word" --> AL[Alternatives, labelled]
    M --> OUT["Response: score, reasons, understood query"]
    AL --> OUT
```

| Component | Points | Notes |
|---|---|---|
| Relevance | 50 | title words 24, exact phrase 6, description words 6, synonym 8, category 6 |
| Availability | 25 | 25 if nobody else has asked for those dates, 18 if a pending request overlaps |
| Reputation | 10 | **only** when the lender has ≥ 3 reviews; otherwise left out |
| Location | 10 | not scored: no location data is stored |
| Freshness | 5 | listed within 7 / 30 / 90 days → 5 / 3 / 1 |

Components with no data are **left out of the maths**, not scored as zero: `score = earned / possible × 100`. A brand-new lender is never marked down for having no history, and a poorly rated lender ranks below an unrated one. Ordering uses the unrounded score, then relevance, newest listing and id, so equal-looking scores never reorder between calls. All weights live in `matching.config.js`. A listing is an **exact** match when every query word appears in its title/description or its title is a known synonym of the request; a chosen category is then required. Everything else relevant is an **alternative**.

## 11. Frontend

```mermaid
flowchart TB
    R["Router (createBrowserRouter)"] --> PL[PublicLayout]
    R --> PR[ProtectedRoute<br/>checks /auth/me]
    PR --> AL[AppLayout<br/>nav, bell, page transition]
    PL --> P1[Landing · Login · Register · 404]
    AL --> P2["Dashboard · Explore · Smart Match · Students<br/>Profile · My items · Items · Requests · Loan details · Notifications"]
    P2 --> F["features/*  (components, api, hooks)"]
    F --> Q[TanStack Query cache]
    Q --> H["lib/http.js<br/>fetch + credentials + CSRF header"]
    H --> API[(Express API)]
```

- **Server state lives in TanStack Query**; there is no global client store. The session is simply the `['auth','currentUser']` query, so a 401 anywhere returns the app to login.
- **Mutations invalidate by key prefix** (`requests`, `items`, `dashboard`, `notifications`, `students`), so the dashboard counts, the bell and profile ratings refresh after the action that changes them.
- **Feature folders** hold their own API functions, hooks, components and pages. Shared building blocks live in `components/ui` (`btn()` button styles, `PageHeader`, `Avatar`, skeletons, icons) so every page uses one vocabulary.
- **Every data page has the full set of states**: skeleton while loading, empty state with a next step, error state with retry, pending buttons, success feedback.
- **Motion is decorative and respectful**: entrances, layout animation on filters and tabs, count-ups and drawn rings. `MotionConfig reducedMotion="user"` and a CSS media query switch it off for people who ask.
- **Accessibility** is tested, not assumed: axe-core runs against 25 page views covering every route (WCAG 2.1 A/AA) and finds no violations.

## 12. Key decisions and trade-offs

| Decision | Alternative | Reason |
|---|---|---|
| Session in an `httpOnly` cookie | JWT in `localStorage` | Script cannot read the cookie, so XSS cannot steal the session. Cost: needs the CSRF guard, which is small |
| Custom-header + Origin CSRF check | CSRF tokens | A cross-site page cannot add `X-Requested-With` without a CORS preflight the API refuses; no token state to manage |
| 404 for forbidden reads | 403 | Does not confirm that a private resource exists |
| DTO allowlists | Omit-lists / `toJSON` | New model fields stay private by default |
| Soft-deleted items (`deletedAt`) | Hard delete | Past requests and reviews keep a real item to reference |
| Computed ratings and counts | Stored running totals | Nothing to drift or tamper with |
| Dictionary-based matching | LLM matching | Deterministic, explainable, testable, no personal data leaves the system |
| Transactions + lock counter | Optimistic retry in app code | Correctness is enforced by the database, and tested under real concurrency |
| Stateless JWT sessions | Server-side session store | Simpler to deploy; trade-off is that logout cannot revoke a stolen token (see [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)) |
