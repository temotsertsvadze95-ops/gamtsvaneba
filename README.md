# გამწვანება — Greenery Management System

A mobile-first web app for managing green areas, individual trees and plants, field maintenance tasks with photo proof, and plant health history. Built with **Next.js 16 (App Router)** as a full-stack app, **MongoDB** (native driver; Upstash Redis or local files as temporary stand-ins), and **Tailwind + shadcn/ui**. The UI is in Georgian, and the app is ready to deploy on **Vercel**.

## Features (MVP)

| Area | What's included |
|---|---|
| **Auth** | Email + password with JWT (access 15 min + refresh 30 days with rotation and reuse detection), both in httpOnly cookies. The first sign-up becomes the admin; after that, sign-up is **by admin invite link only**. |
| **Roles** | **Admin** manages everything. **Manager** works only in the areas assigned to them and can assign work to their own employees. **Employee** sees their own tasks, scans QR codes, reports plant health and issues. |
| **Areas** | Parks, streets, courtyards and squares with an address and a map pin (Leaflet + OpenStreetMap), size, and assigned managers. Each area has a list view and a map view. |
| **Plants** | Auto tag ID (`T-00001`), species from a managed catalog, planting date, health (ჯანსაღი / ახლად დარგული / დაზიანებული / გამხმარი), optional GPS pin, and last/next maintenance dates (computed automatically). |
| **QR** | A QR code per plant (it encodes `/plants/T-00001`), PNG download, a **printable A4 label sheet per area**, and an in-browser **camera scanner** with manual ID lookup as a fallback. |
| **Tasks** | Watering, spraying, fertilizing, pruning, replacement, and inspection, targeting **one plant or a whole area**, with priority, due date, assignee, and status Pending → In progress → Completed. **At least one photo is required to complete a task.** |
| **Recurring schedules** | "Water every 3 days" style schedules for a plant or an area. Completing an occurrence creates the next one. Species provide the default intervals. |
| **Health log** | Every status change is recorded with who made it, a note, and an optional photo. Employees can update health in the field, and managers are notified when a plant becomes damaged or dried out. |
| **Issue reports** | Employees report problems with photos. Managers can turn an issue into a task, and completing that task resolves the issue. |
| **Notifications** | In-app bell with an unread badge (polled every 60 seconds and on window focus). |
| **Photos** | Compressed in the browser (max 1600 px JPEG) and stored in **MongoDB GridFS**, in Redis on the temporary Vercel setup, or in `.data/photos` locally, then served via an authenticated route. |

## Getting started locally — no database needed

The app can run against a **local file store** that needs no MongoDB and no credentials:

```bash
npm install
npm run seed      # demo data → .data/  (add `-- --reset` to wipe and reseed)
npm run dev       # http://localhost:3000
```

When `MONGODB_URI` is not set, the app uses the local store automatically. The server log says so:
`[db] Using LOCAL file store at …/.data (testing only)`.

- Data is saved as readable JSON in `.data/db/<collection>.json`, and photos as image files in `.data/photos/`. Everything persists across page refreshes and server restarts. `.data/` is git-ignored.
- MongoDB query, update and aggregation semantics are provided by [mingo](https://github.com/kofrasa/mingo), behind the same `db.collection(...)` API the routes already use (`src/lib/local-store.ts`). Unique indexes (emails, tag IDs, area codes) are enforced.
- JWT secrets can be left empty locally. A built-in **insecure** test secret is used, and only while the local store is active.
- If the dev server is running while you re-seed, it picks up the new files automatically.

### Switching to MongoDB Atlas later

Create `.env.local` with `MONGODB_URI` and the two JWT secrets (see `.env.example`), then run `npm run seed` again if you want demo data in Atlas. That's all: `getDb()` (`src/lib/db.ts`) and the photo store (`src/lib/photo-store.ts`, using GridFS on Mongo) switch automatically. The local store refuses to run on Vercel, so production can't silently write to an ephemeral disk.

### Demo data

`npm run seed` (or the first one-click login in demo mode) loads a dataset built to show **every screen in every state**. It uses a fixed random seed, so it's identical on every run.

| | |
|---|---|
| Users | 9: admin, 2 managers, 6 employees (one **deactivated**), plus 2 **pending invites** |
| Areas | 8 in Tbilisi: parks, streets, a square, a courtyard, and one new planting zone **without a map pin or manager** |
| Plants | 120 across 12 species, in all four health states, some without GPS pins, with **multi-step health histories** and photos |
| Schedules | 13 recurring (watering, inspection, spraying, fertilizing), one **paused** |
| Tasks | ~78 in every status, priority and type: **overdue, today, upcoming**, unassigned, area-wide and single-plant, and ~45 **completed with photo proof** |
| Issues | 6 open and resolved, with and without photos or a linked task |
| Notifications | read and unread, for every role |
| Photos | ~100 generated field photos: healthy, damaged, dried, sapling, flowerbed, lawn watering, pruned, broken pipe |

| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.ge | Demo12345 |
| Manager | manager1@demo.ge, manager2@demo.ge | Demo12345 |
| Employee | employee1@demo.ge … employee5@demo.ge (employee6 is deactivated) | Demo12345 |

In demo mode an admin can also click **დემო მონაცემების თავიდან ჩატვირთვა** (reload demo data) in the yellow banner. It wipes **all** data and reloads the dataset, which is useful after testing, with no terminal needed.

### End-to-end test

With the app running, `npm run test:e2e` (or `BASE_URL=http://localhost:3000 npm run test:e2e`) runs 93 API checks covering all three roles. It covers invites, sign-up, permissions, task assignment, photo upload, completion with photo proof, recurrence, health reports, issues, notifications, token rotation and reuse detection, and that every page renders. It creates test data, so run it on demo data only.

## Deploying to Vercel (temporary database: Upstash Redis + demo mode)

Until MongoDB Atlas is connected, the app runs on Vercel with **Upstash Redis** as its database. Upstash is a free, one-click Vercel Marketplace integration that holds all the data and the photos. Writes use atomic compare-and-set, so parallel serverless functions never overwrite each other's changes.

**Minimal setup (2 settings, no secrets to generate):**

1. **Add the database:** *Project → Storage → Create Database → Upstash for Redis*. Choose the free plan and the same region as your functions (the default is Washington D.C., `iad1`), then connect it to the project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
2. **Turn on demo mode:** *Settings → Environment Variables →* add `DEMO_MODE` = `true`.
3. **Redeploy:** *Deployments → … → Redeploy*. Environment variables only apply to new deployments.
4. **Open the site.** The login page shows **სწრაფი შესვლა (დემო)** with one-click buttons for **Admin, Manager and Employee**. The first click loads the demo data (7 users, 5 areas, 66 plants, tasks, schedules and photos) into the empty database. After that, everything you do is saved permanently. Use **როლის შეცვლა** (switch role) in the yellow banner to try another role.

`https://<your-app>.vercel.app/api/health` shows the state: `"status":"ok","store":"redis","demoMode":true`. If anything is missing, it lists the problem, and so does the login page.

**About security:**
- In demo mode, **anyone who opens the site can enter as admin**. Remove `DEMO_MODE` (and redeploy) once you're done testing; normal email and password login keeps working, with demo accounts using the password `Demo12345`.
- Without `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`, login tokens are signed with keys derived from the database credential (`MONGODB_URI` or the Upstash token), so connecting a database is all the setup needed. For long-term production use, set your own (`openssl rand -base64 48`). Changing the database password then no longer signs everyone out.

**Other options:**
- **Without demo mode,** open `/signup`. The first account becomes the admin, who invites others from *მომხმარებლები* (Users).
- **To load or reset demo data from your computer,** copy `KV_REST_API_URL` and `KV_REST_API_TOKEN` (*Storage → your database → .env.local tab*) into `.env.local` and run `npm run seed` (or `npm run seed -- --reset`).

**Limits (free plan):** 256 MB of data and 500K commands a month. A first demo login uses about 100 commands, and a full e2e run about 600. This setup is for **testing**; move to Atlas before real use.

**QR codes** encode the URL of the domain they were generated on, so print labels from your production domain.

### Moving to MongoDB Atlas later

1. In Atlas, create a cluster and a database user, and under *Network Access* allow `0.0.0.0/0`, because Vercel has no fixed IPs.
2. In Vercel, add `MONGODB_URI` (the *Storage → MongoDB Atlas* integration sets it automatically; optionally also `MONGODB_DB`). Ideally also add your own `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`, remove `DEMO_MODE` once you're done testing, and redeploy. `MONGODB_URI` takes priority over Redis automatically. Then you can remove the Upstash integration.
3. Test data in Redis is **not** migrated automatically. Run `npm run seed` against Atlas for demo data, or start fresh with `/signup`.

## Project structure

```
src/
  proxy.ts                 # (Next 16's "middleware") page auth guard + silent refresh redirect
  app/
    (auth)/login, signup   # public pages
    (app)/...              # authenticated pages (dashboard, areas, plants, scan, tasks, my-tasks, …)
    api/                   # REST route handlers
      auth/                # login, signup, refresh, logout, me, invite, change-password
      areas, plants, species, tasks, schedules, issues, notifications, photos, users, invites, dashboard
  lib/
    db.ts                  # getDb(): MongoDB or local store, indexes, sequential codes
    local-store.ts         # embedded MongoDB-compatible engine (mingo) + file backend (.data/)
    redis-backend.ts       # Upstash Redis backend for the embedded engine (Vercel testing)
    demo.ts, demo-seed.ts  # DEMO_MODE one-click login + demo dataset (also used by npm run seed)
    photo-store.ts         # photos: GridFS | Redis | .data/photos
    jwt.ts / auth.ts       # token signing/verification, sessions, cookies, requireUser()
    access.ts              # role scoping (manager ↔ areas, assignment rules)
    maintenance.ts         # task creation, recurrence, next/last maintenance dates
    schemas.ts             # zod validation
    constants.ts           # enums + Georgian labels
  components/              # UI (shadcn/ui-style primitives in components/ui)
scripts/seed.ts          # demo data (either store)
scripts/e2e-test.mjs     # end-to-end API test
```

## Auth design (and adding Google sign-in later)

- `POST /api/auth/login` checks bcrypt and calls `issueSession(user)`, which sets `gm_access` (path `/`) and `gm_refresh` (path `/api/auth`, stored in the `sessions` collection with a TTL index).
- `proxy.ts` verifies the access token on every page request. If it's missing or expired, the user is redirected to `GET /api/auth/refresh?next=…`, which rotates the refresh token and sends them back (or to `/login`).
- The client `api()` helper retries once after `POST /api/auth/refresh` when it gets a 401.
- Deactivating a user or changing their role revokes their refresh sessions. The change takes effect within 15 minutes, when the access token expires.

**Google sign-in:** add `/api/auth/google` (start) and `/api/auth/google/callback` routes. In the callback, verify the ID token, find the user by `providers.google.sub` or by email (respecting the invite-only rule), and then call the same `issueSession(user)`. The `UserDoc.providers` field is already reserved for this, and nothing else needs to change.

## Notes and known limitations

- Vercel limits request bodies to about 4.5 MB. Photos are compressed in the browser, and the API rejects anything over 4 MB.
- Map tiles come from the public OpenStreetMap servers. For heavy production use, switch the tile URL in `components/map-inner.tsx` to a provider such as MapTiler or Stadia.
- The camera scanner needs HTTPS (Vercel provides it) or `localhost`.
- There's no login rate limiting yet. Consider adding Upstash rate limiting before going public.
- shadcn/ui components were written by hand in `components/ui`. `components.json` is included, so `npx shadcn add <component>` works.
