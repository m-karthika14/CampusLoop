# API reference

Base path: `/api/v1`. All bodies are JSON. This document lists the endpoints **as implemented**; the example responses were captured from the running API (ids and timestamps shortened).

- [Conventions](#conventions)
- [Auth](#auth) · [Students and profile](#students-and-profile) · [Items](#items) · [Borrow requests and loans](#borrow-requests-and-loans) · [Smart Match](#smart-match) · [Reviews](#reviews) · [Notifications](#notifications) · [Dashboard](#dashboard) · [Health](#health)

## Conventions

### Authentication

Sign in with `POST /auth/login` (or `/auth/register`). The API sets an `httpOnly` cookie named `campusloop_session` (`SameSite=Lax`, `Secure` in production, 24 hour default lifetime). There is no token in the response body: the browser sends the cookie itself. Every endpoint except `register`, `login`, `logout` and `health` requires it.

### CSRF guard

Because the session is a cookie, every **state-changing** request (`POST`, `PATCH`, `PUT`, `DELETE`) must carry the header

```
X-Requested-With: campusloop
```

and, if the browser sends an `Origin`, it must be the app's own origin. Otherwise the API answers `403 Request blocked`. `GET` requests are unaffected.

### Response envelope

```json
{ "success": true, "data": { } }
```

```json
{ "success": false, "message": "A safe, human-readable message", "errors": [ { "field": "title", "message": "Title is too short" } ] }
```

`errors` is non-empty only for validation failures (400). Missing required fields read `This field is required`.

### Status codes

| Code | Meaning |
|---|---|
| 200 / 201 / 204 | Success / created / deleted with no body |
| 400 | Validation failed or malformed JSON |
| 401 | Not signed in, or the session is invalid or expired |
| 403 | CSRF guard, or you are a participant doing something your role may not (e.g. a lender starting a return) |
| 404 | Not found, **or not yours to see**: a private resource looks identical to one that does not exist |
| 409 | The action conflicts with the current state (booking overlap, wrong step, duplicate review) |
| 413 | Body larger than 100 kB |
| 429 | Rate limited |
| 500 | Unexpected error (generic message; details only in the server log) |

### Pagination

List endpoints accept `page` (≥ 1) and `limit` (1–50, default 12) and return `page`, `limit`, `total`, `totalPages` alongside the list. The list key is named for what it holds (`items`, `students`, `requests`, `notifications`, `reviews`).

### Validation

Request bodies and query strings are validated with strict schemas: **an unknown field is a 400**, not silently ignored. Operator objects such as `?search[$ne]=x` are rejected.

### Caching and rate limits

Every API response carries `Cache-Control: no-store`. Rate limits (per client address): registration 30/hour; failed logins 100/15 min per address and 10/15 min per address + email; Smart Match 30/minute.

---

## Auth

| Method | Path | Auth | Purpose |
|---|---|:-:|---|
| POST | `/auth/register` | – | Create an account and sign in (201) |
| POST | `/auth/login` | – | Sign in |
| POST | `/auth/logout` | – | Clear the session cookie (204) |
| GET | `/auth/me` | ✔ | The signed-in student |

**Register body**

| Field | Rules |
|---|---|
| `name` | 2–80 characters |
| `email` | valid address; stored lower-case; unique |
| `password` | 8+ characters, at most 72 bytes, at least one letter and one number |
| `college` | 2–120 characters |
| `department` | optional, 2–120 |
| `studyYear` | optional integer 1–6 |

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "6b31…da", "name": "Meera Nair", "email": "meera@example.edu",
      "college": "Northfield College", "department": "Physics", "studyYear": 3,
      "bio": null, "avatarUrl": null, "memberSince": "2026-12-27T12:48:06.150Z"
    }
  }
}
```

A duplicate email is `409 An account with this email already exists`. A wrong email **or** password is always the same `401 Email or password is incorrect`, and takes the same time either way.

```json
{ "success": false, "message": "Please check the highlighted fields",
  "errors": [ { "field": "name", "message": "Name is too short" },
              { "field": "password", "message": "Use at least 8 characters" } ] }
```

## Students and profile

| Method | Path | Purpose |
|---|---|---|
| GET | `/users/me` | Own profile (includes email) |
| PATCH | `/users/me` | Update own profile |
| GET | `/users/me/items` | Own listings, including inactive |
| GET | `/students` | Directory: `page`, `limit`, `search` (name, college or department), `department`, `studyYear` |
| GET | `/students/:studentId` | Public profile, active listings, loan counts |
| GET | `/students/:studentId/reviews` | A student's reviews and rating |

**`PATCH /users/me`**: any of `name`, `college`, `department`, `studyYear`, `bio` (≤ 500), `avatarUrl` (https only). Send `""` or `null` to clear an optional field. `email`, `passwordHash`, `isActive` or any other field is a 400.

**Public student** (never includes email or account fields; deactivated accounts are 404):

```json
{
  "success": true,
  "data": {
    "student": {
      "id": "6b31…da", "name": "Meera Nair", "college": "Northfield College",
      "department": "Physics", "studyYear": 3, "bio": "I lend lab gear and a calculator.",
      "avatarUrl": null, "memberSince": "2026-12-27T12:48:06.150Z",
      "rating": { "average": null, "count": 0 }
    },
    "items": [ { "id": "6b31…dc", "title": "Casio fx-991EX Scientific Calculator", "category": "Study Equipment", "condition": "Like New", "imageUrl": null, "status": "active", "owner": { "id": "6b31…da", "name": "Meera Nair" }, "createdAt": "…" } ],
    "stats": { "lent": 0, "borrowed": 0 }
  }
}
```

`rating` is calculated from real reviews on every call. `stats` counts only loans that reached `completed`. The directory also returns `departments` (distinct values, for filter chips) next to `students`.

## Items

| Method | Path | Purpose |
|---|---|---|
| GET | `/items` | Explore active listings: `search`, `category`, `condition`, `sort` (`newest` \| `title`), `startDate` + `endDate` (optional), `page`, `limit` |
| POST | `/items` | Create a listing (201) |
| GET | `/items/:itemId` | Details (inactive listings are visible only to their owner) |
| PATCH | `/items/:itemId` | Edit (owner only) |
| PATCH | `/items/:itemId/status` | `{ "status": "active" \| "inactive" }` (owner only) |
| DELETE | `/items/:itemId` | Soft delete (owner only, 204) |

**Create / edit body**

| Field | Rules |
|---|---|
| `title` | 3–120 |
| `description` | 10–2000 |
| `category` | `Books`, `Electronics`, `Study Equipment`, `Lab Equipment`, `Sports`, `Photography`, `Event Equipment`, `Other` |
| `condition` | `New`, `Like New`, `Good`, `Fair` |
| `imageUrl` | optional, `https://` only, ≤ 2048 |
| `availabilityNote` | 5–300 |
| `lendingInstructions` | optional, ≤ 300 |

**Date filter.** Give both `startDate` and `endDate` (`YYYY-MM-DD`, half-open like requests) to list only items **not booked** for any of those dates. A booking blocks only while it is `approved`, `handover_pending`, `borrowed` or `return_pending`; a pending request does not. Excluded items are removed before pagination, so `total` and `totalPages` count only what is free. One date alone, an end that is not after the start, or a start in the past is a `400` naming the field.

`owner` and `status` are never accepted on create or edit: the owner is the signed-in student and a new listing is always `active`. An item with an active booking cannot be deactivated or deleted (409).

## Borrow requests and loans

A **request** and a **transaction** are the same record at different stages. See the [lifecycle](ARCHITECTURE.md#6-the-loan-lifecycle).

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/requests` | borrower | Request an item for a date range (201) |
| GET | `/requests/sent` | borrower | Requests you made |
| GET | `/requests/received` | lender | Requests for your items |
| GET | `/requests/:requestId` | participant | Details, confirmations, reviews |
| PATCH | `/requests/:requestId/decision` | lender | `{ "decision": "approved" \| "rejected" }` |
| POST | `/requests/:requestId/cancel` | borrower | Cancel your own pending request |
| POST | `/requests/:requestId/handover-confirmations` | either | Confirm the item changed hands |
| POST | `/requests/:requestId/return-initiation` | borrower | Say the item is returned |
| POST | `/requests/:requestId/return-confirmations` | lender | Confirm the item is back |

**Create body:** `itemId`, `startDate`, `endDate` (`YYYY-MM-DD`, real calendar dates; the end must be after the start and the start not in the past), optional `message` (≤ 500). Dates are half-open: a booking ending on the 7th does not conflict with one starting on the 7th.

Refused with: `403` your own item; `404` an inactive or deleted item; `409` the dates overlap an approved or in-progress booking, or you already have an identical pending request.

**A request, as the borrower sees it:**

```json
{
  "success": true,
  "data": {
    "request": {
      "id": "6b31…dd",
      "item": { "id": "6b31…dc", "title": "Casio fx-991EX Scientific Calculator", "imageUrl": null, "category": "Study Equipment" },
      "borrower": { "id": "6b31…db", "name": "Arjun Rao" },
      "lender": { "id": "6b31…da", "name": "Meera Nair" },
      "startDate": "2027-01-06", "endDate": "2027-01-08",
      "message": "For my exam week.",
      "status": "pending",
      "handover": { "borrowerConfirmedAt": null, "lenderConfirmedAt": null },
      "return":   { "borrowerConfirmedAt": null, "lenderConfirmedAt": null },
      "viewerRole": "borrower",
      "nextAction": "waiting_decision",
      "createdAt": "…", "updatedAt": "…"
    }
  }
}
```

`viewerRole` and `nextAction` describe **the caller**. `nextAction` is one of `decide`, `waiting_decision`, `confirm_handover`, `waiting_handover`, `on_loan`, `initiate_return`, `waiting_return`, `confirm_return`, or `null` when nothing is left to do. Clients should show only the actions it names.

`GET /requests/:requestId` adds `reviews` (both participants' reviews of this loan) and `canReview` (the loan is `completed` and you have not reviewed yet).

### Confirmation rules

| Action | Allowed when | Notes |
|---|---|---|
| `handover-confirmations` | status `approved` or `handover_pending` | Either person may go first. The first confirmation → `handover_pending`; the second → `borrowed` |
| `return-initiation` | status `borrowed` | **Borrower only** (403 for the lender). → `return_pending` |
| `return-confirmations` | status `return_pending` | The lender's confirmation → `completed` |

- Only the borrower and lender may call these. Anyone else gets `404`.
- **Order is enforced.** Handover before approval, or a return before the handover, is `409` (for example `"The item has not been handed over yet"`).
- **Repeating a confirmation is safe.** If you already confirmed that step, you get `200` with the current state: no error, no duplicate event. The borrower repeating the return after starting it does **not** complete the loan.
- Each completed step notifies the right people exactly once.

## Smart Match

| Method | Path | Purpose |
|---|---|---|
| POST | `/matching/search` | Find and rank available items |

Body: `query` (2–200 characters), `startDate`, `endDate`, optional `category`. Rate limited to 30 per minute.

```json
{
  "success": true,
  "data": {
    "matches": [
      {
        "itemId": "6b31…dc", "score": 93, "matchType": "exact",
        "matchReasons": [
          "Title matches “scientific calculator” exactly",
          "In the Study Equipment category",
          "Available for the requested dates",
          "No one else has asked for these dates",
          "Listed in the last week"
        ],
        "item": { "id": "6b31…dc", "title": "Casio fx-991EX Scientific Calculator", "category": "Study Equipment", "condition": "Like New", "imageUrl": null, "status": "active", "owner": { "id": "6b31…da", "name": "Meera Nair" }, "createdAt": "…" }
      }
    ],
    "alternatives": [],
    "message": null,
    "query": {
      "query": "scientific calculator", "startDate": "2027-01-26", "endDate": "2027-01-28", "category": null,
      "understood": { "keywords": ["scientific", "calculator"], "category": "Study Equipment", "kinds": ["calculator"] }
    }
  }
}
```

Your own, inactive, deleted and already-booked listings never appear. `alternatives` use `"matchType": "alternative"`. When nothing is free, `message` explains and both lists are empty. See [how ranking works](ARCHITECTURE.md#10-smart-borrow-match).

## Reviews

| Method | Path | Purpose |
|---|---|---|
| POST | `/reviews` | Review the other person on a completed loan (201) |
| GET | `/students/:studentId/reviews` | A student's reviews, newest first, with their rating |

**Create body:** `transactionId`, `rating` (integer 1–5), optional `comment` (≤ 500). The reviewer is you; the reviewee is derived from the loan. A body naming `reviewer`, `reviewee` or an average is a 400.

| Result | When |
|---|---|
| 201 | Created |
| 404 | You were not part of that loan (or it does not exist) |
| 409 `You can review once the loan is complete` | Status is not `completed` |
| 409 `You have already reviewed this loan` | One review per person per loan (enforced by a unique index, also under concurrent submits) |

```json
{ "success": true, "data": { "review": {
  "id": "6b31…e0", "transactionId": "6b31…dd", "rating": 5,
  "comment": "Clear instructions and a great calculator.", "createdAt": "…",
  "reviewer": { "id": "6b31…db", "name": "Arjun Rao" },
  "reviewee": { "id": "6b31…da", "name": "Meera Nair" },
  "item": { "id": "6b31…dc", "title": "Casio fx-991EX Scientific Calculator" } } } }
```

`GET …/reviews` returns `reviews`, `rating` (`{ "average": 5, "count": 1 }`, or `{ "average": null, "count": 0 }`) and the pagination fields. Reviews cannot be edited or deleted: there is no such endpoint.

## Notifications

| Method | Path | Purpose |
|---|---|---|
| GET | `/notifications` | Your notifications: `page`, `limit`, `unread=true` |
| GET | `/notifications/unread-count` | `{ "unreadCount": 6 }`, polled by the nav bell |
| PATCH | `/notifications/:notificationId/read` | Mark one read (repeatable) |
| POST | `/notifications/read-all` | Mark all of yours read |

You can only ever see or change **your own**. Another student's notification id is `404`.

```json
{ "success": true, "data": {
  "notifications": [ { "id": "6b31…f2", "type": "review_received", "message": "Arjun Rao gave you 5 stars",
                       "resourceType": "review", "resourceId": "6b31…e0", "read": false, "createdAt": "…" } ],
  "unreadCount": 6, "page": 1, "limit": 3, "total": 6, "totalPages": 2 } }
```

Types: `request_received`, `request_approved`, `request_rejected`, `request_cancelled`, `handover_confirmed`, `return_initiated`, `transaction_completed`, `review_received`. Message text never contains an email address or a request message.

## Dashboard

| Method | Path | Purpose |
|---|---|---|
| GET | `/dashboard/summary` | The signed-in student's live summary |

```json
{ "success": true, "data": {
  "listings": { "active": 1, "inactive": 0 },
  "requests": { "incomingPending": 1, "outgoingPending": 0, "borrowing": 0, "lending": 0, "pendingActions": 0, "completed": 1 },
  "unreadNotifications": 6,
  "incoming": [ ], "actions": [ ], "upcoming": [ ], "recent": [ ] } }
```

`incoming` are requests waiting for your decision, `actions` are handover/return confirmations you still owe (`pendingActions` counts them), `upcoming` are your next bookings (with a `role` of `borrowing` or `lending`), and `recent` are your latest notifications. Every query is scoped to the caller in the database filter itself.

## Health

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | `200` when the database is connected, otherwise `503`. Used by the deployment health check |

```json
{ "success": true, "message": "Service is healthy", "data": { "database": "connected" } }
```
