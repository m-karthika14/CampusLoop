# Deployment

The web app runs on Vercel, the API on Render and the database on MongoDB Atlas. The browser only talks to the Vercel address; Vercel forwards `/api` to Render, so sign-in cookies stay same-origin.

Never put a connection string or secret in a file that is committed.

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

## 6. Check the rate-limit address

The login and registration limits are counted per client address. Behind Vercel and Render the API may see a proxy address shared by many users, so one person's failures could block others. In the Render logs, compare `x-forwarded-for` on a request with your own public IP and note which address the service is using.

`TRUST_PROXY_HOPS` is `1`. Do not simply raise it: the Render address is public, so direct callers could then fake their IP. Trusting Vercel's hop safely needs a check that the request really came from Vercel.

The free Render plan sleeps when idle, so the first request after a pause can take around a minute. Open the site shortly before a demo.
