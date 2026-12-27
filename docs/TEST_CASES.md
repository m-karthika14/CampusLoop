# Test cases

The scenario register for CampusLoop. **Generated** from the test run recorded in [TEST_REPORT.md](TEST_REPORT.md) by `scripts/generate-test-docs.mjs`, so every row is a real test and every status is a real result. It is not edited by hand.

- **API** tests (Vitest + Supertest, in-memory MongoDB replica set) exercise rules directly through HTTP.
- **E2E** tests (Playwright, Chromium) drive the real UI against the real API.

## 1. Plan scenarios and the tests that prove them

Each scenario from the plan (§12.2) is mapped to the tests that cover it. If a mapped test is renamed or removed, the generator fails instead of silently keeping a stale claim.

| Area | Scenario | Covered by | Status |
|---|---|---|---|
| Authentication | Register with valid data | E2E-001 | Pass |
| Authentication | Duplicate email rejected | E2E-003 | Pass |
| Authentication | Invalid email rejected | API-003 | Pass |
| Authentication | Weak or invalid password rejected | API-004 | Pass |
| Authentication | Login with correct credentials | E2E-001 | Pass |
| Authentication | Login with incorrect credentials | E2E-004 | Pass |
| Authentication | Protected page redirects an unauthenticated user | E2E-005 | Pass |
| Authentication | Logout clears the session | API-218 | Pass |
| Student profiles | Student can update permitted profile fields | E2E-048 | Pass |
| Student profiles | Public profile shows active listings | E2E-053 | Pass |
| Student profiles | Public profile does not expose email or private data | API-294 | Pass |
| Student profiles | Directory search and pagination work | API-285 | Pass |
| Student profiles | Students find each other in the directory | E2E-051 | Pass |
| Items | Create a listing, required fields validated | E2E-033 | Pass |
| Items | Edit own listing | E2E-034 | Pass |
| Items | Cannot edit another user's listing | E2E-035 | Pass |
| Items | Deactivate and reactivate | E2E-036 | Pass |
| Items | Inactive listing excluded from Explore | E2E-036 | Pass |
| Items | Inactive listing excluded from Smart Match | API-087 | Pass |
| Items | Unsafe deletion during an active transaction rejected | API-265 | Pass |
| Explore | Active items appear | E2E-019 | Pass |
| Explore | Search returns matching results | E2E-020 | Pass |
| Explore | Category filter | E2E-021 | Pass |
| Explore | Condition filter | E2E-022 | Pass |
| Explore | Date filter excludes unavailable items | API-040, E2E-016 | Pass |
| Explore | Pagination | E2E-024 | Pass |
| Explore | Empty state | E2E-023 | Pass |
| Borrow requests | Request another student’s item | E2E-010 | Pass |
| Borrow requests | Cannot request own item | E2E-011 | Pass |
| Borrow requests | Invalid date range rejected | E2E-012 | Pass |
| Borrow requests | Lender approves | E2E-010 | Pass |
| Borrow requests | Lender rejects | E2E-013 | Pass |
| Borrow requests | Borrower cancels own pending request | E2E-014 | Pass |
| Borrow requests | Unauthorised student cannot decide | API-237 | Pass |
| Borrow requests | Duplicate pending request rejected | E2E-015 | Pass |
| Booking conflicts | Approved booking blocks overlapping dates | E2E-006 | Pass |
| Booking conflicts | Adjacent half-open ranges allowed | E2E-007 | Pass |
| Booking conflicts | Rejected request does not block | E2E-008 | Pass |
| Booking conflicts | Simultaneous approvals cannot both reserve | E2E-009 | Pass |
| Booking conflicts | Smart Match excludes unavailable listings | E2E-076 | Pass |
| Smart Match | Exact item match ranked highly | E2E-074 | Pass |
| Smart Match | Synonyms find expected listings | E2E-075 | Pass |
| Smart Match | Inactive, own and unavailable listings excluded | E2E-076 | Pass |
| Smart Match | Alternatives labelled clearly | E2E-077 | Pass |
| Smart Match | Ranking deterministic | E2E-078 | Pass |
| Smart Match | Match reasons displayed | E2E-074 | Pass |
| Handover and return | Only participants can confirm | E2E-030 | Pass |
| Handover and return | Both parties must confirm handover | E2E-027 | Pass |
| Handover and return | Return cannot start before handover | E2E-028 | Pass |
| Handover and return | Both parties must confirm return | E2E-027 | Pass |
| Handover and return | Completed only after both confirmations | API-259 | Pass |
| Handover and return | Repeated confirmation is idempotent | E2E-029 | Pass |
| Reviews and notifications | Review allowed only after completion | API-186 | Pass |
| Reviews and notifications | Duplicate review rejected | API-190 | Pass |
| Reviews and notifications | A user cannot review themselves or outsiders | API-189 | Pass |
| Reviews and notifications | Notification reaches the right recipient | API-135 | Pass |
| Reviews and notifications | Cannot read another user's notification | API-142 | Pass |
| Reviews and notifications | Mark-as-read updates the unread count | API-143 | Pass |
| Dashboard | Shows only the current user’s data | API-023 | Pass |
| Dashboard | Counts reflect persisted data | E2E-039 | Pass |
| Dashboard | Empty dashboard shows helpful empty states | E2E-038 | Pass |
| Dashboard | Actions navigate to the right workflow | E2E-042 | Pass |
| Quality and security | No console errors or server errors | E2E-057, E2E-058, E2E-059, E2E-060 | Pass |
| Quality and security | Layout fits phone and tablet | E2E-061, E2E-062 | Pass |
| Quality and security | Accessibility (WCAG 2.1 A/AA) | E2E-065, E2E-066, E2E-067 | Pass |
| Quality and security | Tampered, expired and forged tokens rejected | API-220, API-221, API-222, API-223 +4 | Pass |
| Quality and security | Cross-user access refused | API-237, API-238, API-239 | Pass |
| Quality and security | Injection attempts rejected | API-229, API-230, API-231, API-232 +4 | Pass |
| Quality and security | Secrets never logged | API-240 | Pass |

## 2. Full register

377 tests: 296 API, 81 E2E.

### API tests

#### `src/tests/auth.integration.test.js` (13)

| ID | Scenario | Result |
|---|---|---|
| API-001 | authentication › registers, hashes the password and sets an HttpOnly session cookie | Pass |
| API-002 | authentication › rejects a duplicate email | Pass |
| API-003 | authentication › rejects an invalid email | Pass |
| API-004 | authentication › rejects a weak password | Pass |
| API-005 | authentication › rejects a missing college | Pass |
| API-006 | authentication › rejects fields the client may not set | Pass |
| API-007 | authentication › keeps a session through login, me and logout | Pass |
| API-008 | authentication › gives the same answer for a wrong password and an unknown email | Pass |
| API-009 | authentication › rejects forged, expired and deactivated sessions | Pass |
| API-010 | authentication › blocks state-changing requests without the app header or from another origin | Pass |
| API-011 | authentication › limits repeated failed logins | Pass |
| API-012 | authentication › answers unreadable requests with a client error | Pass |
| API-013 | authentication › limits failed logins across many emails, including malformed ones | Pass |

#### `src/tests/dashboard.integration.test.js` (11)

| ID | Scenario | Result |
|---|---|---|
| API-014 | dashboard summary › requires a session | Pass |
| API-015 | dashboard summary › is all zeros and empty lists for a brand-new student | Pass |
| API-016 | dashboard summary › counts active, inactive and deleted listings correctly | Pass |
| API-017 | dashboard summary › counts incoming and outgoing requests from the right side | Pass |
| API-018 | dashboard summary › moves a request from pending to borrowing and lending once approved | Pass |
| API-019 | dashboard summary › does not count rejected or cancelled requests anywhere | Pass |
| API-020 | dashboard summary › reports completed and awaiting-action requests from their persisted status | Pass |
| API-021 | dashboard summary › lists only the confirmations this student still owes, from their own side | Pass |
| API-022 | dashboard summary › counts unread notifications and shows the latest few | Pass |
| API-023 | dashboard summary › only ever shows the signed-in student’s own data | Pass |
| API-024 | dashboard summary › is never cached | Pass |

#### `src/tests/dateRange.unit.test.js` (15)

| ID | Scenario | Result |
|---|---|---|
| API-025 | parseDateOnly › parses a valid date-only string as UTC midnight | Pass |
| API-026 | parseDateOnly › rejects 2026-02-30 | Pass |
| API-027 | parseDateOnly › rejects 2026-13-01 | Pass |
| API-028 | parseDateOnly › rejects 2026/01/05 | Pass |
| API-029 | parseDateOnly › rejects 05-01-2026 | Pass |
| API-030 | parseDateOnly › rejects not-a-date | Pass |
| API-031 | parseDateOnly › rejects | Pass |
| API-032 | parseDateOnly › rejects null | Pass |
| API-033 | parseDateOnly › rejects undefined | Pass |
| API-034 | todayUTC › returns UTC midnight, matching the UTC calendar date right now | Pass |
| API-035 | rangesOverlap › treats adjacent half-open ranges as non-overlapping | Pass |
| API-036 | rangesOverlap › detects a genuine overlap | Pass |
| API-037 | rangesOverlap › detects one range fully containing another | Pass |
| API-038 | rangesOverlap › treats identical ranges as overlapping | Pass |
| API-039 | rangesOverlap › treats clearly separate ranges as non-overlapping | Pass |

#### `src/tests/explore-availability.integration.test.js` (12)

| ID | Scenario | Result |
|---|---|---|
| API-040 | Explore date filter › leaves out items booked for any of the dates, and keeps the rest | Pass |
| API-041 | Explore date filter › shows everything when no dates are given | Pass |
| API-042 | Explore date filter › uses half-open dates: a booking that ends the day yours starts does not block it | Pass |
| API-043 | Explore date filter › does not treat a pending request as a booking | Pass |
| API-044 | Explore date filter › counts and paginates only the items that are free | Pass |
| API-045 | Explore date filter › can be combined with the category filter | Pass |
| API-046 | Explore date filter › rejects only a start date, naming the field | Pass |
| API-047 | Explore date filter › rejects only an end date, naming the field | Pass |
| API-048 | Explore date filter › rejects an end date that is not after the start, naming the field | Pass |
| API-049 | Explore date filter › rejects a start date in the past, naming the field | Pass |
| API-050 | Explore date filter › rejects a badly formatted date, naming the field | Pass |
| API-051 | Explore date filter › rejects a date that does not exist, naming the field | Pass |

#### `src/tests/foundation.integration.test.js` (5)

| ID | Scenario | Result |
|---|---|---|
| API-052 | application foundation › reports a healthy service with a connected database | Pass |
| API-053 | application foundation › returns the error envelope for unknown routes | Pass |
| API-054 | application foundation › rejects malformed JSON without leaking details | Pass |
| API-055 | application foundation › does not allow other origins through CORS | Pass |
| API-056 | application foundation › fails fast on missing configuration | Pass |

#### `src/tests/items.integration.test.js` (14)

| ID | Scenario | Result |
|---|---|---|
| API-057 | item listings › rejects an owner or status field in the create body instead of silently ignoring it | Pass |
| API-058 | item listings › says plainly which required fields are missing | Pass |
| API-059 | item listings › assigns the owner from the session and defaults a new listing to active | Pass |
| API-060 | item listings › rejects a missing title | Pass |
| API-061 | item listings › rejects an unknown category | Pass |
| API-062 | item listings › rejects an http (not https) image link | Pass |
| API-063 | item listings › lets only the owner update, change status, or delete a listing | Pass |
| API-064 | item listings › rejects an unknown status value and never changes state on failure | Pass |
| API-065 | item listings › hides an inactive listing from everyone but its owner, and a deleted one from everyone | Pass |
| API-066 | item listings › returns 404, not 403, for an item id that does not exist | Pass |
| API-067 | item listings › Explore › finds active items by text search, excludes inactive and other categories | Pass |
| API-068 | item listings › Explore › rejects an unknown category, condition or sort instead of ignoring it | Pass |
| API-069 | item listings › Explore › sorts, paginates and reports accurate totals | Pass |
| API-070 | item listings › excludes a deactivated user from being able to use the API at all | Pass |

#### `src/tests/matching.integration.test.js` (29)

| ID | Scenario | Result |
|---|---|---|
| API-071 | Smart Borrow Match API › access and validation › requires a session | Pass |
| API-072 | Smart Borrow Match API › access and validation › requires the CSRF header | Pass |
| API-073 | Smart Borrow Match API › access and validation › rejects no query | Pass |
| API-074 | Smart Borrow Match API › access and validation › rejects a one-letter query | Pass |
| API-075 | Smart Borrow Match API › access and validation › rejects an over-long query | Pass |
| API-076 | Smart Borrow Match API › access and validation › rejects a missing start date | Pass |
| API-077 | Smart Borrow Match API › access and validation › rejects a badly formatted date | Pass |
| API-078 | Smart Borrow Match API › access and validation › rejects a calendar date that does not exist | Pass |
| API-079 | Smart Borrow Match API › access and validation › rejects an unknown category | Pass |
| API-080 | Smart Borrow Match API › access and validation › rejects an unknown field | Pass |
| API-081 | Smart Borrow Match API › access and validation › rejects an end date that is not after the start date, and one in the past | Pass |
| API-082 | Smart Borrow Match API › access and validation › asks for a real description when the query is only filler words | Pass |
| API-083 | Smart Borrow Match API › matching › ranks an exact title match first and explains why | Pass |
| API-084 | Smart Borrow Match API › matching › finds listings through synonyms | Pass |
| API-085 | Smart Borrow Match API › matching › understands plurals and filler words in a natural request | Pass |
| API-086 | Smart Borrow Match API › matching › excludes the searcher’s own listings | Pass |
| API-087 | Smart Borrow Match API › matching › excludes inactive and deleted listings | Pass |
| API-088 | Smart Borrow Match API › availability › excludes a listing with an approved booking that overlaps the dates | Pass |
| API-089 | Smart Borrow Match API › availability › keeps a listing whose booking ends the day the search begins (half-open dates) | Pass |
| API-090 | Smart Borrow Match API › availability › keeps a listing with only a pending request, but ranks it below an uncontested one | Pass |
| API-091 | Smart Borrow Match API › availability › excludes a listing that a rejected or cancelled request once held | Pass |
| API-092 | Smart Borrow Match API › alternatives › labels related items as alternatives when nothing exact is free | Pass |
| API-093 | Smart Borrow Match API › alternatives › never offers an unavailable item as an alternative | Pass |
| API-094 | Smart Borrow Match API › alternatives › returns a helpful empty result when nothing relates at all | Pass |
| API-095 | Smart Borrow Match API › alternatives › does not pad exact results with weak same-category alternatives | Pass |
| API-096 | Smart Borrow Match API › alternatives › treats a chosen category as a requirement for exact matches | Pass |
| API-097 | Smart Borrow Match API › determinism and privacy › returns identical results, in identical order, for repeated searches | Pass |
| API-098 | Smart Borrow Match API › determinism and privacy › shows only public lender details and no ranking internals | Pass |
| API-099 | Smart Borrow Match API › determinism and privacy › echoes back what it understood so the student can correct it | Pass |

#### `src/tests/matching.unit.test.js` (35)

| ID | Scenario | Result |
|---|---|---|
| API-100 | scoring configuration › relevance points add up to the relevance budget | Pass |
| API-101 | scoring configuration › component budgets add up to the plan’s 100 points | Pass |
| API-102 | scoring configuration › keeps availability and freshness within their budgets | Pass |
| API-103 | text normalizer › lowercases, strips punctuation and accents, and collapses whitespace | Pass |
| API-104 | text normalizer › drops filler words but keeps the thing asked for | Pass |
| API-105 | text normalizer › treats plurals as the same word | Pass |
| API-106 | text normalizer › keeps model numbers | Pass |
| API-107 | text normalizer › copes with empty and non-string input | Pass |
| API-108 | synonym dictionary › has unique group ids and every related id exists | Pass |
| API-109 | synonym dictionary › uses only real item categories | Pass |
| API-110 | synonym dictionary › finds a kind of thing from a synonym | Pass |
| API-111 | synonym dictionary › matches multi-word terms and whole words only | Pass |
| API-112 | query profile › infers the category from what was asked for | Pass |
| API-113 | query profile › prefers a category the student chose over an inferred one | Pass |
| API-114 | query profile › remembers the student’s own words for the reasons | Pass |
| API-115 | scoring a listing › treats a title match as exact and quotes it back | Pass |
| API-116 | scoring a listing › ranks a title match above a description-only match | Pass |
| API-117 | scoring a listing › finds a listing through a synonym | Pass |
| API-118 | scoring a listing › still explains a synonym when another word in the query also matched the title | Pass |
| API-119 | scoring a listing › does not call a literal match a synonym | Pass |
| API-120 | scoring a listing › is not exact for a related kind of thing, but offers it as an alternative | Pass |
| API-121 | scoring a listing › is not exact for a different kind of thing in the same lab category | Pass |
| API-122 | scoring a listing › does not make an exact match of a listing outside the category the student chose | Pass |
| API-123 | scoring a listing › ignores a listing with nothing in common | Pass |
| API-124 | scoring a listing › flags a category-only match so it can be held back when better results exist | Pass |
| API-125 | scoring a listing › scores a contested listing lower than an open one, and says so only for the open one | Pass |
| API-126 | scoring a listing › rewards fresher listings by tier | Pass |
| API-127 | scoring a listing › does not penalise missing reputation or location data | Pass |
| API-128 | scoring a listing › turns a lender’s average into reputation points, and only counts them when given | Pass |
| API-129 | scoring a listing › ranks a poorly rated lender below an unrated one, and a well rated one above | Pass |
| API-130 | scoring a listing › keeps every score between 0 and 100 | Pass |
| API-131 | scoring a listing › gives the same answer every time for the same input | Pass |
| API-132 | ordering › orders by score, then relevance, then newest, then id | Pass |
| API-133 | ordering › uses the unrounded score, so equal-looking scores keep their true order | Pass |
| API-134 | ordering › is stable regardless of the order the database returned things in | Pass |

#### `src/tests/notifications.integration.test.js` (13)

| ID | Scenario | Result |
|---|---|---|
| API-135 | notifications › delivery on request events › tells the lender about a new request, and nobody else | Pass |
| API-136 | notifications › delivery on request events › tells the borrower when a request is approved or rejected | Pass |
| API-137 | notifications › delivery on request events › tells the lender when a borrower cancels | Pass |
| API-138 | notifications › delivery on request events › never puts an email address or the request message into a notification | Pass |
| API-139 | notifications › delivery on request events › does not notify anyone when the action itself fails | Pass |
| API-140 | notifications › delivery on request events › is idempotent: the same event is never delivered twice | Pass |
| API-141 | notifications › reading and privacy › requires a session for every endpoint | Pass |
| API-142 | notifications › reading and privacy › lets a student mark only their own notification as read | Pass |
| API-143 | notifications › reading and privacy › keeps the unread count in step and is safe to repeat | Pass |
| API-144 | notifications › reading and privacy › marks everything read for the caller only | Pass |
| API-145 | notifications › reading and privacy › filters to unread and paginates newest first | Pass |
| API-146 | notifications › reading and privacy › rejects bad ids, unknown filters and a missing CSRF header | Pass |
| API-147 | notifications › reading and privacy › is never cached | Pass |

#### `src/tests/requests.integration.test.js` (18)

| ID | Scenario | Result |
|---|---|---|
| API-148 | borrow requests › creates a pending request with the lender derived from the item, not the client | Pass |
| API-149 | borrow requests › creates a pending request and assigns the lender from the item owner | Pass |
| API-150 | borrow requests › rejects a self-borrow attempt | Pass |
| API-151 | borrow requests › rejects an end date before the start date | Pass |
| API-152 | borrow requests › rejects a start date in the past | Pass |
| API-153 | borrow requests › hides an inactive item from a borrower the same way the item API does (404, not a distinguishable 409) | Pass |
| API-154 | borrow requests › refuses to approve a request whose item was deactivated after the request was made | Pass |
| API-155 | borrow requests › rejects a duplicate pending request for the same item and exact dates | Pass |
| API-156 | borrow requests › keeps sent and received lists private to their own participant | Pass |
| API-157 | borrow requests › hides a request from anyone who is not one of its two participants | Pass |
| API-158 | borrow requests › lets only the lender decide, and only while pending | Pass |
| API-159 | borrow requests › rejects an arbitrary decision value instead of accepting any status | Pass |
| API-160 | borrow requests › lets only the borrower cancel their own pending request | Pass |
| API-161 | borrow requests › does not let rejected or cancelled requests block a new request for the same dates | Pass |
| API-162 | borrow requests › allows adjacent half-open ranges on the same item (one ends the day the next begins) | Pass |
| API-163 | borrow requests › approves at most one of two overlapping requests, even when decided at the same time | Pass |
| API-164 | borrow requests › refuses to deactivate or delete an item with an active approved booking | Pass |
| API-165 | borrow requests › allows deactivating an item once its only booking is rejected | Pass |

#### `src/tests/requestStateMachine.unit.test.js` (19)

| ID | Scenario | Result |
|---|---|---|
| API-166 | request state machine transitions › allows pending -> approved | Pass |
| API-167 | request state machine transitions › allows pending -> rejected | Pass |
| API-168 | request state machine transitions › allows pending -> cancelled | Pass |
| API-169 | request state machine transitions › allows approved -> handover_pending | Pass |
| API-170 | request state machine transitions › allows handover_pending -> borrowed | Pass |
| API-171 | request state machine transitions › allows borrowed -> return_pending | Pass |
| API-172 | request state machine transitions › allows return_pending -> completed | Pass |
| API-173 | request state machine transitions › allows nothing else, in any pairing of statuses | Pass |
| API-174 | request state machine transitions › never leaves a terminal state | Pass |
| API-175 | request state machine transitions › does not let a step be skipped | Pass |
| API-176 | who is who › tells the borrower from the lender and from a stranger | Pass |
| API-177 | who is who › works whether the participants are ids or populated users | Pass |
| API-178 | what each person can do next › has nothing for a stranger | Pass |
| API-179 | what each person can do next › asks the lender to decide a pending request, and the borrower to wait | Pass |
| API-180 | what each person can do next › asks both people to confirm the handover until they have | Pass |
| API-181 | what each person can do next › asks only the person who has not yet confirmed the handover | Pass |
| API-182 | what each person can do next › lets only the borrower start the return, and only the lender confirm it | Pass |
| API-183 | what each person can do next › has nothing left to do once a request is finished | Pass |
| API-184 | what each person can do next › counts only real confirmations as owed | Pass |

#### `src/tests/reviews.integration.test.js` (26)

| ID | Scenario | Result |
|---|---|---|
| API-185 | reviews and reputation › who may review, and when › requires a session and the CSRF header | Pass |
| API-186 | reviews and reputation › who may review, and when › is only allowed once the loan is complete | Pass |
| API-187 | reviews and reputation › who may review, and when › lets each participant review the other, once each | Pass |
| API-188 | reviews and reputation › who may review, and when › works out the reviewee from the transaction and refuses a body that names one | Pass |
| API-189 | reviews and reputation › who may review, and when › cannot be written by someone who was not part of the loan | Pass |
| API-190 | reviews and reputation › who may review, and when › rejects a second review of the same loan by the same person | Pass |
| API-191 | reviews and reputation › who may review, and when › holds even when two copies of the same review arrive at once | Pass |
| API-192 | reviews and reputation › who may review, and when › rejects no rating | Pass |
| API-193 | reviews and reputation › who may review, and when › rejects a rating of 0 | Pass |
| API-194 | reviews and reputation › who may review, and when › rejects a rating of 6 | Pass |
| API-195 | reviews and reputation › who may review, and when › rejects a fractional rating | Pass |
| API-196 | reviews and reputation › who may review, and when › rejects a rating sent as text | Pass |
| API-197 | reviews and reputation › who may review, and when › rejects an over-long comment | Pass |
| API-198 | reviews and reputation › who may review, and when › rejects no transaction | Pass |
| API-199 | reviews and reputation › who may review, and when › treats an empty comment as no comment, and an unknown id as not found | Pass |
| API-200 | reviews and reputation › notifications › tells the reviewed person, and only them, and names the stars but not the words | Pass |
| API-201 | reviews and reputation › notifications › does not notify anyone when the review is refused | Pass |
| API-202 | reviews and reputation › transaction details › shows both reviews and whether you can still write yours | Pass |
| API-203 | reviews and reputation › transaction details › does not offer a review before the loan is complete | Pass |
| API-204 | reviews and reputation › reputation › lists a student’s reviews newest first, with an average worked out from the real ones | Pass |
| API-205 | reviews and reputation › reputation › paginates and caps the page size | Pass |
| API-206 | reviews and reputation › reputation › shows no average, rather than a made-up one, for someone with no reviews | Pass |
| API-207 | reviews and reputation › reputation › needs a session and a real, active student | Pass |
| API-208 | reviews and reputation › reputation › puts the rating on the public profile and the directory, and the loan counts on the profile | Pass |
| API-209 | reviews and reputation › reputation › cannot be edited or removed by anyone, because there is no such endpoint | Pass |
| API-210 | reviews and reputation › Smart Match › uses a lender’s rating only once there are enough reviews behind it | Pass |

#### `src/tests/security.integration.test.js` (37)

| ID | Scenario | Result |
|---|---|---|
| API-211 | security › response headers › sends the standard security headers and does not advertise the framework | Pass |
| API-212 | security › response headers › never lets a private API response be cached | Pass |
| API-213 | security › cross-origin access › allows the app’s own origin, with credentials | Pass |
| API-214 | security › cross-origin access › does not grant any other origin access | Pass |
| API-215 | security › cross-origin access › refuses a state-changing request from another origin even with the right header | Pass |
| API-216 | security › session cookie › is httpOnly and SameSite=Lax | Pass |
| API-217 | security › session cookie › is also Secure in production | Pass |
| API-218 | security › session cookie › is removed on logout | Pass |
| API-219 | security › session tokens › accepts a correctly signed token | Pass |
| API-220 | security › session tokens › rejects a token signed with a different secret | Pass |
| API-221 | security › session tokens › rejects a token already expired | Pass |
| API-222 | security › session tokens › rejects a token from a different issuer | Pass |
| API-223 | security › session tokens › rejects a token using a different algorithm | Pass |
| API-224 | security › session tokens › rejects a token with the signature stripped (alg none) | Pass |
| API-225 | security › session tokens › rejects a token without a subject | Pass |
| API-226 | security › session tokens › rejects a token for a user that does not exist | Pass |
| API-227 | security › session tokens › rejects a token that is not a token at all | Pass |
| API-228 | security › session tokens › stops working as soon as the account is deactivated | Pass |
| API-229 | security › injection and malformed input › does not let a login body smuggle in a Mongo operator | Pass |
| API-230 | security › injection and malformed input › rejects an operator object in the search query | Pass |
| API-231 | security › injection and malformed input › rejects an operator object in the category query | Pass |
| API-232 | security › injection and malformed input › rejects an operator object in the students query | Pass |
| API-233 | security › injection and malformed input › rejects an operator object in the notifications query | Pass |
| API-234 | security › injection and malformed input › answers malformed JSON with a safe message and no internals | Pass |
| API-235 | security › injection and malformed input › refuses an oversized body | Pass |
| API-236 | security › injection and malformed input › gives unknown routes the standard error envelope | Pass |
| API-237 | security › one student cannot reach another’s private data › hides a request from outsiders on every route that takes its id | Pass |
| API-238 | security › one student cannot reach another’s private data › keeps a request out of everyone else’s lists and dashboard | Pass |
| API-239 | security › one student cannot reach another’s private data › never returns a password hash, even on the account’s own pages | Pass |
| API-240 | security › logging › never writes cookies, tokens or passwords to the log | Pass |
| API-241 | security › environment validation › accepts a complete configuration | Pass |
| API-242 | security › environment validation › refuses to start with a missing secret, without printing the secret | Pass |
| API-243 | security › environment validation › refuses to start with a short secret, without printing the secret | Pass |
| API-244 | security › environment validation › refuses to start with a missing database, without printing the secret | Pass |
| API-245 | security › environment validation › refuses to start with a database that is not MongoDB, without printing the secret | Pass |
| API-246 | security › environment validation › refuses to start with a client origin that is not a URL, without printing the secret | Pass |
| API-247 | security › environment validation › refuses to start with an out-of-range port, without printing the secret | Pass |

#### `src/tests/transactions.integration.test.js` (20)

| ID | Scenario | Result |
|---|---|---|
| API-248 | handover and return › access › requires a session and the CSRF header on all three actions | Pass |
| API-249 | handover and return › access › treats anyone outside the transaction as if it does not exist | Pass |
| API-250 | handover and return › handover › cannot be confirmed before approval, or for a request that was turned down | Pass |
| API-251 | handover and return › handover › needs both people: the first confirmation only waits for the other | Pass |
| API-252 | handover and return › handover › works whichever person confirms first | Pass |
| API-253 | handover and return › handover › is safe to repeat: same state, no second event, nothing corrupted | Pass |
| API-254 | handover and return › handover › tells both people once the handover is complete | Pass |
| API-255 | handover and return › handover › survives both people confirming at the very same moment | Pass |
| API-256 | handover and return › return › cannot start before the handover is complete | Pass |
| API-257 | handover and return › return › can only be started by the borrower | Pass |
| API-258 | handover and return › return › moves to return_pending when the borrower starts it, and tells the lender | Pass |
| API-259 | handover and return › return › is not completed by the borrower alone, however many times they confirm | Pass |
| API-260 | handover and return › return › cannot be confirmed by the lender before the borrower has started it | Pass |
| API-261 | handover and return › return › completes only once the lender confirms, and tells both people | Pass |
| API-262 | handover and return › return › is safe to repeat after completion | FAIL |
| API-263 | handover and return › return › cannot be confirmed for a request that never became a loan | Pass |
| API-264 | handover and return › effects on the rest of the app › keeps the dates blocked while the item is out, and frees them once it is back | Pass |
| API-265 | handover and return › effects on the rest of the app › stops the lender deleting or pausing an item while it is out on loan, but not afterwards | Pass |
| API-266 | handover and return › effects on the rest of the app › tells each person what they can do next, as seen from their own side | Pass |
| API-267 | handover and return › effects on the rest of the app › counts a finished loan for both people on their profiles | Pass |

#### `src/tests/users.integration.test.js` (29)

| ID | Scenario | Result |
|---|---|---|
| API-268 | profiles and the student directory › own profile › requires a session | Pass |
| API-269 | profiles and the student directory › own profile › returns the own profile without the password hash | Pass |
| API-270 | profiles and the student directory › own profile › updates the permitted fields | Pass |
| API-271 | profiles and the student directory › own profile › clears an optional field when it is sent empty or null | Pass |
| API-272 | profiles and the student directory › own profile › rejects email instead of silently ignoring it | Pass |
| API-273 | profiles and the student directory › own profile › rejects isActive instead of silently ignoring it | Pass |
| API-274 | profiles and the student directory › own profile › rejects passwordHash instead of silently ignoring it | Pass |
| API-275 | profiles and the student directory › own profile › rejects an unknown field instead of silently ignoring it | Pass |
| API-276 | profiles and the student directory › own profile › rejects a too-short name | Pass |
| API-277 | profiles and the student directory › own profile › rejects an http avatar link | Pass |
| API-278 | profiles and the student directory › own profile › rejects a non-url avatar | Pass |
| API-279 | profiles and the student directory › own profile › rejects an over-long bio | Pass |
| API-280 | profiles and the student directory › own profile › rejects a study year out of range | Pass |
| API-281 | profiles and the student directory › own profile › rejects a fractional study year | Pass |
| API-282 | profiles and the student directory › own profile › cannot be updated without the CSRF header | Pass |
| API-283 | profiles and the student directory › student directory › requires a session | Pass |
| API-284 | profiles and the student directory › student directory › lists students with only public fields | Pass |
| API-285 | profiles and the student directory › student directory › searches by name, college and department, case-insensitively | Pass |
| API-286 | profiles and the student directory › student directory › treats the search text literally, not as a pattern | Pass |
| API-287 | profiles and the student directory › student directory › filters by department and study year | Pass |
| API-288 | profiles and the student directory › student directory › offers the known departments as filter choices | Pass |
| API-289 | profiles and the student directory › student directory › paginates and caps the page size | Pass |
| API-290 | profiles and the student directory › student directory › rejects unknown query parameters | Pass |
| API-291 | profiles and the student directory › student directory › hides deactivated accounts | Pass |
| API-292 | profiles and the student directory › public student profile › requires a session | Pass |
| API-293 | profiles and the student directory › public student profile › shows public details and only active, undeleted listings | Pass |
| API-294 | profiles and the student directory › public student profile › never exposes the email or other private data | Pass |
| API-295 | profiles and the student directory › public student profile › returns 404 for a malformed id | Pass |
| API-296 | profiles and the student directory › public student profile › returns 404 for an unknown id | Pass |

### End-to-end tests

#### `auth.spec.js` (5)

| ID | Scenario | Result |
|---|---|---|
| E2E-001 | register, stay signed in after reload, log out and log back in | Pass |
| E2E-002 | mismatched passwords are not submitted | Pass |
| E2E-003 | a duplicate email is rejected | Pass |
| E2E-004 | wrong credentials show a generic message | Pass |
| E2E-005 | an ended session returns to login with a message | Pass |

#### `booking-conflicts.spec.js` (4)

| ID | Scenario | Result |
|---|---|---|
| E2E-006 | an approved booking blocks a new request for overlapping dates | Pass |
| E2E-007 | adjacent half-open ranges on the same item can both be approved | Pass |
| E2E-008 | a rejected request does not block the same dates afterwards | Pass |
| E2E-009 | only one of two simultaneously-approved overlapping requests succeeds | Pass |

#### `borrow-requests.spec.js` (6)

| ID | Scenario | Result |
|---|---|---|
| E2E-010 | borrower can request an item, lender can approve it | Pass |
| E2E-011 | a student cannot request their own item | Pass |
| E2E-012 | an invalid date range is rejected | Pass |
| E2E-013 | lender can reject a request | Pass |
| E2E-014 | borrower can cancel their own pending request | Pass |
| E2E-015 | a duplicate pending request for the same item and dates is rejected | Pass |

#### `explore-availability.spec.js` (3)

| ID | Scenario | Result |
|---|---|---|
| E2E-016 | the date filter hides items booked for those dates and brings them back when cleared | Pass |
| E2E-017 | one date alone does not filter, and the page says what is needed | Pass |
| E2E-018 | an end date before the start is explained next to the filter | Pass |

#### `explore.spec.js` (6)

| ID | Scenario | Result |
|---|---|---|
| E2E-019 | active items appear in Explore | Pass |
| E2E-020 | search finds matching items only | Pass |
| E2E-021 | category filter narrows results | Pass |
| E2E-022 | condition filter narrows results | Pass |
| E2E-023 | shows an empty state when nothing matches | Pass |
| E2E-024 | pagination moves between pages | Pass |

#### `foundation.spec.js` (2)

| ID | Scenario | Result |
|---|---|---|
| E2E-025 | landing page reaches the API | Pass |
| E2E-026 | unknown address shows the not-found page | Pass |

#### `handover-return.spec.js` (6)

| ID | Scenario | Result |
|---|---|---|
| E2E-027 | the whole loan, step by step, from both sides | Pass |
| E2E-028 | nobody can skip a step: no return before the handover, no completing it alone | Pass |
| E2E-029 | confirming twice is harmless | Pass |
| E2E-030 | only the two people on the loan can open it | Pass |
| E2E-031 | the dashboard and notifications lead each person to the step they owe | Pass |
| E2E-032 | the request lists point to the loan page and say whose turn it is | Pass |

#### `items.spec.js` (5)

| ID | Scenario | Result |
|---|---|---|
| E2E-033 | create a listing with required fields validated | Pass |
| E2E-034 | owner can edit their own listing | Pass |
| E2E-035 | another student cannot edit, deactivate or delete someone else’s listing | Pass |
| E2E-036 | owner can deactivate a listing and it leaves Explore | Pass |
| E2E-037 | owner can delete a listing and it disappears everywhere | Pass |

#### `notifications-dashboard.spec.js` (10)

| ID | Scenario | Result |
|---|---|---|
| E2E-038 | dashboard › a brand-new student sees zeros and helpful empty states | Pass |
| E2E-039 | dashboard › counts reflect what is really saved | Pass |
| E2E-040 | dashboard › a lender sees who is waiting and can jump straight to the request | Pass |
| E2E-041 | dashboard › an approved booking shows under Coming up for both people, with the right role | Pass |
| E2E-042 | dashboard › a tile leads to the page that handles it | Pass |
| E2E-043 | dashboard › shows only the signed-in student’s own data | Pass |
| E2E-044 | notifications › a new request reaches the lender, shows on the bell, and reading it clears the count | Pass |
| E2E-045 | notifications › the borrower is told about the decision | Pass |
| E2E-046 | notifications › unread filter, mark-all-as-read and empty states | Pass |
| E2E-047 | notifications › another student never sees someone else’s notifications | Pass |

#### `profiles.spec.js` (8)

| ID | Scenario | Result |
|---|---|---|
| E2E-048 | a student can update their profile and the change persists | Pass |
| E2E-049 | save is disabled until something changes, and a bad photo link is explained | Pass |
| E2E-050 | the live preview follows what is typed | Pass |
| E2E-051 | students can find each other in the directory and open a public profile | Pass |
| E2E-052 | the directory narrows by department and shows an empty state | Pass |
| E2E-053 | a public profile lists active items only | Pass |
| E2E-054 | your own public profile offers a way to edit it | Pass |
| E2E-055 | an unknown student shows a friendly message | Pass |

#### `quality.spec.js` (12)

| ID | Scenario | Result |
|---|---|---|
| E2E-056 | the mobile menu opens, lists every destination and closes after choosing one | Pass |
| E2E-057 | no console errors, warnings or server errors › on every public page | Pass |
| E2E-058 | no console errors, warnings or server errors › on every page a lender uses | Pass |
| E2E-059 | no console errors, warnings or server errors › on every page a borrower uses | Pass |
| E2E-060 | no console errors, warnings or server errors › through a Smart Match search and a request being sent | Pass |
| E2E-061 | layout on a phone › public pages fit the screen | Pass |
| E2E-062 | layout on a phone › app pages fit the screen | Pass |
| E2E-063 | layout on a tablet › public pages fit the screen | Pass |
| E2E-064 | layout on a tablet › app pages fit the screen | Pass |
| E2E-065 | accessibility (WCAG 2.1 A and AA, automated checks) › public pages | Pass |
| E2E-066 | accessibility (WCAG 2.1 A and AA, automated checks) › pages a lender uses | Pass |
| E2E-067 | accessibility (WCAG 2.1 A and AA, automated checks) › pages a borrower uses | Pass |

#### `reviews.spec.js` (6)

| ID | Scenario | Result |
|---|---|---|
| E2E-068 | both people can review each other once the loan is complete | Pass |
| E2E-069 | a rating is required, and the form says so | Pass |
| E2E-070 | there is no review form until the loan is complete | Pass |
| E2E-071 | a review shows on the lender’s profile with an average, and on their card in the directory | Pass |
| E2E-072 | the reviewed person is told, and the notification opens their profile | Pass |
| E2E-073 | someone outside the loan cannot review it | Pass |

#### `smart-match.spec.js` (8)

| ID | Scenario | Result |
|---|---|---|
| E2E-074 | an exact match is ranked first, labelled, and explained | Pass |
| E2E-075 | synonyms find the expected listing | Pass |
| E2E-076 | your own, inactive and unavailable listings are left out | Pass |
| E2E-077 | related items are shown as clearly labelled alternatives | Pass |
| E2E-078 | the same search gives the same order every time | Pass |
| E2E-079 | asking for something nobody has gives a helpful message | Pass |
| E2E-080 | bad input is explained next to the field | Pass |
| E2E-081 | a match leads to the request form with the searched dates filled in | Pass |
