# GVK Sportss — React + Node.js starter

A functional first version for badminton and chess coaching, memberships, events and content management. Designed for desktop, tablet and mobile, with an installable PWA shell. This is a runnable source project, not a hosted production service.

## Run locally

Requires Node.js 24 or later and npm.

```bash
npm install
cp .env.development.example .env.development
# Set MONGODB_URI in .env.development before starting.
npm run dev
```

Open http://localhost:5173. Vite serves the React app and proxies `/api` to the Node API on port 3000. Development reads only `.env.development`. Set `MONGODB_URI` and `MONGODB_DATABASE` to connect to MongoDB Atlas. Windows users can copy `.env.development.example` to `.env.development` in Explorer instead of running `cp`.

Production (`npm start`) reads `.env`; use `.env.example` as its template. Set the same Atlas connection in both environment files to share live data. Both environment files are ignored by Git. Restart the development server after changing environment settings.

For Atlas connection, migration, backup, and hosting instructions, see [MongoDB setup](docs/mongodb.md).

## Create your first administrator

Add your own values to `.env.development`:

```dotenv
ADMIN_NAME=GVK Administrator
ADMIN_EMAIL=your-email@example.com
ADMIN_PASSWORD=your-unique-password-at-least-12-characters
```

Run `npm run admin:create`, then remove `ADMIN_PASSWORD` from `.env.development`. Sign in at `/admin/login`. For production provisioning, use `.env` and the explicit `npm run admin:create:production` command. There are no shared/default administrator credentials. Signup always creates members and cannot assign administrator privileges. The command refuses to replace existing accounts.

## First setup in the admin portal

1. Edit the Home and About pages; retain slugs `home` and `about`.
2. Review the seeded coaching programs and publish your actual offerings.
3. Create membership plans with agreed prices and durations.
4. Create coaching sessions with dates, times, venues and capacity.
5. Create events and choose public registration or active-member access.
6. Add gallery image URLs. Images may be HTTPS URLs or files in `apps/web/public` referenced by `/filename`.
7. Review enquiries and membership requests in Overview. Activate membership only after verifying your agreed offline process.

No fee, session schedule or upcoming event was invented. Membership requests are pending until the administrator activates them; the validity period starts at activation. Prices are displayed but no payment is collected. The supplied launch poster is labelled as brand artwork, not a current event. Its printed weekday/year need confirmation before reusing it as an invitation.

## Included

- Public Home, About, Coaching, Events, Gallery and Contact pages.
- Member signup, login and logout with server-side sessions.
- Admin login and server-enforced role checks.
- Create, edit, publish/unpublish and delete pages, programs, events, sessions, plans and gallery entries.
- Additional CMS pages at `/pages/:slug`; custom page navigation is not yet configurable.
- Member dashboard with coaching bookings, event registration and cancellation.
- Membership request, admin activation, expiry checks and cancellation.
- Capacity enforcement, duplicate prevention and member booking overlap checks in database transactions.
- Member-only event/session access checks.
- Admin overview of accounts, bookings, registrations, membership requests and enquiries.
- Responsive mobile bottom navigation, tablet layouts, web manifest and offline fallback.
- Audit records for admin changes.

## Structure

- `apps/web/src/components/` — shared layout, form fields, loading/error/empty states.
- `apps/web/src/contexts/` — authentication context.
- `apps/web/src/pages/` — route-level public, member and admin screens.
- `apps/web/src/lib/` — API client and formatting helpers.
- `apps/web/public/` — assets, manifest and service worker.
- `apps/api/src/config/` — environment configuration.
- `apps/api/src/db/` — schema, transactions, resource helpers and one-time seed.
- `apps/api/src/modules/` — auth, catalog, members, admin and validation schemas.
- `apps/api/src/scripts/` — trusted administrator provisioning.
- `tests/` — API access and booking lifecycle integration tests.
- `docs/` — requirements, implementation decisions and phased roadmap.

This is a modular monolith. Keep modules together initially; extract individual controller/service/repository files when a module grows. Avoid microservices at this stage.

## Build and test

```bash
npm test
npm run build
```

To serve the built app locally from Node, set `APP_ORIGIN=http://localhost:3000` in `.env`, then run `npm start` and open that address. The Node server serves the built React app and API together.

For the Amplify production deployment, keep the app root at the repository root,
the build command as `npm run build`, and the output directory as `dist`.
The root build stages `apps/web/dist` into `dist`, including public assets.
Node and Vercel continue to use `apps/web/dist`. Both output directories are
generated and ignored by Git. Deploy the commit containing this build change;
retrying an older revision will retain its old build behavior.

### Amplify frontend with a separately hosted Express API

For the backend Docker image and runtime settings, see
[Express API container](docs/api-container.md).

Amplify serves the static frontend; `vercel.json` does not deploy the Express API
there. The root `amplify.jsonc` configures the build and rewrites each client route
to `index.html`, including `/pages/:slug`. It does not rewrite `/api`, `/uploads`,
JavaScript, or CSS. Routing changes take effect on a new deployment.

1. Confirm the API host runs this repository's Express service: its `/api/health`
   endpoint must return JSON with `ok: true` and `database: "mongodb"` for full
   functionality. An Amplify managed-backend URL alone does not deploy Express.
2. Set the frontend's build environment variable
   `VITE_API_URL=https://gvksportss.backend.amplify.app/api` only after confirming
   that host. The value includes `/api`; the client appends endpoint paths. For
   local builds, copy `apps/web/.env.production.example` to
   `apps/web/.env.production`. Vite reads environment files from `apps/web`.
   Leaving the variable unset retains the local same-origin `/api` behavior.
3. On the API service, set `NODE_ENV=production`, `APP_ORIGIN` to the exact
   frontend HTTPS origin (no trailing slash), and the MongoDB settings from
   `.env.example`. Store credentials in service environment variables or Secrets
   Manager. Never put secrets in `VITE_*` variables: those enter the public bundle.
4. For a frontend and API on different sites, set the API service's
   `SESSION_COOKIE_SAME_SITE=none`. Cookies then use `SameSite=None; Secure`.
   Browsers can still block third-party cookies; prefer frontend and API custom
   subdomains under the same site for reliable sessions. The API allows
   credentialed CORS only from `APP_ORIGIN`; the frontend includes cookies and
   resolves API-provided `/uploads/...` paths against the API host.
5. Deploy the API changes to its service, then build and deploy the frontend with
   the confirmed API URL. Verify health, login, an uploaded image, and direct
   navigation to `/events` and `/admin`. Production deployment requires approval.

Separately verify the custom domain is attached to the production environment and
that DNS and its TLS certificate are active. Local configuration does not confirm
the current domain attachment or environment-to-branch mapping.

For GoDaddy Node.js hosting, use `npm run build` as the build command and `npm start` as the startup command. Set `NODE_ENV=production`, set `APP_ORIGIN` to the hosted HTTPS URL, and do not start Vite separately. The production Node process serves the built frontend and API on the hosting provider's `PORT` value.

For a production Node host: use HTTPS, set `NODE_ENV=production`, set `APP_ORIGIN` to the exact public origin, configure MongoDB Atlas, build, and run `npm start`. HTTPS is necessary for Secure cookies and PWA features outside localhost. Do not enable proxy trust globally without configuring the exact trusted proxy topology. This starter's rate limit store is per process.

## Security implemented

Async scrypt password hashing with random salts; random opaque session tokens with hashed database storage; HttpOnly, SameSite cookies and Secure cookies in production; seven-day expiry; server logout invalidation; exact Origin enforcement on API writes; schema validation; parameterized SQL; auth/enquiry throttling; Helmet response headers; no authenticated response caching; ownership checks on member actions; no administrator self-signup; bounded request sizes.

Before a public launch, add verified email/password reset, automated backups and recovery testing, monitoring, approved privacy/terms and parental-account rules, and deployment-specific hardening. Multiple-server deployments should use the shared Atlas backend and a shared rate limiter. Sessions currently have an absolute expiry, without sliding refresh.

## Current limits

- Atlas supports shared records and images across instances; writes are serialized to preserve booking constraints.
- Admin image fields support direct JPG, PNG and WebP uploads (up to 10 MB), with previews and replacement. Uploads are stored in MongoDB GridFS; see [image upload setup](docs/image-uploads.md). Video management is not included.
- Membership is a manual request/approval flow; no payments, subscriptions, refunds or automated renewals.
- No email/SMS/WhatsApp sending, password reset or email verification yet.
- Booking cancellation is currently allowed anytime. Define cutoff/refund rules before launch.
- No coach management, recurring batches, attendance, court-resource conflict detection, parent/child profiles or tournament scoring yet.
- Sessions/events with reservations cannot change timing, venue, sport or access rules. Linked records cannot be deleted; unpublish instead.
- PWA provides installation metadata and an offline message. Viewing live data, booking and account operations require connectivity; push notifications are not implemented.
- Team profiles, photos, achievements, visibility and ordering are managed under Admin ? Team members. Contact and Gallery page copy have dedicated page editors.
- Content editor uses plain text. SEO prerendering/SSR and per-page metadata can follow before broader public marketing.

See `docs/REQUIREMENTS.md` for decisions to collect next.

Integration tests require a MongoDB replica set or Atlas connection in `MONGODB_URI` (`npm test` loads `.env`). They create and remove randomly named `gvk_test_*` databases; the database user needs permission to manage these test databases.

## Launch fallback

MongoDB is primary. If it is missing or cannot connect within three seconds, the app serves public content and images from `data/content-fallback.sqlite`. Connection failures during requests also switch to this snapshot. Fallback is read-only: sign-in, admin changes, bookings, registrations, and enquiries return 503 during the outage. The server retries MongoDB in the background every 30 seconds and automatically restores online services after a successful ping and database initialization. No restart is needed for a temporary network outage; changing hosting environment variables still requires a restart. The health endpoint reports `database: "sqlite"` and `readOnly: true`.

The snapshot includes published content and its uploaded images, not accounts or customer records. Run `npm run db:export-fallback` with working MongoDB access after content changes, then deploy the updated snapshot with the code. The snapshot is intentionally tracked in Git and needs no writable hosting disk. It is a point-in-time copy, not automatic synchronization. Set `SQLITE_FALLBACK=false` to require MongoDB, or `SQLITE_FALLBACK_PATH` to choose another snapshot. Node.js 24 or later is required. Run `npm run test:fallback` to test without MongoDB.

To diagnose the hosting connection directly, run `node test-mongo.js`. It reports missing configuration or connection error codes without printing the URI or credentials, and exits unsuccessfully if it cannot connect and ping within 15 seconds.

## Vercel deployment

Deploy this project from the repository root so both `apps/web` and the root `api/index.js` function are included. In Vercel Project Settings, set Root Directory to the repository root (leave it empty), not `apps/web`.

The checked-in `vercel.json` installs the npm workspaces with `npm ci --workspaces --include-workspace-root --include=dev`, builds with `npm --prefix apps/web run build`, and serves `apps/web/dist`. Remove stale dashboard command overrides and deploy the commit containing this configuration. Redeploying an older deployment reuses that older commit's files.
