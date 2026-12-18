# JobTrack: MERN Job Application Tracker

JobTrack keeps every job application, its status and its follow-up dates in one place.
Job seekers often send 20 to 50 applications and track them in a spreadsheet, or don't track them at all. They forget which company replied and miss the right moment to follow up. JobTrack gives each user a private board with a status pipeline, a dashboard of where the search stands, and a list of follow-ups that are due.

Built with **MongoDB, Express.js, React and Node.js**.

---

## Features

| Area | What it does |
|---|---|
| **Accounts** | Register, log in and log out. Passwords are hashed with bcrypt and sessions use JWT. A refresh keeps you logged in, and an expired or tampered token logs you out. |
| **Applications (CRUD)** | Add, view, edit and delete applications: company, position, status, salary, work mode, location, job URL, applied date, follow-up date and notes. |
| **Status pipeline** | Wishlist → Applied → Interview → Offer / Rejected. You can change the status inline from the list. |
| **Search, filter, sort, paginate** | Search company or position (debounced). Filter by status and sort by newest, oldest, company or follow-up date. Filters are kept in the URL, so they survive a refresh. |
| **Dashboard** | Total applications, interviews, offers and response rate; a pipeline chart; follow-ups that are due or overdue; recently added applications. |
| **Validation** | Instant checks in the browser, plus authoritative checks on the server with zod. Field errors from the server appear next to the right input. |
| **Error handling** | One JSON error format, `{ error: { message, details? } }`, for every error. The UI shows loading, empty and error states, and offers a Retry button. |
| **Privacy** | Users only ever see their own data. Another user's record returns 404, so the API doesn't even reveal that it exists. |
| **Zero-setup demo** | If no `MONGO_URI` is set, the API starts an in-memory MongoDB and fills it with a demo account. |

## Technologies

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 19, React Router 7, Vite | Component UI, client-side routing, fast dev server with an API proxy |
| HTTP client | Axios | Interceptors attach the JWT and handle 401s in one place |
| Backend | Node.js 20+, Express 5 | REST API. Express 5 forwards errors from async handlers to the error middleware without extra code. |
| Database | MongoDB with Mongoose 9 | Schemas, validation, indexes and aggregation |
| Validation | zod | Declarative request schemas that also coerce types (dates, numbers) |
| Auth and security | jsonwebtoken, bcryptjs, helmet, cors, express-rate-limit | Stateless auth, password hashing, secure headers, origin restriction, brute-force protection |
| Testing | Vitest, Supertest, mongodb-memory-server, React Testing Library | API tests against a real (in-memory) MongoDB, and UI component tests |

## Architecture

```
┌──────────────── Browser ────────────────┐        ┌──────────────── Node.js ────────────────┐       ┌─────────┐
│ React app (Vite, :5173)                 │  /api  │ Express API (:5000)                     │       │ MongoDB │
│  pages ─► components                    │ ─────► │  helmet ► cors ► json ► routes          │ ────► │  users  │
│  AuthContext (who is logged in)         │  JWT   │  route ► requireAuth ► validate(zod)    │       │  appli- │
│  api/http.js (axios + interceptors)     │ ◄───── │        ► controller ► Mongoose model    │ ◄──── │ cations │
│                                         │  JSON  │  notFound ► errorHandler (one format)   │       │         │
└─────────────────────────────────────────┘        └─────────────────────────────────────────┘       └─────────┘
```

In development, Vite proxies `/api` to Express, so the browser treats both as the same origin.

### Project structure

```
jobtrack-mern/
├── package.json             # root scripts: dev (runs both), test, build
├── server/
│   ├── src/
│   │   ├── app.js           # builds the Express app (middleware + routes); no listen() so tests can use it
│   │   ├── server.js        # connects the DB, seeds the demo data if in-memory, starts listening
│   │   ├── config/          # env.js (all settings in one place), db.js (Mongo connection)
│   │   ├── models/          # User, Application (Mongoose schemas + indexes)
│   │   ├── validators/      # zod schemas for bodies, query strings and ids
│   │   ├── middleware/      # requireAuth, validate, notFound + errorHandler
│   │   ├── controllers/     # request handlers, the business logic
│   │   ├── routes/          # URL → middleware → controller
│   │   ├── utils/AppError.js
│   │   └── scripts/         # seed data
│   └── tests/               # API tests (Vitest + Supertest + in-memory MongoDB)
└── client/
    └── src/
        ├── api/             # axios instance + one function per endpoint
        ├── context/         # AuthContext (login state for the whole app)
        ├── components/      # Layout, RouteGuards, ApplicationForm, FormField, StatusBadge...
        ├── pages/           # Login, Register, Dashboard, Applications, ApplicationForm, NotFound
        ├── hooks/ utils/    # debounce hook, date helpers, client-side validation
        └── test/            # component and validation tests
```

### REST API

All responses are JSON. A success returns `{ data, meta? }` and an error returns `{ error: { message, details? } }`.
Application routes need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Description | Success |
|---|---|---|---|
| GET | `/api/health` | Health check | 200 |
| POST | `/api/auth/register` | `{ name, email, password }` → `{ token, user }` | 201 |
| POST | `/api/auth/login` | `{ email, password }` → `{ token, user }` | 200 |
| GET | `/api/auth/me` | Current user | 200 |
| GET | `/api/applications` | List. Query: `status`, `search`, `sort` (`newest`, `oldest`, `company`, `followUp`), `page`, `limit` (max 50) | 200 + `meta` |
| POST | `/api/applications` | Create | 201 |
| GET | `/api/applications/stats` | Counts by status, response rate, due follow-ups, recent | 200 |
| GET | `/api/applications/:id` | One application | 200 |
| PATCH | `/api/applications/:id` | Partial update | 200 |
| DELETE | `/api/applications/:id` | Delete | 204 |

Error codes: `400` validation failed or malformed id/JSON · `401` missing, invalid or expired token · `404` not found or not yours · `409` email already registered · `429` too many login attempts · `500` unexpected.

## Setup and installation

**Prerequisites:** Node.js 20 or later and npm. MongoDB is optional; see the options below.

```bash
git clone https://github.com/Bindumadhuri08npm test/jobtrack-mern.git
cd jobtrack-mern
npm run install:all          # installs root, server and client dependencies
```

### Choose a database

- **Option A: no setup (demo).** Skip the `.env` step. The API starts an in-memory MongoDB and seeds a demo account. Data resets when the server stops. The first start downloads a MongoDB binary of several hundred MB, once.
- **Option B: your own MongoDB (local or Atlas free tier).**
  ```bash
  cp server/.env.example server/.env      # Windows: copy server\.env.example server\.env
  ```
  Set `MONGO_URI` (for example `mongodb://127.0.0.1:27017/jobtrack` or your Atlas connection string) and a long random `JWT_SECRET`. To load the demo data, run `npm run seed --prefix server`.

## Running the application

```bash
npm run dev        # starts the API on http://localhost:5000 and the React app on http://localhost:5173
```

Open **http://localhost:5173** and log in with the demo account **demo@jobtrack.dev / Demo@1234**, or register a new one.

Other commands:

```bash
npm test                         # all tests (server + client)
npm run build                    # production build of the React app (client/dist)
npm start --prefix server        # API without auto-reload
```

## Testing

**37 automated tests: 31 for the API and 6 for the UI.** All pass.

- **API (`server/tests`)**: Supertest sends real HTTP requests to the Express app, which talks to a real in-memory MongoDB. Each test file starts with an empty database. The tests cover:
  - register, login and `/me`, including password hashing in the database, duplicate emails, malformed JSON, and missing, invalid, expired or orphaned tokens
  - create, list, read, update and delete, with validation of every field and the date rule
  - search (including the regex characters `C++` and `.*`), filtering, sorting and pagination
  - ownership: another user gets a 404 and the database record stays unchanged
  - stats aggregation and response rate
- **UI (`client/src/test`)**: the application form blocks invalid input, submits the right values and shows server field errors next to the inputs. The validation rules have their own tests.
- **Manual end-to-end checklist in the browser:** login, dashboard numbers, search, inline status change, add with invalid then valid data, edit, delete, tampered-token logout, duplicate-email registration and the new-user empty state.
- **Checking that the tests catch bugs:** removing the `user` filter from the ownership lookup on purpose makes the ownership test fail. Restoring it makes the test pass again.

## Screenshots

> Add your screenshots to `docs/screenshots/` with these names. Run `npm run dev` and log in as the demo user to take them.

| Dashboard | Applications |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Applications list](docs/screenshots/applications.png) |
| **Add / edit form with validation** | **Login** |
| ![Form](docs/screenshots/form-validation.png) | ![Login](docs/screenshots/login.png) |

Demo video: _add a link here (for example a 2-minute Loom or YouTube unlisted video)._

## Known limitations

- **The token is stored in `localStorage`.** This is simple and works across refreshes, but an XSS bug could read it. React escapes output, which reduces that risk. A production app would use an httpOnly cookie plus CSRF protection.
- **No refresh tokens.** The JWT lasts 7 days, and logging out only deletes it in the browser. A stolen token stays valid until it expires.
- **No password reset or email verification.** These need an email service.
- **Search uses a case-insensitive regex.** That is fine for one user's data, but it can't use an index. At scale, a MongoDB text index or Atlas Search would be better.
- **Dates are stored as calendar days in UTC.** "Overdue" is calculated by day, not by the user's time zone.
- **The in-memory database is only for demos.** Data is lost on restart. Set `MONGO_URI` for anything real.
- **The rate limiter keeps its counts in memory.** That works for one server process. Several instances would need a shared store such as Redis.
- **No end-to-end browser tests run in CI.** The browser checks were done by hand, as listed above.

## AI development experience: Code0

> **Write this section yourself, from your own Code0 sessions.** The template is in [docs/CODE0_LOG.md](docs/CODE0_LOG.md).

_Fill in 3 to 5 activities here. For each one: what you asked Code0, how it helped, what you checked yourself, and the outcome._

## Further documentation

- [docs/IMPLEMENTATION_GUIDE.md](docs/IMPLEMENTATION_GUIDE.md): a walkthrough of every file, the request lifecycle, design decisions and likely interview questions.
