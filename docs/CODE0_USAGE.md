# Code0 usage

Code0 (the VS Code extension) was used to build part of this project. This file records **only activity that can be backed up** by the repository history, the Code0 task note, or the reports Code0 itself produced. Nothing here is reconstructed from memory, and nothing claims Code0 wrote or checked something it did not.

Where only the developer can say what they personally reviewed or decided, the field is marked **Developer to complete** rather than guessed.

## How Code0 was used

The developer asked Code0 to build CampusLoop from the written plan, one phase at a time, with the developer reviewing and committing each phase themselves. Code0's own task note (kept locally in `.code0/`, git-ignored) opens with that instruction:

> "we have github repo connected, lets proceed with the plan phase by phase, leave the commit part to me, I'll review it and then commit, do it phase by phase"

It turned the plan into this task list, which it ticks off as phases finish:

1. Set up workspaces, server, client and test harness
2. Add deployment configuration and steps
3. Build sign-up, login, logout and protected pages
4. Build item listings and Explore
5. Build borrow requests without double booking
6. Build profiles, student directory and dashboard
7. Build rule-based Smart Borrow Match
8. Polish, security review, full tests and documentation

The commits for items 1–5 (`266f1c0`, `23047d1`, `bedf9f0`, `723767e`) were made under the developer's git identity, at the developer's request, once each phase had been delivered.

---

## Record 1: Building the foundation and the first features from the plan

| | |
|---|---|
| **Date** | 2026-12-27 |
| **Area** | Workspace, deployment configuration, authentication, item listings and Explore, borrow requests (commits `266f1c0`, `23047d1`, `bedf9f0`, `723767e`) |
| **Task given to Code0** | Build each phase from the plan, run the plan's checks, stop for review |
| **What Code0 did** | Created the npm workspaces, Express/React/Vite scaffolding and test harness; deployment files (`render.yaml`, `client/vercel.json`, `docs/DEPLOYMENT.md`); cookie-session authentication; listings with search, filters and pagination; borrow requests with transactional, race-safe approval |
| **What was checked** | For its final phase Code0 reported: lint clean, 64/64 API tests, a successful build and 28/28 browser tests. The same suites were re-run at the end of the project and now pass at much larger size (see [TEST_REPORT.md](TEST_REPORT.md)) |
| **Developer review** | Each phase was handed over for review before it was committed, as the task note requires (see the commit history). **Developer to complete:** what you personally reviewed, and anything you changed or questioned |
| **Outcome** | Phases 1–5 of the Code0 task list were delivered and committed |
| **Suggestions rejected** | None recorded. **Developer to complete** if you declined any |

## Record 2: Security review of borrow requests (two real bugs found and fixed)

| | |
|---|---|
| **Date** | 2026-12-27 |
| **Area** | `server/src/modules/requests/request.service.js` |
| **Task given to Code0** | The security review step of the borrow-requests phase |
| **What Code0 found** | (1) **Stale approval.** An owner may deactivate an item while only *pending* requests exist, but approving such a request afterwards would still create an approved booking on an inactive item. (2) **Information leak.** Requesting an inactive item returned `409`, letting a student tell "deactivated" apart from "deleted" for an id they had seen before |
| **What changed** | Approval now re-checks, inside its transaction, that the item is active and not deleted. Requesting an inactive item now returns `404` for a non-owner, identical to viewing it directly |
| **Independent verification** | Both behaviours are pinned by integration tests that exist in the repository and pass: `requests.integration.test.js`, *"hides an inactive item from a borrower the same way the item API does (404, not a distinguishable 409)"* and *"refuses to approve a request whose item was deactivated after the request was made"*. The code was re-read at Phase 8 |
| **Outcome** | Both fixed and covered by tests. The same "not found rather than forbidden" rule is now applied consistently across the whole API ([SECURITY.md](SECURITY.md#3-authorization)) |
| **Suggestions rejected** | None recorded |

## Record 3: A tooling problem, and how it was contained

| | |
|---|---|
| **Date** | 2026-12-27 |
| **Area** | Git workflow around Code0's **Run** action |
| **What happened** | Pressing Run repeatedly checked out the branch `code0/campusloop-mvp` from a **stale commit** (first the very first commit, later an older phase tip) instead of cutting a fresh branch from `main`. Git then made the working folder match that old commit, which deleted the newer phases' source files from disk |
| **What was verified** | `main` and `origin/main` still held every committed phase, so nothing was lost; the files only vanished because the wrong branch was checked out. Code0 itself diagnosed this and stopped without writing anything |
| **Resolution** | Switched back to `main` (`git switch main`), confirmed the files returned, and deleted the stale branch (`git branch -D code0/campusloop-mvp`). Work then continued directly on `main`, checking `git branch --show-current` and `git log -1` before each step |
| **Lesson** | When an automation touches branches, verify the branch and last commit before building anything, and commit early so a bad checkout can only ever hide work, not destroy it |

## Record 4: A failing plan check, investigated before acting

| | |
|---|---|
| **Date** | 2026-12-27 |
| **Area** | `npm audit` step in a Code0 phase's verification |
| **What Code0 reported** | The plan's `npm audit` check failed with three critical findings in `mongodb` via `mongodb-memory-server`, and instructed: if it was already failing before the plan began, say so and leave it |
| **Independent check** | `git log` on `server/package.json` showed `mongodb-memory-server` (a **test-only** dependency) had been in the repository since the first workspace commit `266f1c0`, so it pre-dated the phase. The lockfile also showed the production driver, Mongoose's own `mongodb` 7.9.1, was already the patched version |
| **Outcome** | Left alone at the time, as instructed. During the Phase 8 security review the test package was upgraded to its newest major version; `npm audit` now reports 0 vulnerabilities and the full suite passes |

---

## Activity contribution and verification

| Activity | Contribution and evidence |
|---|---|
| Foundation and core features | Set up workspaces, client/server scaffolding and the test harness, then built authentication, listings and Explore. Phases were handed back for developer review ([Record 1](#record-1-building-the-foundation-and-the-first-features-from-the-plan)). |
| Borrow-request security review | Found stale approval and item-status information leaks; both fixes were covered by integration tests ([Record 2](#record-2-security-review-of-borrow-requests-two-real-bugs-found-and-fixed)). |
| Git workflow issue | Investigated a stale branch checkout; verified committed work on `main` and `origin/main`, then returned to `main` ([Record 3](#record-3-a-tooling-problem-and-how-it-was-contained)). |
| Dependency audit | Investigated audit findings, upgraded the test-only dependency, and recorded a final audit result of zero vulnerabilities ([Record 4](#record-4-a-failing-plan-check-investigated-before-acting)). |

## Code0 in the development workflow

[Code0 on the Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=frigga.code0&utm_source=chatgpt.com) supports more than code generation. In CampusLoop, the documented workflow included phase planning, repository investigation, security review, test verification and Git troubleshooting.

| Capability | How it supports development |
|---|---|
| Repository context and Code Graph | Maps files, modules, routes and dependencies to help assess change impact. |
| Chat and Functions | Finds repository symbols and traces a feature across files and request paths. |
| Specialist agents | Supports focused review, security, Git, debugging and test-writing work. |
| Git Tree | Visualizes history, branches, diffs and working-tree changes; supports common Git operations. |
| Plans, Tasks and modes | Breaks larger work into reviewable phases with developer approval. |
| Multi-repository context and Session Usage | Shares repository context and helps review agent activity and tool usage. |

## Running the project locally

Requirements are Node.js 24 (22.9 or newer works) and a MongoDB replica set; Atlas is the simplest option. From the repository root, install dependencies with `npm install`, copy `server/.env.example` to `server/.env`, set `MONGODB_URI`, a strong `JWT_SECRET`, and the local `CLIENT_ORIGIN`, then run `npm run dev`. The client is at `http://localhost:5173`; the API runs on port 5000 and is proxied under `/api`. See [README.md](../README.md) for the full setup.

Useful checks: `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build` and `npm audit`.

## Known limitations and deployment status

The live app is [CampusLoop](https://campus-loop-liard.vercel.app/); its [API health check](https://campusloop-xgca.onrender.com/api/v1/health) reports the database connected. Images are HTTPS links rather than uploads; notifications are polled; there is no email verification, password reset, messaging, payments, admin role, dispute handling, overdue reminders or cancellation after approval. Smart Match has a limited synonym dictionary and does not use location. See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) for the full list and [DEPLOYMENT.md](DEPLOYMENT.md) for deployment details.


