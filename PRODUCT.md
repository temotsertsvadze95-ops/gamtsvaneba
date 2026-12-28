# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Portfolio/demo project: no real organization uses it yet. The modeled users are a greenery maintenance team in Tbilisi:
- **Admin**: manages everything (areas, species, users, invites).
- **Manager**: works only in assigned areas, assigns work to their own employees, turns issues into tasks.
- **Employee**: in the field on a phone; sees own tasks, scans plant QR codes, completes tasks with photos, reports plant health and issues.

## Product Purpose
გამწვანება (Greenery Management System) manages green areas, individual trees and plants, field maintenance tasks with photo proof, and plant health history. As a demo, success means every screen in every state can be shown convincingly with the seeded demo dataset.

## Positioning
- **Photo proof required**: a task cannot be completed without at least one photo from the field.
- **Built for the field**: mobile-first; employees scan a plant's QR code, report problems, and update health outdoors on a phone.

## Operating Context
Field employees use phones outdoors at parks, streets, courtyards and squares. Managers and admins plan and review work. Each plant carries a printed QR label (A4 label sheet per area) that opens `/plants/T-00001`; a camera scanner with manual ID lookup is the fallback. Areas have a list view and a map view (Leaflet + OpenStreetMap).

## Capabilities and Constraints
- Auth: email + password; first sign-up is admin, then admin invite links only. Demo mode offers one-click login.
- Areas, plants (auto tag ID `T-00001`, species catalog, four health states: ჯანსაღი / ახლად დარგული / დაზიანებული / გამხმარი), tasks (watering, spraying, fertilizing, pruning, replacement, inspection; Pending → In progress → Completed), recurring schedules, health log, issue reports, in-app notifications (polled every 60 s).
- Photos compressed in the browser (max 1600 px JPEG).
- Stack: Next.js 16 App Router, Tailwind 4, shadcn/ui; MongoDB (Upstash Redis or local files as stand-ins); deploys on Vercel.
- UI is Georgian only. No other languages needed for now.

## Brand Commitments
- Keep the existing logo (`src/components/Logo`) and the green brand.
- Name: გამწვანება.

## Evidence on Hand
- Seeded demo dataset (`npm run seed`): 9 users, 8 Tbilisi areas, 120 plants across 12 species, ~78 tasks, 6 issues, ~100 generated field photos.
- No real customers, testimonials, or usage data. Do not fabricate them.

## Product Principles
1. Proof over claims: completed work is backed by a photo.
2. Field first: the employee's phone flow outdoors matters most.
3. Every plant is traceable: ID, QR, health history, maintenance record.
4. Roles see only what they act on.

## Accessibility & Inclusion
Screens must stay readable in bright sunlight and usable one-handed on a phone.
