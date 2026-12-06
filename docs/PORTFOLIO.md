# Portfolio entry — Healthcare Appointment App

Day 28 — a ready-to-drop-in portfolio entry for this project, written from
what actually shipped (Days 1–28). Nothing here invents a live URL, a
deployment status or usage numbers: the app is built and tested, but no
live URL is published in this repo yet. Add the live link below once the
deployment URL is confirmed.

> Publishing this entry on https://www.hassaankhan.dev needs the portfolio
> site's own repo (HassaanKhanPortfolio), which is not part of this
> repository. Copy the card below into it when ready.

## Project card (copy-paste ready)

**Title:** Healthcare Appointment App

**Tagline:** Find a doctor, book a visit, manage it all in one place.

**Description:** Full-stack appointment booking app for patients in
Rawalpindi and Islamabad. Patients search verified specialists by
specialty, fee and availability, book a time slot, and manage or review
their visits from a dashboard. Admins run the whole clinic from their
own dashboard — users, bookings and doctor availability. Built in 30
days, one shipped feature a day, with a documented REST API, automated
tests and open-source-ready docs.

**Tech stack:** Next.js · React · Tailwind CSS · Node.js (API Routes) ·
Prisma ORM · PostgreSQL · NextAuth · Zod · Vitest · Playwright ·
nodemailer · Vercel

**Links:**
- Code: https://github.com/Hassaan2835/healthcare-appointment-app
- API docs: see `docs/API.md` (live in-app page: `/api-docs`)
- Full write-up: see `docs/PORTFOLIO.md` (this file)

**Status:** Built Oct–Nov 2026 · MIT licensed · open-source ready

## What it does (shipped features)

- **Find doctors** — search, specialty and availability filters, fee
  range, minimum experience, sorting, pagination, and real average
  ratings on every listing and detail page.
- **Book appointments** — date and time-slot booking with conflict
  detection (a taken slot returns `409`), plus cancel and reschedule
  while a booking is still open.
- **Patient dashboard** — upcoming, past, cancelled and completed
  visits, with status filters and pagination.
- **Reviews and ratings** — 1–5 stars plus a comment, only after a
  completed visit; one review per patient per doctor.
- **Admin dashboard** — manage users and roles, move bookings through
  `PENDING → CONFIRMED → COMPLETED`, toggle doctor availability, and
  update fees and experience.
- **Accounts and profiles** — email/password sign-in (NextAuth),
  protected routes, profile pages with picture upload (JPG/PNG/WebP,
  max 2 MB).
- **Email notifications** — booking, reschedule, cancellation and
  admin-status emails via SMTP; fail-soft, so a booking never fails
  because an email did.
- **API** — 14 documented endpoints (OpenAPI 3.0.3 in
  `public/openapi.json`, rendered live at `/api-docs`), Zod validation
  and one shared error format on every route.
- **Quality** — 53 Vitest unit tests and 3 Playwright end-to-end smoke
  tests, dark mode with a theme toggle, responsive layout, and SEO
  (Open Graph, JSON-LD structured data, sitemap and robots).

## For the portfolio site

Suggested placement: alongside the other healthcare projects
(IGS Healthcare Platform, Medins Healthcare Catalog) in the projects
showcase. Suggested thumbnail: a screenshot of the doctors listing or
the patient dashboard — Day 29 adds the final screenshots to the
README; use one of those.
