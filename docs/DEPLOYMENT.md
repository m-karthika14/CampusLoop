# Deployment

The web app runs on Vercel, the API on Render and the database on MongoDB Atlas. The browser only talks to the Vercel address; Vercel forwards `/api` to Render, so sign-in cookies stay same-origin.

Never put a connection string or secret in a file that is committed.

```
Browser ──► Vercel (static files + security headers)
              │  /api/*  rewritten
              ▼
            Render (Express API) ──► MongoDB Atlas (replica set)
```

## Environment reference

**API (Render).** Validated at startup: the process refuses to start, naming the variable but never its value, if one is missing or malformed.

| Variable | Required | Value |
|---|:-:|---|
| `NODE_ENV` | ✔ | `production` (set by `render.yaml`). Turns on `Secure` cookies |
| `MONGODB_URI` | ✔ | Atlas connection string ending in `/campusloop`. **Enter in the Render dashboard**; never commit it |
| `JWT_SECRET` | ✔ | 32+ random characters. Render generates it (`generateValue: true`). Use a different one per environment |
| `CLIENT_ORIGIN` | ✔ | The exact Vercel address, no trailing slash. Used for CORS and the CSRF origin check |
| `TRUST_PROXY_HOPS` | | `1` (set by `render.yaml`). See step 6 before changing |
| `SESSION_TTL_HOURS` | | Session lifetime, default `24` |
| `LOG_LEVEL` | | `info` (default) |
| `PORT` | | Provided by Render |
| `RATE_LIMIT_SCALE` | | **Tests only.** Leave unset in production |

**Web app (Vercel).** None. `VITE_API_BASE_URL` defaults to `/api/v1`, a same-origin path that Vercel rewrites to Render. Variables beginning `VITE_` are public in the browser bundle, so never put a secret in one.

## Before you deploy

- [ ] `npm ci && npm run lint && npm test && npm run build` pass locally
- [ ] `npm run test:e2e` passes locally
- [ ] `npm audit --omit=dev` reports nothing at high severity
- [ ] No `.env` file is staged (`git status`)
- [ ] You have your own Render host name ready for step 3

## 1. MongoDB Atlas

1. Create a cluster.
2. Under **Database Access**, create a user for the app with read and write access to the `campusloop` database only, and a long random password.
3. Copy the connection string and add the database name: `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/campusloop`.

## 2. Render (API)

1. Push the repository to GitHub.
2. In Render choose **New > Blueprint** and select the repository. It reads `render.yaml`.
3. Enter `MONGODB_URI` from step 1. For `CLIENT_ORIGIN`, enter the Vercel address you expect (for example `https://campusloop.vercel.app`); correct it in step 4.
4. In Atlas under **Network Access**, allow the outbound IP addresses that Render lists for the service (**Connect > Outbound**). Avoid `0.0.0.0/0`.
5. Note the service address Render gives you. It may differ from `campusloop-api.onrender.com`.

## 3. Vercel (web app)

1. In `client/vercel.json`, replace `replace-with-your-render-host.invalid` with **your** Render host name. Check it carefully: all API traffic, including passwords, goes there. Commit and push.
2. In Vercel import the repository and set **Root Directory** to `client`. Leave the build settings at their defaults.
3. No environment variables are needed; the app calls `/api/v1` on its own address.

## 4. Connect the two

Set `CLIENT_ORIGIN` in Render to the exact Vercel address, with no trailing slash, and redeploy.

## 5. Check

- `https://<render-host>/api/v1/health` returns `"success": true`.
- `https://<vercel-host>/api/v1/health` returns the same, which proves the forwarding works.
- The Vercel home page says "The service is online."
- The security headers are being served: `curl -sI https://<vercel-host>/` shows `content-security-policy`, `strict-transport-security`, `x-content-type-options` and `x-frame-options`.
- Register an account, sign in, list an item, and open it from a second browser profile signed in as another student. This is the whole product working end to end.

## 6. Check the rate-limit address

The login and registration limits are counted per client address. Behind Vercel and Render the API may see a proxy address shared by many users, so one person's failures could block others. In the Render logs, compare `x-forwarded-for` on a request with your own public IP and note which address the service is using.

`TRUST_PROXY_HOPS` is `1`. Do not simply raise it: the Render address is public, so direct callers could then fake their IP. Trusting Vercel's hop safely needs a check that the request really came from Vercel.

The free Render plan sleeps when idle, so the first request after a pause can take around a minute. Open the site shortly before a demo.

## 7. Security headers

`client/vercel.json` adds a Content-Security-Policy (`default-src 'self'`, scripts and styles from the app only, `frame-ancestors 'none'`), HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`. The policy was tested against the production build and needs no `unsafe-inline`. If you add something that loads from another host (an analytics script, a font CDN), the browser will block it until you add that host to the policy: check the browser console for `Content Security Policy` messages.

## 8. Troubleshooting

| Symptom | Likely cause |
|---|---|
| Home page loads but "CampusLoop is unavailable right now" | `/api` is not reaching Render: the host in `client/vercel.json` is still `replace-with-your-render-host.invalid`, or is misspelt |
| `/api/v1/health` returns 503, or Render logs show a database timeout | Atlas **Network Access** does not allow Render's outbound addresses, or `MONGODB_URI` has the wrong password or database name |
| Registering works but you are signed out at once, or requests return `403 Request blocked` | `CLIENT_ORIGIN` does not exactly match the Vercel address (scheme, host, no trailing slash), or the app is being opened from a different address than the one configured |
| The API will not start; logs say `Invalid environment configuration` | A variable is missing or too short (for example `JWT_SECRET` under 32 characters). The message names the variable |
| Approving requests or confirming handovers returns 500 | The database is not a replica set. Atlas clusters are; a standalone `mongod` is not |
| First request after a pause takes about a minute | The free Render plan was asleep |
| Page is blank and the console mentions Content Security Policy | Something loads from a host the policy does not allow (see step 7) |

## 9. Rotating a secret

Change `JWT_SECRET` in Render and redeploy: every existing session stops working and students sign in again. If `MONGODB_URI` is ever exposed, change the database user's password in Atlas first, then update Render. Never reuse a development secret in production.

