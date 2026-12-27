# Security

This records the security decisions in CampusLoop, **how each was verified**, and the risks that remain. Residual risks are listed honestly in §8, not hidden.

## 1. What is being protected

| Asset | Threat |
|---|---|
| Student accounts and sessions | Credential stuffing, session theft, forged tokens |
| Private data (email, requests, notifications, loan state) | A student reading or changing another student's data |
| Booking integrity | Double-booking an item; skipping steps of a loan |
| The database | Injection through user-controlled input |
| Students' privacy | Leaking personal data through logs, headers, images or third parties |

## 2. Authentication and sessions

| Control | Implementation | Verified by |
|---|---|---|
| Password storage | bcryptjs, cost 12; `passwordHash` is `select: false` and in no DTO | `users`, `security` tests assert no hash in any response |
| Password policy | 8+ characters, a letter and a number, ≤ 72 bytes (bcrypt's limit) | `auth` tests |
| Session | JWT (HS256) in an `httpOnly` cookie; `SameSite=Lax`; `Secure` in production | `security`: cookie flags dev and production |
| Token validation | Algorithm **pinned** to HS256, issuer checked, expiry enforced, subject required | `security`: rejects wrong secret, expired, wrong issuer, wrong algorithm, `alg: none`, no subject, unknown user, garbage |
| Deactivated accounts | The user is loaded on **every** request; `isActive: false` is a 401 immediately | `security`: token stops working after deactivation |
| Login failures | One message for wrong email or wrong password; a dummy bcrypt comparison keeps the timing equal | `auth` tests |
| Brute force | Failed logins limited per address and per address + email; registration limited | `auth` rate-limit tests |
| Identity | The user id always comes from the verified token, never from a request body | every `strictObject` schema |

## 3. Authorization

One rule everywhere: **the owner check is part of the query, and a resource you may not see is a 404, not a 403** (a 403 would confirm it exists).

| Resource | Rule |
|---|---|
| Item edit / status / delete | Owner only (403 for a signed-in non-owner) |
| Inactive item | Visible only to its owner |
| Request detail, decision, cancel, handover, return | Participants only; strangers get 404 |
| Lender-only / borrower-only actions | Approving needs the lender; starting a return needs the borrower |
| Notifications | `findOne({ _id, recipient: you })`; another student's id is 404 |
| Reviews | Participants of a **completed** loan only; reviewee derived from the loan |
| Dashboard, lists | Every query filtered by the caller in the database filter |

**Verified by:** `security` (a stranger is refused on every route that takes a request id; lists and dashboard never contain another student's data), `transactions`, `reviews`, `notifications`, `dashboard` and the browser tests where a second student is refused.

## 4. Input handling

- **Strict schemas (Zod) on every body and query.** Unknown fields are rejected, so mass-assignment (`isActive`, `owner`, `status`, `reviewee`, `average`, `role`) fails with a 400 rather than being ignored.
- **No raw user objects reach Mongo.** Every value is parsed to a string, number or enum first. Operator payloads (`{"$gt": ""}`, `?search[$ne]=x`) are rejected. The directory search escapes regex characters.
- **Ids** in routes are checked with `isValidObjectId` before use; a bad id is a 404.
- **Dates** are validated as real calendar dates (`2026-02-30` is refused), ranges and past dates are checked on the server.
- **Pagination** is bounded (`limit` ≤ 50).
- **Body size** is capped at 100 kB (413).
- **Links** (`imageUrl`, `avatarUrl`) must be `https://`; `javascript:` and `http:` are refused.

**Verified by:** `security` (operator injection, oversize body, malformed JSON), `users`, `items`, `reviews`, `requests`, `matching` tests.

## 5. Browser and transport security

| Control | Where |
|---|---|
| Security headers (`helmet`) | API |
| CORS: one explicit origin, with credentials | API |
| CSRF: `X-Requested-With` header **and** matching `Origin` on every state-changing request | API (`csrfProtection`) |
| `Cache-Control: no-store` on every API response | API |
| Content Security Policy: `default-src 'self'`; scripts and styles from self only; `frame-ancestors 'none'`; `object-src 'none'`; `connect-src 'self'` | `client/vercel.json` |
| `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` | `client/vercel.json` |
| User-supplied images load with `referrerPolicy="no-referrer"` and `loading="lazy"` | client |
| No `dangerouslySetInnerHTML` or `eval` anywhere; all user text is rendered as React text | client |

**Why the CSRF guard works.** A page on another site can make the browser send our cookie, but it cannot add a custom header without a CORS preflight, and the API only allows its own origin. A request without the header, or from another origin, is a 403.

**CSP was tested against the real production build**, not assumed: the built app was served with exactly the headers from `vercel.json`, then registration and eight pages were visited while listening for `securitypolicyviolation` events and console errors. That check found a real problem (Vite inlines a small font as a `data:` URI, which a strict `font-src` blocks), now fixed with `font-src 'self' data:`. No `unsafe-inline` or `unsafe-eval` is needed.

## 6. Secrets, configuration, privacy

- **No secret is committed.** `.env` files are git-ignored; only `.env.example` (names, no values) is tracked. Render generates `JWT_SECRET`; `MONGODB_URI` is entered in the dashboard (`sync: false`).
- **Environment is validated at startup** (`config/env.js`): the process refuses to start without a 32+ character `JWT_SECRET`, a MongoDB connection string and a valid client origin, and the error names variables and reasons but **never prints values** (tested).
- **Logs are redacted.** `req.headers.cookie`, `req.headers.authorization` and `set-cookie` are removed; request bodies are never logged. A test sends a real session cookie, bearer header and password through the app and asserts none appears in the log output.
- **Public profiles** are built from an allowlist: name, college, department, year, bio, avatar, join date, rating, counts. Never email.
- **Notifications and reviews** carry names, item titles and dates only. A review notification states the stars, not the comment; request messages appear only to the two participants.
- **No third-party data sharing.** Smart Match is a local, deterministic engine; no personal data is sent to any AI service.

## 7. Business-logic protection

| Threat | Defence | Test |
|---|---|---|
| Borrow your own item | Rejected | requests |
| Double-book an item | Approval re-checks overlap inside a transaction; a lock counter forces concurrent approvals to serialise | `booking-conflicts` (e2e), `requests` |
| Approve a request for an item deactivated meanwhile | Approval re-checks the item is active and not deleted | requests |
| Learn that a hidden item exists | Inactive and deleted items are the same 404 to a non-owner | requests |
| Skip or reorder a loan step | One state machine; every pair of statuses is tested | `requestStateMachine`, `transactions` |
| Complete a loan alone | Needs the lender's confirmation; the borrower repeating changes nothing | transactions |
| Two people confirming at once | Transaction + write-conflict retry; a test fires both together | transactions |
| Review twice, or someone else's loan, or before completion | Unique index + server checks; concurrent duplicates yield one review | reviews |
| Forge a rating | Averages are computed from reviews; no endpoint or field accepts one | reviews |
| Notify twice on a retry | Upsert on a unique `dedupeKey`; notification is in the same transaction | notifications, transactions |

## 8. Residual risks and known gaps

These are deliberate trade-offs or not yet addressed. None is hidden by the tests.

1. **Logout does not revoke a stolen token.** Sessions are stateless JWTs; logout clears the cookie, but a copied token stays valid until it expires (24 hours by default). The mitigations are the `httpOnly` cookie (script cannot read it), the short lifetime, and the per-request `isActive` check. A server-side session store or token denylist would close this.
2. **Registration reveals whether an email exists** (`409 already registered`). Login does not. This is a common usability trade-off; closing it needs email verification, which is out of scope.
3. **No email verification or password reset.** There is no email service in the MVP, so ownership of the address is not proven and a forgotten password cannot be recovered.
4. **No account lockout or CAPTCHA.** Brute force is limited by rate limiting only.
5. **Rate limiting depends on the client address.** Behind Vercel and Render the API may see a shared proxy address; `TRUST_PROXY_HOPS` is `1` on purpose and must not be raised blindly (see [DEPLOYMENT.md](DEPLOYMENT.md#6-check-the-rate-limit-address)). Only registration, login and Smart Match are limited; there is no global API limiter.
6. **User-supplied image links can point at any `https` host**, so a student can make other students' browsers fetch from a host they choose (it cannot run script, and the referrer is suppressed). Hosting uploads ourselves would remove this.
7. **The CSP applies to the Vercel-served app.** The API itself returns only JSON with helmet's defaults.
8. **No two-factor authentication.**
9. **Dependency advisories** are checked at the time of writing (see [TEST_REPORT.md](TEST_REPORT.md)) and by the provided (not yet enabled) CI workflow (`npm audit --omit=dev`, failing on high severity), but a new advisory can appear at any time.

## 9. Dependency status

`npm audit` reports **0 vulnerabilities** (production and development). During this review it reported 3 critical advisories in `mongodb-memory-server`, a **test-only** package; the production database driver was already patched. The test package was upgraded to clear them and the full suite re-run.

## 10. Reporting a problem

This is an assessment project. If you find a vulnerability, please open an issue on the repository without including real credentials or personal data.
