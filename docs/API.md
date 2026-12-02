# API Documentation

Day 21 — the machine-readable spec lives in
[`public/openapi.json`](../public/openapi.json) (OpenAPI 3.0.3) and the
human-readable reference is the in-app page at **`/api-docs`**, which
renders straight from that file so the two can never drift apart.

## Base URL

Local development: `http://localhost:3000`. All paths below are relative
to it.

## Authentication

There are no API keys. Sign in through the app's login page (email +
password, NextAuth credentials provider) and the browser sends the
session cookie with every request. Protected endpoints return `401`
without it.

## Errors

Every error shares one shape:

```json
{ "error": "message", "details": [{ "field": "date", "message": "..." }] }
```

Validation errors (`400`) always include `details` so a form can
highlight every bad field at once. Statuses used: `400` validation,
`401` not signed in, `403` not your resource, `404` not found, `409`
conflict (slot already booked, or the appointment can no longer be
changed), `500`/`503` the database cannot be reached.

## Endpoints

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| GET | `/api/doctors` | — | List doctors: search (`q`), `specialty`, `available`, fee range (`minFee`/`maxFee`), `minExperience`, `sort` (`fee-asc`, `fee-desc`, `experience`, `newest`), `page`, `limit` (default 20, max 50). Falls back to built-in sample data (`"source": "sample"`) when the database is unreachable. |
| GET | `/api/doctors/[id]` | — | One doctor, database first, then sample data. `404` when unknown. Database doctors carry their real average rating and review count. |
| GET | `/api/doctors/[id]/reviews` | — | A doctor's reviews, newest first: `{ average, count, reviews, total, page, limit, pages, canReview, myReview, source }`. `page` (default 1), `limit` (default 10, max 50). Signed in with a completed visit, `canReview` is `true` and `myReview` holds your own review. Sample doctors return their fixed rating/count with no written reviews. |
| POST | `/api/doctors/[id]/reviews` | Yes | Leave a review: `{ rating (1-5), comment? }`. Needs a `COMPLETED` appointment with the doctor (`403` otherwise). One review per patient per doctor — posting again updates it (`200` on update, `201` on create). |
| DELETE | `/api/reviews/[id]` | Yes | Delete your own review (or any review as admin). |
| POST | `/api/appointments` | Yes | Book a visit: `{ doctorId, date ("YYYY-MM-DD"), slot ("HH:MM AM/PM", optional), reason?, notes? }`. Date must be in the future. `201` on success, `404` for an unknown doctor, `409` for a taken slot. Sends a booking-confirmation email when SMTP is configured. |
| PATCH | `/api/appointments/[id]` | Yes | Reschedule: `{ date, slot?, reason?, notes? }`. Only the patient who booked it (or an admin), only while `PENDING` or `CONFIRMED`. `reason`/`notes` are only overwritten when present. |
| DELETE | `/api/appointments/[id]` | Yes | Cancel. The record is kept with status `CANCELLED`, never hard-deleted. |
| GET | `/api/admin/users` | Admin | List users: search (`q`, name or email), `role` (`PATIENT`, `DOCTOR`, `ADMIN`, `all`), `page`, `limit` (default 10, max 50). Passwords are never returned. |
| PATCH | `/api/admin/users/[id]` | Admin | Change a user's role: `{ role }`. Cannot change your own role, and the last admin cannot be demoted. |
| DELETE | `/api/admin/users/[id]` | Admin | Delete a user — their appointments, reviews and doctor profile go with them. Cannot delete yourself or the last admin. |
| PATCH | `/api/admin/appointments/[id]` | Admin | Move a booking along its lifecycle: `{ status }` — `PENDING` → `CONFIRMED`/`CANCELLED`, `CONFIRMED` → `COMPLETED`/`CANCELLED`. Closed bookings (`COMPLETED`/`CANCELLED`) cannot be reopened. The patient is emailed about the change. |
| PATCH | `/api/admin/doctors/[id]` | Admin | Update a doctor's listing: any of `{ specialization, fee, experience, available }` — only the fields sent are updated. |
| POST | `/api/register` | — | Create a patient account: `{ name, email, password (min 6), phone? }`. `201` on success, `409` when the email is already registered. |
| PATCH | `/api/profile` | Yes | Update your own name and phone. Email and role can never be changed here. |
| POST | `/api/profile/avatar` | Yes | Upload a profile picture (`multipart/form-data`, field `avatar`: JPG/PNG/WebP, max 2 MB). Stored under `public/uploads/avatars/`, URL saved on the user's `image` field. |
| DELETE | `/api/profile/avatar` | Yes | Remove your profile picture and clear `image`. |
| GET/POST | `/api/auth/*` | — | NextAuth session endpoints (sign in, sign out, session). The app signs in through its login page; there is no separate login API to call. |

## Examples

List cardiologists, cheapest first:

```bash
curl "http://localhost:3000/api/doctors?specialty=Cardiology&sort=fee-asc"
```

Book an appointment (signed in, so run with the browser's session cookie):

```bash
curl -X POST http://localhost:3000/api/appointments \
  -H "Content-Type: application/json" \
  -d '{"doctorId":"<id>","date":"2026-12-05","slot":"10:00 AM","reason":"Follow-up checkup"}'
```

## Keeping the docs honest

The page at `/api-docs` imports `public/openapi.json` at build time.
When an endpoint changes, update the spec first — the page follows
automatically. If the spec and the code disagree, the code wins and the
spec needs fixing, not the other way round.
