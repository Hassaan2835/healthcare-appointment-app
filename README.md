# Healthcare Appointment App

[![License: MIT](https://img.shields.io/badge/License-MIT-mint.svg)](LICENSE)
[![Next.js 14](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748.svg)](https://www.prisma.io/)
[![Tests](https://img.shields.io/badge/tests-53%20unit%20%2B%203%20E2E-brightgreen.svg)](docs/TESTING.md)

Full-stack healthcare appointment booking app built with **Next.js, Node.js and Prisma** — patients find verified doctors in Rawalpindi and Islamabad, book a visit in minutes, and manage everything from one dashboard. Admins run the whole clinic from theirs.

> 30-day build project by **Hassaan Khan** — Full Stack Developer (Rawalpindi, Pakistan). All 30 days are shipped; the app is deployment-ready — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the live-deploy steps.

## Screenshots

Five screenshots were captured from a local run of the app with Playwright (the doctors listing uses the built-in sample data when no database is configured). The PNG files live in `docs/screenshots/` and are added to the repo with the binary-capable upload — the automated snapshot push used for this project only handles text files, so the images are not in this commit yet. Regenerate them any time with `node scripts/capture-screenshots.cjs` while the dev server is running.

| Screen | Route | File |
|---|---|---|
| Home — hero with doctor search | `/` | `docs/screenshots/home.png` |
| Find a doctor — search, filters, ratings | `/doctors` | `docs/screenshots/doctors.png` |
| Doctor detail — profile, fee, reviews | `/doctors/1` | `docs/screenshots/doctor-detail.png` |
| Sign in | `/login` | `docs/screenshots/login.png` |
| API documentation | `/api-docs` | `docs/screenshots/api-docs.png` |

## Features

### For patients

- **Find doctors** — search by name, specialty, hospital or city; filter by fee range, minimum experience and availability; sort by fee, experience or newest; paginated results with real average ratings on every card.
- **Doctor detail pages** — qualifications, timings, languages, consultation fee, and reviews from patients who actually visited.
- **Book appointments** — pick a date and time slot; a taken slot returns `409` so double-booking is impossible. Cancel or reschedule while the booking is still open.
- **Patient dashboard** — upcoming, past, cancelled and completed visits with status filters and pagination.
- **Reviews and ratings** — 1–5 stars plus a comment, only after a completed visit; one review per patient per doctor.
- **Profiles** — email/password accounts (NextAuth), protected routes, and profile-picture upload (JPG/PNG/WebP, max 2 MB).

### For admins

- **Admin dashboard** — manage users and roles, move bookings through `PENDING → CONFIRMED → COMPLETED`, toggle doctor availability, and update fees and experience.
- **Email notifications** — patients are emailed on booking, reschedule, cancellation and admin status changes. Sending is fail-soft: a booking never fails because an email did.

### Platform

- **Documented REST API** — 19 operations across 14 paths ([OpenAPI 3.0.3](public/openapi.json)), rendered live in-app at `/api-docs` so the spec and the page can never drift apart. Zod validation and one shared error shape on every route.
- **Quality** — 53 Vitest unit tests and 3 Playwright end-to-end smoke tests ([docs/TESTING.md](docs/TESTING.md)), dark mode with a theme toggle, responsive layout, and SEO (Open Graph, JSON-LD structured data, sitemap and robots).

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, Tailwind CSS |
| Backend | Node.js, Next.js API Routes |
| Database | Prisma ORM, PostgreSQL |
| Auth | NextAuth (credentials provider) |
| Validation | Zod |
| Email | nodemailer (any SMTP provider) |
| Tests | Vitest (unit), Playwright (E2E) |
| Deployment | Vercel |

## Project Structure

```text
src/
  app/            Pages and API routes (home, doctors, booking,
                  dashboard, admin, profile, api-docs, auth)
  components/     Reusable UI (DoctorCard, BookingForm, Pagination,
                  StarRating, ReviewForm, dashboard and admin tables)
  lib/            Prisma client, auth options, validation schemas,
                  shared API errors, email, SEO helpers
prisma/
  schema.prisma   User, Doctor, Appointment, Review models
public/
  openapi.json    Machine-readable API spec (OpenAPI 3.0.3)
docs/
  API.md          Human-readable API reference
  PORTFOLIO.md    Ready-to-publish portfolio entry for this project
  ROADMAP.md      The 30-day build plan, day by day
  TESTING.md      How to run the unit and E2E suites
  screenshots/    Screenshots used in this README
e2e/              Playwright smoke tests
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL (only needed for real data — without it the public pages fall back to built-in sample doctors, so you can explore the UI immediately)

### Run it locally

```bash
git clone https://github.com/Hassaan2835/healthcare-appointment-app.git
cd healthcare-appointment-app
npm install
cp .env.example .env   # fill in your own values, see below
npx prisma db push     # create the tables (skip to use sample data)
npm run dev            # http://localhost:3000
```

### Environment variables

Copy `.env.example` to `.env`. Everything except `DATABASE_URL` is optional — the app runs without SMTP or a site URL, it just skips emails and canonical links.

| Variable | Required | What it does |
|---|---|---|
| `DATABASE_URL` | For real data | PostgreSQL connection string for Prisma |
| `NEXTAUTH_URL` | Yes | App URL, e.g. `http://localhost:3000` |
| `NEXTAUTH_SECRET` | Yes | Secret used to sign auth sessions |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | No | SMTP server for appointment emails (any provider) |
| `EMAIL_FROM` | No | Sender shown on appointment emails |
| `NEXT_PUBLIC_SITE_URL` | No | Deployed site URL, used for canonical links and absolute Open Graph URLs |

Without SMTP settings the app still works: the email is skipped and logged to the console instead, and a failed send never fails the booking itself.

### Scripts

```bash
npm run dev        # Start the dev server
npm run build      # Production build
npm run lint       # Lint (runs as part of the build)
npm test           # Vitest unit tests (53 tests)
npm run test:e2e   # Playwright smoke tests (3 tests, dev server on :3000)
npx prisma studio  # Browse the database in Prisma Studio
```

## API

The full reference is in [docs/API.md](docs/API.md) and the live in-app page at `/api-docs`. There are no API keys — sign in through the login page and the browser sends the NextAuth session cookie. Every error shares one shape:

```json
{ "error": "message", "details": [{ "field": "date", "message": "..." }] }
```

| Area | Endpoints |
|---|---|
| Doctors | `GET /api/doctors`, `GET /api/doctors/[id]`, reviews at `GET/POST /api/doctors/[id]/reviews` |
| Appointments | `POST /api/appointments`, `PATCH /api/appointments/[id]` (reschedule), `DELETE /api/appointments/[id]` (cancel) |
| Profile | `PATCH /api/profile`, avatar upload at `POST/DELETE /api/profile/avatar` |
| Admin | User roles, appointment status, doctor availability under `/api/admin/*` |
| Auth | NextAuth credentials sign-in (`/api/auth/*`) |

## Deployment

The app targets **Vercel** and is deployment-ready — see the step-by-step
guide in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): create a hosted PostgreSQL
database, import the repo in Vercel, set `DATABASE_URL`, `NEXTAUTH_URL`,
`NEXTAUTH_SECRET` and `NEXT_PUBLIC_SITE_URL`, then deploy and verify. The live
deployment itself still has to be done once in the Vercel dashboard, so **no
live URL is published in this repo yet** — it will be added here once a
deployment is confirmed loading.

## Roadmap

Built one feature a day for 30 days — see [docs/ROADMAP.md](docs/ROADMAP.md) for the full plan.

- **Week 1:** Setup, layout, database models, authentication
- **Week 2:** Frontend — doctors, booking form, dashboards
- **Week 3:** Backend APIs, validation, email notifications
- **Week 4:** Polish, tests, open-source readiness, portfolio, final README — and deployment

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, testing and pull-request instructions. Please also read the [Code of Conduct](CODE_OF_CONDUCT.md). Found a security issue? See [SECURITY.md](SECURITY.md) — report it privately, not in a public issue.

## License

This project is licensed under the MIT License — see [LICENSE](LICENSE).

## Author

**Hassaan Khan** — [GitHub](https://github.com/Hassaan2835) | [Portfolio](https://www.hassaankhan.dev)

Portfolio entry for this project (title, description, tech stack, key features, links): see [docs/PORTFOLIO.md](docs/PORTFOLIO.md).
