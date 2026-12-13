# Showtime: Event Ticket Booking System

A full-stack app for browsing and booking tickets to concerts, conferences, sports and theatre. Users register, search upcoming events, book tickets and cancel bookings; admins manage events and seats. Built test-first for the Incubyte TDD kata.

## Live demo

- **App:** https://event-ticket-booking-frontend-e284.onrender.com/
- **API health check:** https://event-ticket-booking-0dwq.onrender.com/api/health

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | admin123 |
| User | user@example.com | user123 |

Both run on Render's free tier, which sleeps after about 15 minutes idle; the first request can take 30 to 50 seconds while the API wakes up.

![Events page](docs/screenshots/events.png)

## Features

**Users**
- Register and log in (JWT authentication)
- Browse upcoming events, soonest first
- Search by name, venue, category, date range and price range
- Book tickets: the Book button is disabled when an event is sold out or has started
- My bookings: see every booking with its total, and cancel any booking whose event has not started

**Admins**
- Create, edit and delete events
- Add seats to an event

## Tech stack

| Layer | Choice |
|---|---|
| Backend | Node.js, TypeScript, Express |
| Database | PostgreSQL (Neon) via Prisma ORM |
| Auth | JWT + bcrypt, roles `USER` / `ADMIN` |
| Validation | Zod |
| Backend tests | Jest + Supertest against a real PostgreSQL test database |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router |
| Frontend tests | Vitest + React Testing Library + user-event |

## Business rules and how they are enforced

| Rule | Where |
|---|---|
| Event codes are unique (create and update) | `event.service.ts`: `assertCodeIsFree`, returns 409 |
| Tickets must be a whole number from 1 up to the seats available; invalid requests leave seats unchanged | Zod schema (400) plus the atomic seat update |
| Events that have started cannot be booked | Checked in the service and again inside the atomic update |
| No overselling under concurrent bookings | One conditional `UPDATE ... WHERE seatsAvailable >= tickets` inside a transaction (`booking.repository.ts`); covered by a test that fires 10 simultaneous bookings at 5 seats |
| Booking stores user, event, tickets, total price (price at booking time × tickets), booked-at time and status | `Booking` model; total is computed with `Decimal` and stored, so later price changes never alter it |
| Only the owner can cancel, only before the event starts, never twice; cancelling returns the tickets | `booking.service.ts`: 403 / 400 / 409, then one transaction flips the status and restores seats |
| Self-registration can never create an admin | `role` is never read from the request; admins come from the seed script |

## Project structure

```
backend/
  prisma/            schema, migrations, seed script
  src/
    routes/          URL to controller mapping, auth middleware attached here
    controllers/     HTTP only: parse input, call service, send response
    services/        business rules
    repositories/    all database access
    validation/      Zod schemas
    middleware/      requireAuth, requireAdmin, central error handler
  tests/             API tests (Supertest) and test helpers
frontend/
  src/
    api/             typed API client
    context/         auth state
    components/      ticket card, booking panel, filters, forms, layout
    pages/           events, my bookings, admin, login, register
docs/                screenshots and test reports
prompts/             AI chat history
```

## Running locally

### Prerequisites
- Node.js 18 or newer
- A PostgreSQL database for development and a **separate** one for tests. A free [Neon](https://neon.tech) project with two databases works well, as does a local PostgreSQL.

### Backend
```bash
cd backend
npm install
cp .env.example .env              # set DATABASE_URL and JWT_SECRET
cp .env.test.example .env.test    # set DATABASE_URL to the TEST database
npx prisma migrate dev            # creates the tables
npm run seed                      # admin, demo user and sample events
npm run dev                       # http://localhost:4000/api
```

Seeded accounts:

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | admin123 |
| User | user@example.com | user123 |

Seed events are dated 30 to 90 days after the seed runs and include one event with 3 seats left and one sold out, so the UI states are visible straight away. Re-running the seed refreshes the dates.

### Frontend
```bash
cd frontend
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:4000/api
npm run dev              # http://localhost:5173
```

## Tests

```bash
cd backend && npm test             # or npm run test:coverage
cd frontend && npm test            # or npm run test:coverage
```

The backend suite resets the test database before the run and empties every table before each test, so tests are independent. Because the test database is remote, the suite takes a couple of minutes; a local PostgreSQL makes it much faster.

| Suite | Tests | Statements | Branches | Lines |
|---|---|---|---|---|
| Backend (Jest + Supertest) | 78 passed | 97.9% | 86.3% | 98.6% |
| Frontend (Vitest + RTL) | 37 passed | 84.0% | 88.8% | 84.0% |

Full reports: [backend](docs/backend-test-report.txt), [frontend](docs/frontend-test-report.txt)

## Deployment

| Part | Platform | Settings |
|---|---|---|
| API | Render Web Service | Root `backend`; build `npm install --include=dev && npx prisma generate && npm run build`; start `npx prisma migrate deploy && npm start`; env `DATABASE_URL`, `JWT_SECRET`, `NODE_VERSION=20` |
| Frontend | Render Static Site | Root `frontend`; build `npm install && npm run build`; publish `dist`; env `VITE_API_URL`; rewrite `/*` to `/index.html` so client-side routes survive a refresh |
| Database | Neon PostgreSQL | Separate databases for the app and for tests |

## API

All event and booking endpoints need `Authorization: Bearer <token>`.

| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/events` | User |
| GET | `/api/events/search?name=&venue=&category=&from=&to=&minPrice=&maxPrice=` | User |
| POST | `/api/events` | Admin |
| PUT | `/api/events/:id` | Admin |
| DELETE | `/api/events/:id` | Admin |
| POST | `/api/events/:id/book` with `{ "tickets": 2 }` | User |
| POST | `/api/events/:id/add-seats` with `{ "seats": 50 }` | Admin |
| GET | `/api/bookings/me` | User |
| POST | `/api/bookings/:id/cancel` | Booking owner |

Errors always have the shape `{ "error": { "code": "...", "message": "..." } }`.

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Booking panel](docs/screenshots/booking.png) |
| ![My bookings](docs/screenshots/my-bookings.png) | ![Admin](docs/screenshots/admin.png) |

## My AI Usage

### Tool
Claude (Anthropic), one continuous session. The full unedited history is in [`prompts/`](prompts/), with credentials and local paths redacted.

### The short version
I drove the project and reviewed everything. Claude drafted most of the code and the tests. Every commit is mine: I ran every test locally, saw it fail, saw it pass, and committed it. Nothing went in unseen.

### What I decided
- **Stack:** Node/TypeScript/Express/Prisma on the backend, React on the front. Chosen to match my existing experience so I could review the output rather than trust it.
- **Architecture:** the layered route → controller → service → repository split, with injectable repositories so services are testable in isolation.
- **Database:** switched off SQLite to PostgreSQL on Neon once deployment became a goal. Set up the Neon project and both databases myself.
- **Design:** rejected the first generic dark-slate UI and specified the replacement in detail - paper palette, ticket-stub cards, perforation, category colours, action colour, price formatting, density. Several rounds of correction before it was right.
- **Seed data:** dated 30–90 days out so the demo does not rot, with the sold-out and 3-seats-left cases placed first so they are visible.
- **What I wrote myself:** the repository, git setup, the Neon databases, the first commit.

### What Claude drafted
The failing tests, then the implementation, for nearly every step - plus the README.

### What it took to keep it honest
- Every red step was run and observed before the implementation existed. The commit history shows the order.
- Every green step was run before committing; a failing suite stopped the commit.
- When something broke under real conditions, we fixed the cause, not the assertion: Neon round-trip latency blowing Jest and Prisma transaction timeouts, Tailwind config caching in the dev server, mock state leaking between frontend tests.
- Concurrency is the case worth naming: the seat update is one conditional `UPDATE ... WHERE seatsAvailable >= tickets` inside a transaction, and it is covered by a test that fires ten simultaneous bookings at five seats.

### Attribution
The kata asks for a `Co-authored-by` trailer on every commit where AI helped. Some commits are missing it - mostly implementation commits, and a few that bundled several steps together:

`314880f`, `6197939`, `d931452`, `90cd4b9`, `4ddbe43`, `019d2c3`, `461d500`, `16f8d5e`, `7b8ebcf`

The chat in `prompts/` is the accurate record of who wrote what.

### Reflection
Using AI this heavily moved the work from typing to judging, and judging turned out to be the harder skill. The failure modes were not syntax: they were a UI that looked like every other generated app, a concurrency bug that only appeared under real network latency, and tests that passed in isolation and failed in sequence. Catching those needed a review loop and a working knowledge of what the code was meant to do. The part I would do differently is commit granularity - several steps went in together, which makes the history less useful as a record than it should be.
