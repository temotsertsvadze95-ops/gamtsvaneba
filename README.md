# გამწვანება — Greenery Management System

A mobile-first web app for managing green areas, individual trees and plants, field maintenance tasks with photo proof, and plant health history. Built with **Next.js 16 (App Router)** as a full-stack app, **MongoDB** (native driver), and **Tailwind + shadcn/ui**. The UI is in Georgian, and the app is ready to deploy on **Vercel**.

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
| **Photos** | Compressed in the browser (max 1600 px JPEG) and stored in **MongoDB GridFS**, then served via an authenticated route. |

## Getting started locally

```bash
npm install
cp .env.example .env.local     # fill in MONGODB_URI + two JWT secrets
npm run seed                   # optional demo data (Georgian), see below
npm run dev                    # http://localhost:3000
```

Without seed data, open `/signup` to create the first (admin) account.

### Demo data

`npm run seed` creates 7 users, 9 species, 5 Tbilisi areas, about 66 plants, schedules, tasks, and issues.
`npm run seed -- --reset` **drops all app collections first**.

| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.ge | Demo12345 |
| Manager | manager1@demo.ge, manager2@demo.ge | Demo12345 |
| Employee | employee1..4@demo.ge | Demo12345 |

## Deploying to Vercel

1. **MongoDB Atlas**: create a cluster and a database user. Under *Network Access*, allow `0.0.0.0/0`, because Vercel functions don't have fixed IPs.
2. Push this repo to GitHub and import it in Vercel. The framework preset is auto-detected.
3. Add the environment variables from `.env.example` in *Project → Settings → Environment Variables*.
4. Deploy. Indexes are created automatically on the first request.
5. Open `https://your-app.vercel.app/signup` and create the admin account, or run the seed against the production URI.

The QR codes encode the URL of the domain they were generated on, so **print labels from your production domain**.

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
    db.ts                  # cached MongoClient, indexes, GridFS bucket, sequential codes
    jwt.ts / auth.ts       # token signing/verification, sessions, cookies, requireUser()
    access.ts              # role scoping (manager ↔ areas, assignment rules)
    maintenance.ts         # task creation, recurrence, next/last maintenance dates
    schemas.ts             # zod validation
    constants.ts           # enums + Georgian labels
  components/              # UI (shadcn/ui-style primitives in components/ui)
scripts/seed.ts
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
