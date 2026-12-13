# TicketHub: Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata. Users register, search events, book tickets and cancel bookings. Admins manage events and seats. The backend was built test-first (red, then green commits) against a real PostgreSQL test database.

## Tech stack

| Layer | Tech |
|---|---|
| Backend | Node.js, TypeScript, Express 5, Prisma 6, PostgreSQL, Zod, JWT, bcrypt |
| Tests | Jest, Supertest, real PostgreSQL test database (no in-memory DB) |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |

## Features

- Register and log in with JWT authentication; admin accounts come only from a seed script.
- Browse upcoming events; search by name, venue, category, date range and price range.
- Book a chosen number of tickets (Book is disabled when sold out or started).
- My Bookings page with Cancel on cancellable bookings.
- Admin UI: create, update and delete events, and add seats.

## Business rules (all covered by tests)

1. Event codes are unique; duplicates on create or update return 409.
2. Tickets must be a whole number from 1 up to the seats available; invalid requests change nothing.
3. Events that have started cannot be booked.
4. Each booking stores user, event, tickets, unit price (snapshot), total price, booking time and status.
5. Only the owner can cancel, only before the event starts, never twice; seats return to the event.
6. Events with bookings cannot be deleted (409).
7. Concurrent bookings can never oversell (conditional atomic UPDATE plus a DB CHECK constraint).

## API

All routes except register and login require `Authorization: Bearer <token>`. Errors look like `{ "error": { "code", "message" } }`.

| Method and path | Who | Notes |
|---|---|---|
| `POST /api/auth/register` | public | Always creates a USER; any `role` in the body is ignored |
| `POST /api/auth/login` | public | Returns `{ token, user }` |
| `GET /api/events` | user | Upcoming events, soonest first |
| `GET /api/events/search` | user | `name, venue, category, from, to, minPrice, maxPrice` |
| `POST /api/events` | admin | 409 on duplicate code |
| `PUT /api/events/:id` | admin | Seats are not editable here |
| `DELETE /api/events/:id` | admin | 409 if the event has bookings |
| `POST /api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| `POST /api/events/:id/book` | user | `{ "tickets": 2 }` |
| `GET /api/bookings/me` | user | Own bookings, newest first |
| `POST /api/bookings/:id/cancel` | owner | 403 for anyone else |

## Setup

**Prerequisites:** Node.js 20.19+ (or 22.12+), PostgreSQL 16 (or Docker).

```bash
# 1. PostgreSQL with two databases (Docker example)
docker run --name ticketing-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16
docker exec -it ticketing-pg psql -U postgres -c "CREATE DATABASE ticketing;" -c "CREATE DATABASE ticketing_test;"

# 2. Backend
cd backend
npm install
cp .env.example .env
cp .env.test.example .env.test
npx prisma generate
npx prisma migrate deploy      # schema plus CHECK constraints
npm run seed:admin             # creates the admin from ADMIN_* in .env
npm run dev                    # http://localhost:3000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                    # http://localhost:5173 (proxies /api to :3000)
```

Default admin (change it in `backend/.env`): `admin@example.com` / `ChangeMe#123`.

## Running the tests

```bash
cd backend
npm test            # Jest, run in band against the ticketing_test database
npm run test:cov    # with coverage
```

The test setup refuses to run unless `DATABASE_URL` ends in `_test`, applies migrations to the test database, and truncates all tables before each test.

## Test report

- **9 test suites, 90 tests, all passing.**
- **Coverage:** statements 97.61%, branches 89.87%, functions 100%, lines 97.85%.
- Full output: [docs/test-report.txt](docs/test-report.txt)
- The git history shows the Red, Green pattern per backend feature (`test(...)` commit, then `feat(...)` commit): registration, login, auth and roles with event CRUD, add-seats and search, booking with concurrency, cancellation, admin seeding.

## Screenshots

### Events Discovery & Search
![Events Discovery](docs/screenshots/events.png)

### My Bookings & Cancellation
![My Bookings](docs/screenshots/bookings.png)

### Admin Event & Seat Management
![Admin Dashboard](docs/screenshots/admin.png)

## Design decisions

- **No overbooking:** booking runs one conditional `UPDATE ... WHERE seatsAvailable >= n AND startsAt > now`. PostgreSQL locks the row for the statement, so racing requests cannot both win. A 12-parallel-requests test proves it. A DB `CHECK (seatsAvailable >= 0)` is the last line of defence.
- **Atomicity:** the seat claim and the booking insert share one `$transaction`; cancellation flips the status with a conditional update and returns seats in the same transaction, so racing cancels return seats once.
- **Price snapshot:** the unit price is stored on the booking, so later price changes do not alter past bookings.
- **Source of truth in the database:** unique indexes (email, event code) and the FK `RESTRICT` produce the 409 errors, avoiding check-then-write races.
- **Roles:** `requireAuth` (401) and `requireRole` (403) run on the server; the React route guard is only UX.
- **Login hygiene:** unknown email and wrong password return the same 401, and a dummy bcrypt compare keeps timings similar.

## Project structure

```
backend/   prisma/ (schema, migrations)  src/ (modules: auth, events, bookings; middleware; seed)  tests/ (integration, helpers)
frontend/  src/ (api, auth, components, pages)
docs/      test-report.txt, screenshots/
prompts/   unedited AI chat history
```

## Not included

Frontend tests, a Postman collection, pagination and a live deployment. The JWT is kept in localStorage for simplicity (an httpOnly cookie would be safer against XSS).

## My AI Usage

**Tools:** Claude (Anthropic), via the claude.ai chat. No other AI tool was used.

**How I used it:**
- **Planning:** I used Claude to turn the brief into requirements, business rules, a database schema, an API contract, a folder structure and a test strategy. I reviewed and confirmed each batch before any code was written.
- **Tests first:** Claude drafted the failing tests for every backend feature. I ran them, committed the red state only when they failed on assertions rather than on setup errors, and pasted the real output back.
- **Implementation:** Claude drafted the services, controllers and middleware that made the tests pass. I ran the full suite after each step and committed only the green state.
- **Frontend:** Claude generated the React and Tailwind components. I checked that the production build passes and smoke-tested every flow by hand (register, login, create event, add seats, search, book, cancel).
- **Understanding checks:** for the schema, auth and roles, transactions (overbooking) and cancellation, I explained the design back in my own words and had Claude challenge my answers.
- Every AI-assisted commit carries a `Co-authored-by: Claude <noreply@anthropic.com>` trailer. The full chat history is in `prompts/`.

 **Reflection:** **Reflection:** Using AI helped me save time while planning and developing the project. It also helped me think about some edge cases that I might have missed initially. But I didn't want to just copy the code and move forward. I tried to understand how each part works and why we were using a particular approach.

One thing I learned was that writing tests first and running them against a real PostgreSQL database helped me find issues that I wouldn't have noticed just by looking at the code. For example, I faced issues with Prisma error handling when deleting restricted records and duplicate data during database seeding.

I also spent time understanding how database transactions work during ticket booking, especially how we prevent two users from booking the same available seats. Explaining these concepts in my own words helped me understand the implementation better.

Overall, AI made the development process easier, but testing, debugging and understanding the code myself were the most important parts of my learning.