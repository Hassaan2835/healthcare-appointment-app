# Deployment

Last verified: Day 30 of the 30-day roadmap (2026-12-08) — production build
(`npm run build`) and the unit test suite (`npm test`, 53 tests) pass from a
clean checkout. This guide makes the repo **deployment-ready**: it does not
deploy anything by itself. The live deployment still has to be done once, in
the Vercel dashboard, by the repository owner.

**Status: not live yet.** No Vercel project is linked to this repo and no live
URL exists. Do not add a URL here until a deployment has actually been
verified loading — see step 5.

## What you need before you start

1. **A Vercel account** with access to this GitHub repository
   (`Hassaan2835/healthcare-appointment-app`).
2. **A hosted PostgreSQL database.** The app uses Prisma with
   `provider = "postgresql"` (`prisma/schema.prisma`), so it needs a real
   Postgres connection string. Any of these works:
   - [Neon](https://neon.tech) (free tier is enough to start)
   - [Supabase](https://supabase.com) (free tier, Postgres included)
   - Vercel Postgres / Vercel Marketplace Postgres
   - Any other hosted Postgres you can reach over the internet
3. **The environment variables** listed below. Nothing else is required to
   deploy; SMTP is optional (see step 4).

> Without a hosted database the deployed app still starts, but it falls back
> to the built-in sample doctors and no real bookings can be stored. Deploy
> the database first, then the app.

## 1. Create the hosted database

1. Create a Postgres database in Neon, Supabase, or your provider of choice.
2. Copy its connection string. It looks like:
   `postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require`
3. Keep it somewhere safe — it goes into Vercel as `DATABASE_URL` in step 3.
   Never commit it to the repo (`.env` is gitignored for this reason).

## 2. Create the Vercel project

1. In the [Vercel dashboard](https://vercel.com/dashboard), click
   **Add New → Project** and import
   `Hassaan2835/healthcare-appointment-app` from GitHub.
2. Framework preset: **Next.js** (auto-detected). Leave the build and output
   settings at their defaults:
   - Build command: `npm run build`
   - Output directory: (Next.js default)
   - Install command: `npm install` (runs `prisma generate` via
     `postinstall`, so the Prisma client is generated at build time)
3. Do **not** deploy yet — set the environment variables first (step 3).

## 3. Set the environment variables

In the Vercel project go to **Settings → Environment Variables** and add
these for the **Production** environment (add them to Preview too if you want
preview deployments to work the same way):

| Variable | Value | Notes |
|---|---|---|
| `DATABASE_URL` | Your hosted Postgres connection string from step 1 | Required. Without it, no real data is stored. |
| `NEXTAUTH_URL` | The live URL of the deployed app, e.g. `https://your-app.vercel.app` | Required. Must match the real deployed URL exactly. Set it **after** the first deploy gives you the URL, then redeploy (see step 5). |
| `NEXTAUTH_SECRET` | A long random string, e.g. the output of `openssl rand -base64 32` | Required. Never reuse the local-development value. |
| `NEXT_PUBLIC_SITE_URL` | Same as `NEXTAUTH_URL` | Used for canonical links and absolute Open Graph URLs (Day 25 SEO). Until it is set, no canonical links are emitted. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Your SMTP provider's settings | Optional. Until these are set, the app runs and **logs** booking emails instead of sending them (Day 19). See step 4. |

See `.env.example` in the repo for the same list with local-development
placeholder values.

## 4. (Optional) Email sending

Appointment emails (booking confirmation, reschedule, cancellation) are
implemented with Nodemailer (`src/lib/email.js`). Any SMTP provider works —
Gmail App Password, SendGrid, Mailgun, and others. Fill in the `SMTP_*`
variables from step 3 and redeploy. If you skip this step the app still works;
emails are logged to the server console instead of being sent.

## 5. Deploy and verify

1. Click **Deploy** in Vercel. The first build takes a few minutes.
2. Vercel assigns a URL such as `https://healthcare-appointment-app.vercel.app`.
   Open it and check:
   - The home page loads and the doctor search works.
   - `/doctors` lists doctors from the database (not the sample data — if
     you see the sample doctors, `DATABASE_URL` is missing or wrong).
   - Sign in works (`/login`) and a test booking can be created.
   - `/api-docs` loads.
3. Now that you know the real URL, go back to **Settings → Environment
   Variables**, set `NEXTAUTH_URL` and `NEXT_PUBLIC_SITE_URL` to that exact
   URL, and **redeploy** (Deployments → ⋯ → Redeploy). This second deploy is
   required — NextAuth and the SEO canonical links read these values at
   build time.
4. After the redeploy, sign in once more and confirm the session persists
   (this proves `NEXTAUTH_URL` / `NEXTAUTH_SECRET` are correct).
5. Record the live URL in `README.md` (Deployment section) and in
   `NEXT_PUBLIC_SITE_URL` — only after step 2 has confirmed the site actually
   loads.

## 6. Apply the database schema

The Prisma schema lives in `prisma/schema.prisma`. Against the hosted
database, run once from a machine with the repo checked out and
`DATABASE_URL` set to the hosted connection string:

```bash
npx prisma db push
```

This creates the `User`, `Doctor`, `Appointment` and `Review` tables. Run it
again after any future schema change. (Local development uses the same command
against a local Postgres, or the sample-data fallback when no database is
configured.)

## After deployment

- **Custom domain (optional):** add it in Vercel under Settings → Domains,
  then update `NEXTAUTH_URL` and `NEXT_PUBLIC_SITE_URL` to the custom domain
  and redeploy.
- **Monitoring:** Vercel's deployment logs and Analytics cover uptime and
  errors; database usage is visible in your Postgres provider's dashboard.
- **Redeploys are automatic:** every push to `main` triggers a new production
  deployment in Vercel.
- **Screenshots:** the five screenshots in `README.md` (`docs/screenshots/`)
  are not in this repo yet — the automated snapshot push used for this project
  only handles text files. Regenerate them any time with
  `node scripts/capture-screenshots.cjs` while the dev server is running, and
  upload the PNGs through the GitHub web UI.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Build fails on Vercel with a Prisma error | Prisma client not generated | `postinstall` runs `prisma generate` automatically; check the build log for the real error — do not add a `prisma generate` build step on top of it. |
| App loads but shows sample doctors | `DATABASE_URL` missing or wrong | Set it in Vercel (Production) and redeploy. |
| Sign-in fails / session does not persist | `NEXTAUTH_URL` does not match the deployed URL, or `NEXTAUTH_SECRET` missing | Set both exactly and redeploy. |
| Booking emails never arrive | SMTP variables not set | The app logs them instead (see step 4); add the `SMTP_*` variables and redeploy. |
| Pages show no canonical / OG URLs | `NEXT_PUBLIC_SITE_URL` unset | Set it to the live URL and redeploy. |
