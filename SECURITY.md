# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `main` (latest) | ✅ |
| Older commits / snapshots | ❌ |

Security fixes are applied to the current `main` branch only.

## Reporting a Vulnerability

If you find a security vulnerability, **please do not open a public issue**.

Instead, report it privately to the maintainer:

- Open a [private vulnerability report](https://github.com/Hassaan2835/healthcare-appointment-app/security/advisories/new)
  (GitHub Security Advisories), or
- Contact the maintainer through their GitHub profile at
  https://github.com/Hassaan2835

Please include:

- A description of the vulnerability and where it is (file / endpoint)
- Steps to reproduce it, if possible
- The impact you believe it has (e.g. data exposure, auth bypass)

You can expect a response within a few days. Once a fix is ready, it will be
merged to `main` and credited in the release notes if you wish.

## Notes for contributors

- Never commit real secrets (database URLs, SMTP passwords, `NEXTAUTH_SECRET`)
  — use `.env.example` for placeholders only. `.env` is gitignored.
- Keep dependencies up to date and avoid adding packages with known
  vulnerabilities.
- Validate all API input with the Zod schemas in `src/lib/validation.js`
  and use the shared error helpers in `src/lib/api-errors.js`.
