# Go live: step by step

This guide puts the site, the dashboard and the API online on free tiers: **Vercel** (site and dashboard), **Render**
(API), **Neon** (database), **Brevo** (sign-in emails) and **UptimeRobot** (keeps the API awake). There is no custom
domain yet; everything uses the `vercel.app` address. Allow about an hour.

Keep a private note open while you work. You will collect five values:

| Value | Where it comes from | Where it goes |
| --- | --- | --- |
| Site address, e.g. `https://abinash-portfolio.vercel.app` | Vercel, step 1 | Render `PUBLIC_SITE_ORIGIN` |
| Database connection string | Neon, step 2 | Render `DATABASE_URL` |
| Brevo API key and your verified sender | Brevo, step 3 | Render `BREVO_API_KEY`, `EMAIL_FROM` |
| API address, e.g. `https://portfolio-api.onrender.com` | Render, step 4 | `vercel.json`, Vercel `PORTFOLIO_API_URL`, UptimeRobot |
| Build token (a random secret you generate) | step 4 | Render `BUILD_READ_TOKEN` and Vercel `PORTFOLIO_BUILD_TOKEN` (same value) |

Never put any of these in the repository.

## 1. Vercel: create the site

1. Sign in to vercel.com with GitHub and **Add New → Project**. Import `Abinash-Anand/Portfolio_2026`.
2. Leave the framework preset as detected (Vite) and the build command as `pnpm build`. Output directory: `dist`.
3. Deploy. The site builds from `portfolio.json`, exactly as today.
4. Note the production address (Project → **Domains**), e.g. `https://abinash-portfolio.vercel.app`. This is your
   **site address**.

## 2. Neon: create the database

1. Sign in to neon.tech and create a project (region close to you, e.g. Frankfurt). Postgres 16 or newer.
2. On the project dashboard choose **Connect**. Turn **Connection pooling off** and copy the connection string. It looks
   like `postgresql://user:password@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`.
   - The API holds at most five connections, so the direct connection is the simple choice.
3. This is your **database connection string**. The API creates its tables itself on first start.

## 3. Brevo: sender for sign-in emails

The API emails only you (`ADMIN_EMAIL`): sign-in links and "new sign-in" notices.

1. Create a free Brevo account.
2. **Senders, domains & dedicated IPs → Senders → Add a sender**: your own email address. Confirm it from the email
   Brevo sends you.
3. **SMTP & API → API keys → Generate a new API key**. Copy it once; it is your **Brevo API key**.
4. Your sender for the API is that address, optionally with a name: `Portfolio <you@example.com>`.

Without your own domain the first sign-in email may land in spam. Mark it as "not spam" once. Everyday sign-in uses a
passkey, so email is only the backup path.

## 4. Render: run the API

1. Generate two secrets on your computer (each at least 32 characters; the API refuses shorter ones):

   ```bash
   openssl rand -hex 32   # MAGIC_LINK_PEPPER
   openssl rand -hex 32   # BUILD_READ_TOKEN (this is your build token)
   ```

   On Windows without OpenSSL, PowerShell: `-join ((1..32) | % { '{0:x2}' -f (Get-Random -Max 256) })`.
2. On render.com: **New → Web Service**, connect the GitHub repository, choose the free instance type and the
   **Docker** runtime with:
   - Dockerfile path: `apps/api/Dockerfile`
   - Docker build context: `.` (the repository root)
   - Health check path: `/api/health/ready`
3. Environment variables (Render → the service → **Environment**):

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | your Neon connection string |
   | `PUBLIC_SITE_ORIGIN` | your site address (https, no trailing slash) |
   | `ADMIN_EMAIL` | the one email address allowed to sign in |
   | `MAGIC_LINK_PEPPER` | the first secret |
   | `BUILD_READ_TOKEN` | the second secret (your build token) |
   | `EMAIL_TRANSPORT` | `brevo` |
   | `BREVO_API_KEY` | your Brevo API key |
   | `EMAIL_FROM` | your verified sender, e.g. `Portfolio <you@example.com>` |

   Leave `PORT` unset (Render provides it) and `WEBAUTHN_RP_ID` unset (it defaults to the site's host name).
   `VERCEL_DEPLOY_HOOK_URL` is added in step 5.
4. Create the service. When the deploy is live, open `https://<your-service>.onrender.com/api/health/ready`. It
   should report the database as up. If the deploy fails, the log names the missing or invalid variable
   (`config: … is required`).
5. Note the address `https://<your-service>.onrender.com`. This is your **API address**.

Alternative without Docker (native Node runtime):
- Build command: `npm install -g pnpm@10.34.3 && pnpm install --frozen-lockfile && pnpm --filter @portfolio/api build`
- Start command: `node apps/api/dist/apps/api/src/main.js`
- Set `NODE_VERSION=22`.

## 5. Connect the site to the API

1. **Route `/api` through the site**, so the dashboard and the API share one origin and cookies stay first-party. In
   `vercel.json`, add this as the **first** entry of `rewrites` (with your API address), then commit and push:

   ```json
   { "source": "/api/:path*", "destination": "https://<your-service>.onrender.com/api/:path*" }
   ```

2. **Deploy hook.** Vercel → Project → Settings → Git → **Deploy Hooks**: create one (branch `main`, name
   `dashboard publish`). Copy its URL into Render as `VERCEL_DEPLOY_HOOK_URL`. It must start with `https://`.
3. **Build variables.** Vercel → Project → Settings → **Environment Variables** (Production):

   | Name | Value |
   | --- | --- |
   | `PORTFOLIO_API_URL` | your API address followed by `/api`, e.g. `https://portfolio-api.onrender.com/api` |
   | `PORTFOLIO_BUILD_TOKEN` | your build token (same value as `BUILD_READ_TOKEN` on Render) |
   | `PORTFOLIO_SOURCE` | `repository` for now (step 8 changes it) |

   `SITE_URL` is optional: without it the share cards use Vercel's production address automatically.
4. Redeploy the site (Deployments → ⋯ → **Redeploy**).

## 6. UptimeRobot: keep the API awake

Render's free tier sleeps after about 15 minutes without requests, so the first dashboard request would take about
30 seconds.

1. On uptimerobot.com, **Add New Monitor**: type HTTP(s), URL `https://<your-service>.onrender.com/api/health`,
   interval 5 minutes.
2. Alert contact: your email. You then also hear when the API is down.

One always-awake service uses about 744 of Render's 750 free hours a month, so keep only this one service on the
free plan.

## 7. First sign-in

1. Open `https://<site address>/admin/`. Choose **Use email instead** and enter `ADMIN_EMAIL`.
2. Open the email, press **Continue** on the page it opens (only that click signs you in), then **Add passkey** for
   this device (Touch ID, Face ID or Windows Hello).
3. The dashboard asks you to import your site: choose `portfolio.json` from your copy of the repository. It is imported
   and published once.
4. Later, sign in on your phone the same way and add a passkey there too, so you always have a second device.

From now on `/admin/` is one **Sign in** button.

## 8. Let the dashboard drive the site

1. In Vercel set `PORTFOLIO_SOURCE=shadow` and redeploy. A shadow build reads both `portfolio.json` and the
   dashboard's published content. It fails with the exact field if they differ, and deploys from `portfolio.json`.
   When it passes, the two are identical.
2. Set `PORTFOLIO_SOURCE=api` and redeploy. From now on, **Publish** in the dashboard rebuilds the site in about 2–3
   minutes (the deploy hook), with your content, design and page order.
3. To roll back at any time, set `PORTFOLIO_SOURCE=repository` and redeploy. If you edited content in the dashboard,
   first save it: while signed in, open `https://<site address>/api/admin/export`, save the page as `portfolio.json`
   in the repository and commit it.

## Checklist

- [ ] Site loads at the Vercel address; `/projects`, `/about` and a wrong address (404 page) work.
- [ ] `https://<site>/api/health/ready` answers through the site (the rewrite works).
- [ ] Sign-in by email link and by passkey both work; a second device has a passkey.
- [ ] A small edit plus **Publish** appears on the site within a few minutes (`PORTFOLIO_SOURCE=api`).
- [ ] UptimeRobot shows the API as up.
- [ ] No secret is in the repository (`git grep -n "BREVO\|onrender\|neon.tech"` shows only this guide and
      `vercel.json`'s API address).

## If something goes wrong

| Symptom | Likely cause |
| --- | --- |
| Render deploy fails with `config: X is required` | A variable is missing in Render → Environment |
| Dashboard says it can't reach its API | The `/api` rewrite is missing in `vercel.json`, or the API is still waking (wait 30 s) |
| Sign-in email never arrives | Check spam; check `EMAIL_FROM` is the verified Brevo sender and `BREVO_API_KEY` is set |
| Passkey prompt fails after changing the site address | Passkeys belong to a host name: sign in by email on the new address and add a new passkey |
| Publish works but the site does not change | `PORTFOLIO_SOURCE` is still `repository`, or `VERCEL_DEPLOY_HOOK_URL` is missing |
| Build fails with "rejected PORTFOLIO_BUILD_TOKEN" | The Vercel and Render tokens differ |
| Build fails with "nothing has been published" | Import and publish in the dashboard first (step 7) |
