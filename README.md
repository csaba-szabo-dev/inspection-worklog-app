# Inspection Work Log App

Production-ready full-stack inspection and work-log application built with Next.js App Router, TypeScript, Prisma, PostgreSQL, JWT session cookies, and Tailwind CSS.

## Live Deployment

- Live app: [inspection-worklog-app.vercel.app/login](https://inspection-worklog-app.vercel.app/login)
- Production stack: `Vercel` + `Neon PostgreSQL` + `Resend` + `Namecheap DNS`
- Production features enabled:
  - email-verified registration flow
  - protected dashboard and form routes
  - PDF export
  - online PostgreSQL persistence

## Features

- Secure registration and login with hashed passwords using `bcryptjs`
- Email verification before first successful login
- JWT-based authentication stored in HTTP-only, same-site cookies
- Protected routes for dashboard and form pages
- PostgreSQL persistence via Prisma ORM
- Structured inspection form inspired by the provided paper work-log image
- Create, edit, list, and download form submissions as PDF
- Frontend and backend validation using Zod
- Security headers, origin checks for mutating requests, and Prisma-based SQL injection protection
- Typed, modular service layer for easier future expansion such as roles or additional form types

## Tech Stack

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- Prisma ORM
- PostgreSQL
- JOSE for JWT signing/verification
- `pdf-lib` for PDF export
- `pino` for structured logging

## Folder Structure

```text
app/
  (auth)/login|register    Auth pages
  dashboard                Protected dashboard
  forms/new|[id]           Create/edit form pages
  api/                     REST endpoints
components/
  auth/                    Auth UI components
  dashboard/               Dashboard widgets
  forms/                   Reusable form UI
lib/
  auth/                    Session helpers and guards
  config/                  Environment validation
  db/                      Prisma client
  pdf/                     PDF builder
  security/                JWT, password, CSRF, headers
  services/                Business logic layer
  validators/              Zod schemas
prisma/
  schema.prisma            Database schema
types/
  form.ts                  Shared TypeScript types
```

## Environment Variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Required variables:

- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: long random secret, minimum 32 characters
- `APP_URL`: public application URL such as `http://localhost:3000`
- `EMAIL_FROM`: sender identity for verification emails
- `RESEND_API_KEY`: optional Resend API key for real email delivery
- `EMAIL_VERIFICATION_TOKEN_TTL_HOURS`: optional token lifetime in hours

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create the database and run Prisma migration:

```bash
npx prisma migrate dev --name init
```

3. Generate Prisma client if needed:

```bash
npx prisma generate
```

If you enabled real verification emails, also configure:

- `EMAIL_FROM`
- `RESEND_API_KEY`

Without `RESEND_API_KEY`, the app will log the verification link on the server in development instead of sending an email.

4. Start the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000)

## REST API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/forms`
- `POST /api/forms`
- `GET /api/forms/:id`
- `PUT /api/forms/:id`
- `GET /api/forms/:id/download`

The app also supports the requested non-`/api` aliases through middleware rewrites:

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/resend-verification`
- `GET /auth/verify-email`
- `GET /forms`
- `POST /forms`
- `PUT /forms/:id`
- `GET /forms/:id/download`

## Security Notes

- Passwords are hashed with bcrypt before storage
- JWTs are stored in HTTP-only cookies
- Cookies use `sameSite: "strict"` and are `secure` in production
- Mutating requests enforce same-origin checks
- Strong security headers are set in middleware
- Prisma parameterization mitigates SQL injection
- React escapes rendered content by default to reduce XSS risk

## Production Readiness

- Keep `JWT_SECRET` unique per environment
- Run behind HTTPS in production
- Add rate limiting with your edge or load balancer
- Add background jobs or queues if PDF generation volume grows significantly
- Consider introducing role-based access control through a future `Role` model

## Deployment Notes

- Hosting: `Vercel`
- Database: `Neon`
- Email delivery: `Resend`
- DNS/domain management: `Namecheap`
- For production deploys, keep all secrets in Vercel Environment Variables and never commit them to Git.

## Notes

The current implementation is intentionally modular and ready for extension:

- add `Role` and `Permission` tables for admin workflows
- support multiple form templates by introducing a `formType` discriminator
- move logging to a centralized sink in production
- add integration and end-to-end tests in CI
