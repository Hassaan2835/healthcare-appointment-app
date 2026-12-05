# Contributing to Healthcare Appointment App

Thanks for your interest in contributing! This project is a full-stack
healthcare appointment booking app built with **Next.js, Node.js and Prisma**,
developed as a 30-day build by Hassaan Khan. Contributions of any size are
welcome — bug fixes, docs, tests, and new features.

Please read the [Code of Conduct](CODE_OF_CONDUCT.md) before contributing.

## Getting started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL (local or hosted) — the app uses Prisma with a `DATABASE_URL`

### Setup

```bash
git clone https://github.com/Hassaan2835/healthcare-appointment-app.git
cd healthcare-appointment-app
npm install
cp .env.example .env   # then fill in your own values
```

The `.env` file needs at minimum:

- `DATABASE_URL` — your PostgreSQL connection string
- `NEXTAUTH_URL` — e.g. `http://localhost:3000`
- `NEXTAUTH_SECRET` — any random secret for local development

Email (SMTP) and the public site URL (`NEXT_PUBLIC_SITE_URL`) are optional:
without SMTP settings the app still runs and logs what would have been sent.

### Running the app

```bash
npm run dev      # development server at http://localhost:3000
npm run build    # production build (must pass before a PR is merged)
npm start        # serve the production build
```

### Database

```bash
npm run db:generate   # generate the Prisma client
npm run db:push       # sync the Prisma schema to your database
npm run db:studio     # open Prisma Studio to inspect/edit data
```

## Tests

```bash
npm test         # Vitest unit tests (validation, API helpers, error handling)
npm run test:watch
npm run test:e2e  # Playwright smoke tests (home, doctors listing, login form)
```

See [docs/TESTING.md](docs/TESTING.md) for details. New behaviour should come
with a test where one fits, and existing tests must keep passing.

## How to contribute

1. **Check first** — look at the open issues and pull requests to avoid
   duplicating work. If your idea is new, open an issue to discuss it.
2. **Fork and branch** — fork the repo, then branch from `main`:
   `git checkout -b fix/short-description` or `feat/short-description`.
3. **Keep it focused** — one change per pull request, following the existing
   patterns: server components where possible, Prisma for data access,
   Zod schemas in `src/lib/validation.js` for API input, and the shared
   error helpers in `src/lib/api-errors.js`.
4. **Match the style** — the app uses a dark navy/mint theme and Tailwind
   utility classes; reuse the components in `src/components` instead of
   duplicating markup.
5. **Verify locally** — run `npm run build` and `npm test` before pushing.
   Both must pass.
6. **Open a pull request** — fill in the template, describe what changed
   and why, and link any related issue. Small, reviewable PRs get merged
   fastest.

## Project docs

- [docs/ROADMAP.md](docs/ROADMAP.md) — the 30-day build plan and progress
- [docs/API.md](docs/API.md) — API endpoints and examples
- [docs/TESTING.md](docs/TESTING.md) — how testing works in this repo

## Questions?

Open an issue — that is the fastest way to reach the maintainer.
