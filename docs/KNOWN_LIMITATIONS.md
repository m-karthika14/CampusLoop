# Known limitations and future work

An honest list of what CampusLoop does **not** do, where it is weaker than it looks, and what would come next. Security-specific gaps are in [SECURITY.md §8](SECURITY.md#8-residual-risks-and-known-gaps).

## Deployment status

- **The app is not deployed from this repository's history.** Everything needed is committed (`render.yaml`, `client/vercel.json`, [DEPLOYMENT.md](DEPLOYMENT.md)), but the Render and Vercel services, the MongoDB Atlas cluster and their secrets belong to the developer's accounts. There is therefore **no live demo link** here. `client/vercel.json` contains a deliberate placeholder host (`replace-with-your-render-host.invalid`) that must be replaced with the real Render host before deploying; until then every `/api` call from a Vercel build would fail.
- **CI is not enabled.** The workflow is in `docs/ci-workflow.yml` (valid YAML; every command in it was run locally, with the results in [TEST_REPORT.md](TEST_REPORT.md)). It is not in `.github/workflows/` because GitHub rejected the push: the credential used lacked the `workflow` scope. Run `gh auth refresh -s workflow`, copy the file to `.github/workflows/ci.yml` and push to enable it.
- The free Render plan sleeps when idle; the first request afterwards can take about a minute.

## Product scope

- **An approved booking cannot be cancelled.** Only a *pending* request can be cancelled (by the borrower). After approval there is no cancel or "report a problem" path for either person.
- **Handover is not tied to the booked dates.** Either person can confirm a handover before the start date, and nothing happens if a loan runs past its end date: no overdue state, reminders or penalties.
- **No disputes or moderation.** If the two people disagree about a handover or return, there is no way to escalate, report or block. There is no admin role.
- **Reviews are final.** They cannot be edited, deleted or replied to.
- **Single account type, no account management.** A student cannot change their email or password, or delete their account. Accounts can be deactivated only in the database.
- **Images are links, not uploads.** Listings and avatars take an `https://` URL; the app does not host files.
- **No real-time updates.** The notification bell polls every 30 seconds (and on tab focus); there is no websocket or push, and no email notification.
- **No messaging.** The optional request message is the only free-text channel between two students, by design.
- **Dates are date-only, in UTC.** "The start date cannot be in the past" compares against the UTC date, so for someone far from UTC the first or last hours of a day can disagree with their local calendar.

## Smart Borrow Match

- **The dictionary covers about 25 kinds of item** (calculators, cameras, lab equipment, sports gear…). Anything else still matches on its own words, but not by meaning. It is one data file to extend (`matching.synonyms.js`).
- **No location signal.** The plan reserves 10 points for coarse location; no location is stored, so the component is left out of the score rather than invented.
- **Candidates are capped at 300** per search and scored in memory. That is comfortable for a campus-sized dataset and would need a different approach at much larger scale.
- **Explore search is word-based** (a MongoDB text index): typing `calc` there will not find "Calculator". Smart Match is the place for fuzzier, synonym-aware searching. The student directory uses a literal, case-insensitive substring match, which is not indexed.
- Ranking is deterministic, not necessarily "right": the weights are reasoned choices, documented in one file and tested, not tuned on real usage data.

## Engineering

- **Rate limit counters live in memory,** per API instance. With more than one instance the effective limits multiply, and a restart resets them. A shared store (for example Redis) would fix this.
- **MongoDB must be a replica set** (Atlas is). A plain local `mongod` cannot run the transactional workflows.
- **Sessions are stateless**, so logout cannot revoke a copied token (see SECURITY.md).
- **The API has no pagination on `/users/me/items`** (a student's own listings); realistic volumes are small.
- **No structured monitoring or alerting** beyond request-id-tagged JSON logs and the `/health` endpoint.
- **No load or performance testing** was done.
- **Notification and review text is English only;** there is no localisation.

## Testing

- **Browser tests run in Chromium only.** Firefox and Safari were not tested.
- **Accessibility is checked with automated rules** (axe-core, WCAG 2.1 A and AA, 25 page views covering every route), which catch a large share but not all problems. **No manual screen-reader or keyboard-only walkthrough was done.**
- **The browser tests share one database and run serially** (one worker), because tests create data other tests could otherwise see. They are isolated by unique names, which is why a few tests choose uncommon words.
- During development one pagination test failed once in a full run and passed on every re-run; the cause was not isolated.
- In the final full API run, one transaction test ("is safe to repeat after completion") timed out at 30 seconds while the machine was busy. It had passed in all earlier runs and was **not investigated further**; it may be sensitive to load. Both are recorded in [TEST_REPORT.md](TEST_REPORT.md).

## Possible next steps

1. Cancel-after-approval and an overdue/reminder flow.
2. Email verification, password reset and email notifications.
3. Server-side sessions (or a token denylist) so logout truly revokes access.
4. Image uploads to object storage with size and type checks.
5. A coarse campus-location field, which would switch on the location part of Smart Match.
6. Reporting and an admin view for disputes.
7. A shared rate-limit store and a global API limiter.
8. Cross-browser CI and a manual accessibility review.
