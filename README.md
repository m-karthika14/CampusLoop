# CampusLoop

A campus peer-to-peer resource-sharing app: students list items they can lend and borrow items from each other.

**Status:** registration, login and logout work. Listings and borrowing are not built yet.

## Requirements

- Node.js 24 (22.9 or newer works)
- A MongoDB Atlas cluster (or a local replica set)

## Setup

1. `npm install`
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and `JWT_SECRET` (at least 32 random characters).
3. `npm run dev`, then open http://localhost:5173.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Starts the API and the web app |
| `npm run lint` | Lints the whole repository |
| `npm test` | API integration tests (in-memory MongoDB) |
| `npm run build` | Production build of the web app |
| `npm run test:e2e` | Playwright tests (first run: `npx playwright install chromium`) |

Automated tests do not use your Atlas database.
