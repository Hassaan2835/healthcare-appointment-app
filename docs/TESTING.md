# Testing

Day 26 added two test suites — Vitest unit tests and Playwright E2E
smoke tests. Both run without a database: the unit tests cover pure
helpers, and the E2E tests hit public pages whose API falls back to
the sample doctors when no `DATABASE_URL` is configured.

## Unit tests (Vitest)

```bash
npm test          # run once
npm run test:watch  # watch mode while developing
```

Tests live next to the code they cover (`src/lib/*.test.js`):

- `src/lib/validation.test.js` — the Day 18 Zod schemas: booking,
  reschedule, register, profile, doctor/review queries and the admin
  schemas, plus `validateBody` itself.
- `src/lib/appointments-api.test.js` — slot parsing (`parseSlot`),
  date folding (`combineDateAndSlot`), `slotLabelFromDate`,
  `canManageAppointment` and `serializeAppointment`.
- `src/lib/api-errors.test.js` — the shared `{ error, details? }`
  shape: `ApiError`, `validationError`, `errorResponse`,
  `handleApiError` and `parseJsonBody`.

## E2E smoke tests (Playwright)

```bash
npm run test:e2e
```

`e2e/smoke.spec.js` loads the home page, follows the Doctors link
to the listing, and checks the login form — in Chromium, against
the dev server started automatically on port 3000. First run on a
new machine needs the browser once:

```bash
npx playwright install chromium
```
