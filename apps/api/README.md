# Portfolio API and dashboard

The private dashboard (`/admin`) and the API behind it. Visitors never call this API: the public site is rebuilt from
the content you publish. Design: `highLevelArchitecture.md` and `lowLevelArchitecture.md` at the repository root.

## Run everything in containers

```bash
cp apps/api/.env.example apps/api/.env     # set ADMIN_EMAIL, MAGIC_LINK_PEPPER, BUILD_READ_TOKEN
docker compose up --build                  # PostgreSQL + API + website on http://localhost:8090
```

- `http://localhost:8090/` is the public site, `/admin/` the dashboard; nginx proxies `/api` to the API container.
- Port 8090 already in use on your machine? Pick another: `PORTFOLIO_PORT=8095 docker compose up -d` (PowerShell:
  `$env:PORTFOLIO_PORT=8095; docker compose up -d`), then open http://localhost:8095. The API's expected origin follows
  automatically. To see what holds a port on Windows: `netstat -ano | findstr :8090`, then `tasklist /FI "PID eq <pid>"`.
- Containers: `postgres` (16, volume `portfolio-pg`, also on 127.0.0.1:5433), `api` (`apps/api/Dockerfile`, Node 22
  Alpine, non-root, migrates on start, health `/api/health/ready`), `web` (`docker/web.Dockerfile`: builds the site +
  dashboard, served by unprivileged nginx with the same headers as `vercel.json`).
- The website image is built from `portfolio.json` by default. To rebuild it from what you published in the dashboard
  (the build reads the API on 127.0.0.1:3000; the token is a BuildKit secret and never stored in the image):

  ```bash
  PORTFOLIO_BUILD_TOKEN=<BUILD_READ_TOKEN> docker build --network host \
    --build-arg PORTFOLIO_SOURCE=api --build-arg PORTFOLIO_API_URL=http://localhost:3000/api \
    --secret id=portfolio_build_token,env=PORTFOLIO_BUILD_TOKEN -f docker/web.Dockerfile -t portfolio-web .
  docker compose up -d web
  ```
- Behind your own domain, set `PORTFOLIO_ORIGIN=https://your-domain` (must be https) and put TLS in front of the published port.

## Run it locally

```bash
docker compose up -d postgres              # PostgreSQL 16 on localhost:5433 (also creates portfolio_test)
cp apps/api/.env.example apps/api/.env     # fill ADMIN_EMAIL; generate secrets with: openssl rand -hex 32
set -a; . apps/api/.env; set +a            # PowerShell: see "Windows" below
pnpm --filter @portfolio/api dev           # API on http://localhost:3000/api (migrates on start)
pnpm dev                                   # site + dashboard on http://localhost:8443, /api proxied to the API
```

Open http://localhost:8443/admin/, choose "Use email instead" and enter `ADMIN_EMAIL`. With `EMAIL_TRANSPORT=console`
the sign-in link is printed in the API log: open it, press **Continue**, then **Add passkey** for this device. Next
time `/admin/` is one **Sign in** button. Then choose `portfolio.json` from the repository root to import your site.

Windows (PowerShell): set the variables with `Get-Content apps/api/.env | ForEach-Object { if ($_ -match '^([A-Z_]+)=(.*)$') { Set-Item "env:$($matches[1])" $matches[2] } }` before `pnpm --filter @portfolio/api dev`.

## What the dashboard edits

| Screen | Data | API |
| --- | --- | --- |
| Projects | projects (basics, disciplines, highlights with evidence, case-study chapters, links, visibility, order) | `/admin/projects…` |
| Events | hackathons, talks, competitions (the Field log) | `/admin/events…` |
| Site content | every content section as a form (profile, contact, CV link, experience, education, skills, disciplines, principles, services, wording) | `/admin/sections/:key` |
| CV file | upload a PDF (≤ 5 MB) from the CV link form | `/admin/assets` |
| Design | theme tokens (colours, type sizes, spacing, motion), with contrast warnings | `/admin/documents/theme` |
| Pages | order of each page's sections, shown or hidden | `/admin/documents/page:<id>` |
| Publish | one atomic publish of everything; then the site rebuilds | `/admin/publish` |

Everything is a private draft until **Publish**. **Preview drafts** renders the real site with your drafts. The build
reads only the published snapshot (`GET /api/public/snapshot` with `BUILD_READ_TOKEN`) and the published CV file
(`GET /api/public/assets/:id`). Database migrations `0001`–`0009` run on start.

## Tests

```bash
pnpm test:api              # API tests (TEST_DATABASE_URL, default: the compose database portfolio_test)
pnpm test:e2e:dashboard    # dashboard in Chromium with a virtual passkey, real API, emptied portfolio_test database
```

## Deploy (recommended: Render + Neon)

1. **Database** — create a Neon project; copy its pooled connection string.
2. **API** — create a Render web service from this repository:
   - Build: `pnpm install --frozen-lockfile && pnpm --filter @portfolio/api build`
   - Start: `node apps/api/dist/apps/api/src/main.js`
   - Health check path: `/api/health/ready`
   - Environment: every variable in `apps/api/.env.example`, with `PUBLIC_SITE_ORIGIN` = your site's https origin,
     `EMAIL_TRANSPORT=brevo`, `BREVO_API_KEY`, `EMAIL_FROM` (see "Email" below), and `VERCEL_DEPLOY_HOOK_URL`
     (Vercel → Project → Settings → Git → Deploy Hooks).
3. **Vercel** — add to `vercel.json` `rewrites`, before the projects rule:
   `{ "source": "/api/:path*", "destination": "https://<your-render-service>.onrender.com/api/:path*" }`,
   and set build environment variables `PORTFOLIO_API_URL=https://<your-render-service>.onrender.com/api` and
   `PORTFOLIO_BUILD_TOKEN` (same value as the API's `BUILD_READ_TOKEN`).
4. **First sign-in** — open `https://<site>/admin/`, choose "Use email instead", open the emailed link, press
   **Continue**, add this device's passkey, import `portfolio.json`, and later add a passkey on a second device.
5. **Switch the site's source** — set `PORTFOLIO_SOURCE=shadow` in Vercel and redeploy a few times: builds fail if the
   dashboard's content differs from `portfolio.json`. When they pass, set `PORTFOLIO_SOURCE=api`. From then on,
   publishing in the dashboard rebuilds the site in about 2–3 minutes. Roll back any time with `PORTFOLIO_SOURCE=repository`
   (export first from the dashboard if you edited content there).

### Email (Brevo)

The API sends two kinds of email, both only to `ADMIN_EMAIL`: sign-in links and "new sign-in" notices.

1. Create a free Brevo account. In **Senders, domains & dedicated IPs → Senders**, add your own email address as a
   sender and confirm it from the email Brevo sends you.
2. In **SMTP & API → API keys**, create an API key. Put it in Render as `BREVO_API_KEY` (never in the repository).
3. Set `EMAIL_FROM` to that verified address, optionally with a name: `Portfolio <you@example.com>`.

Without your own domain, sign-in emails can land in spam: check the spam folder once and mark the sender as safe.
Everyday sign-in uses your passkey, so this only affects the backup path. With a domain later, authenticate it in
Brevo (**Domains**) and use an address on it. `EMAIL_TRANSPORT=resend` with `RESEND_API_KEY` remains available.

The free Render tier sleeps when idle: the first dashboard request can take ~30 s, and the site build retries for
about two minutes. Visitors are never affected.
