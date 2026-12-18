# JobTrack Implementation Guide

This guide explains every part of the project, so you can walk an interviewer through it and answer "why?" for each decision.
Read it with the code open beside it. Every section names the file it describes.

---

## 1. The big picture

**MERN** is four pieces:

| Piece | Role in JobTrack | Where |
|---|---|---|
| **M**ongoDB | Stores users and applications as documents (JSON-like) | `users` and `applications` collections |
| **E**xpress | Web framework: receives HTTP requests, runs middleware, sends JSON | `server/src` |
| **R**eact | Builds the UI in the browser from components and state | `client/src` |
| **N**ode.js | The JavaScript runtime that runs Express (and the Vite dev tools) | — |

**How they talk:** React never touches the database. It sends HTTP requests (`GET /api/applications`) to Express. Express checks the token and validates the input, then asks MongoDB through Mongoose and returns JSON. React renders that JSON.

**Two servers in development:**
- Vite (port 5173) serves the React app.
- Express (port 5000) serves the API.
- `client/vite.config.js` has a **proxy**: any request the browser makes to `localhost:5173/api/...` is forwarded to `localhost:5000/api/...`. For the browser, everything is one origin, so there are no CORS problems while developing.
- `npm run dev` in the root starts both with `concurrently`.

---

## 2. One request, end to end

**Example:** the user changes an application's status to "Interview" in the list.

1. **React:** `ApplicationsPage.jsx` → `handleStatusChange()` calls `applicationsApi.update(id, { status: 'interview' })`.
2. **Axios:** `api/http.js` has a request interceptor that adds `Authorization: Bearer <token>` from localStorage. It sends `PATCH /api/applications/<id>`.
3. **Vite proxy** forwards the request to Express on port 5000.
4. **Express global middleware** (`app.js`), in order:
   - `helmet()` sets security headers.
   - `cors()` allows only our front-end origin.
   - `express.json()` parses the body into `req.body`.
   - `morgan` logs the request.
5. **Router** (`routes/applicationRoutes.js`):
   - `router.use(requireAuth)` checks the JWT and sets `req.user = { id }`.
   - `validate(idParamSchema, 'params')` checks that the id is a 24-character hex ObjectId.
   - `validate(updateApplicationSchema)` checks the body: `status` must be one of the five values, unknown keys are removed, and at least one field must be present.
6. **Controller** (`updateApplication`):
   - `findOwned()` runs `findOne({ _id, user: req.user.id })`. If the record isn't yours, the result is 404.
   - `application.set(body)` applies the changes, then the follow-up date rule is checked.
   - `save()` runs Mongoose's own validators and writes to MongoDB.
7. **Response:** `res.json({ data: application })`. The model's `toJSON` turns `_id` into `id` and removes `__v`.
8. **React** replaces that row in state and shows "Frigga Cloud moved to Interview."

**If anything fails:** any thrown error (from `requireAuth`, `validate`, the controller or Mongoose) goes to `errorHandler`, which always responds with `{ error: { message, details? } }`. In the browser, `getErrorMessage()` reads that message and an `<Alert>` shows it.

> **Express 5 detail worth mentioning:** in Express 4, an error thrown inside an `async` handler was lost, and you needed `try/catch` + `next(err)` or an `asyncHandler` wrapper. Express 5 catches rejected promises and forwards them to the error middleware itself. That is why the controllers have no try/catch.

---

## 3. Backend, file by file (`server/src`)

### `config/env.js`
- Loads `.env` with dotenv and exports one `env` object, the **only** place that reads `process.env`.
- Gives each setting a sensible development default.
- **Fails fast in production:** throws if `MONGO_URI` or `JWT_SECRET` is missing, so we never run with the public default secret.

### `config/db.js`
- `connectDB()`:
  - If `MONGO_URI` is set, it connects to that database.
  - If not, and we're in development, it starts **mongodb-memory-server**, a real `mongod` process with data in memory, and connects to it.
  - Returns `true` when the in-memory database is used, so `server.js` knows to seed demo data.
- It imports `mongodb-memory-server` with `await import(...)` (lazily) because it's a devDependency. Production installs never need it.

### `app.js` vs `server.js`: why two files?
- `app.js` **builds** the Express app (middleware, routes, error handler) but doesn't call `listen()`.
- `server.js` connects the database, seeds it if needed, calls `listen()`, and handles shutdown (SIGINT and SIGTERM close the server and the DB connection).
- **Reason:** tests import `createApp()` and give it to Supertest without opening a network port. This separation is a standard pattern.

### Middleware order in `app.js`
Order matters:
1. Security and parsing come first.
2. Then the routes.
3. Then `notFound`, which only runs if no route matched.
4. `errorHandler` comes **last**. Express recognises it as an error handler because it has **four parameters** `(err, req, res, next)`.

### `models/User.js`
- **Fields:** `name`, `email` (with `unique: true`, which creates a unique **index**, plus `lowercase` and `trim`), and `password` (with `select: false`, so queries never return the hash unless they ask with `.select('+password')`).
- **`pre('save')` hook:**
  - Hashes the password with bcrypt (10 salt rounds), but only `if (this.isModified('password'))`. Without that check, saving a user for any other reason would hash the hash.
  - It's an `async` function, so Mongoose waits for it. No `next()` is needed.
- **`comparePassword()`** runs `bcrypt.compare`. It hashes the candidate with the salt stored inside the hash and compares the results.
- **`toJSON` transform** shapes API output: `id` instead of `_id`, and no password or `__v`.

### `models/Application.js`
- **`user`:** an ObjectId reference to the owner, and the key to data isolation.
- **`status` and `workMode`:** `enum`. The constants `STATUSES` and `WORK_MODES` are exported, so the zod validators use the same lists (one source of truth).
- **Indexes:** `{ user: 1, createdAt: -1 }` and `{ user: 1, status: 1 }` match the two most common queries: "my applications, newest first" and "my applications with status X". Without them, MongoDB would scan the whole collection.
- **`timestamps: true`** adds `createdAt` and `updatedAt` automatically.

### `validators/*.js` (zod)
- **Auth:**
  - The email is trimmed and lowercased, then checked with `z.email()`.
  - The password needs 8 to 72 characters with a letter and a number. 72 is the limit because bcrypt ignores bytes after 72.
- **Applications:**
  - **`optionalDate`:** an HTML date input sends `""` when empty. `preprocess` turns `""` into `null`, then `z.coerce.date()` converts strings like `"2026-12-01"` into Date objects.
  - **`optionalUrl`:** only `http://` or `https://` is allowed. This blocks `javascript:` URLs, which would run code when the link is clicked.
  - **Unknown keys are stripped,** zod's default behaviour. A client that sends `{ user: "<someone else>" }` can't reassign ownership, and a test proves it.
  - **`createApplicationSchema`** has a `.refine()` rule: the follow-up date can't be before the applied date.
  - **`updateApplicationSchema`** is `.partial()`, so every field is optional, plus a refine that requires at least one field.
  - **No `.default()` in the zod schemas, on purpose.** With `partial()`, a default could silently reset `status` on every PATCH. Defaults live in the Mongoose schema and only apply when a document is created.
  - **`listQuerySchema`:** query strings are always strings, so `page` and `limit` are coerced to numbers. `limit` is capped at 50, so nobody can request a million rows. `sort` must be one of a whitelist.
  - **`idParamSchema`:** a 24-character hex ObjectId. A bad id returns 400 before we touch the database.

### `middleware/validate.js`
- A **factory**: `validate(schema, 'body' | 'query' | 'params')` returns middleware.
- It uses `safeParse`, which returns a result instead of throwing.
  - **Success:** stores the cleaned data in `req.valid[source]`.
  - **Failure:** calls `next(AppError.badRequest('Validation failed', details))`, where `details` is `[{ field, message }]`.
- Why `req.valid` instead of overwriting `req.query`? In Express 5, `req.query` is a read-only getter. One consistent place for validated data is also clearer: controllers **only** read `req.valid`.

### `middleware/auth.js`
- **`requireAuth`:**
  1. Reads `Authorization: Bearer <token>`.
  2. `jwt.verify()` checks the signature (made with `JWT_SECRET`) and the expiry. A tampered or expired token throws.
  3. Checks that the user still exists (a deleted account's token stops working).
  4. Sets `req.user = { id }`.
- **`signToken(userId)`** creates a JWT with `sub` (subject) = user id, which expires in 7 days.
- **What a JWT is:** three base64 parts, `header.payload.signature`. Anyone can **read** the payload, so we put no secrets in it, only the id. Nobody can **change** it without the secret, because the signature would no longer match. The server stores no session; that's what "stateless" means.

### `middleware/errorHandler.js`
`normalise(err)` maps every kind of error to a status code:

| Error | Status | Why it happens |
|---|---|---|
| `AppError` | its own code | thrown on purpose by our code |
| `entity.parse.failed` | 400 | the body isn't valid JSON |
| `mongoose.Error.ValidationError` | 400 | safety net behind zod |
| `mongoose.Error.CastError` | 400 | a bad ObjectId reached a query |
| `code 11000` | 409 | duplicate key, e.g. two registrations with one email at the same moment |
| `TokenExpiredError` / `JsonWebTokenError` | 401 | bad or old token |
| anything else | 500 | a bug. In production the real message is hidden (it could leak internals) and the error is logged to the console. |

### `utils/AppError.js`
- An `Error` subclass with `statusCode` and optional `details`.
- Static helpers (`notFound()`, `conflict()`, and so on) keep the controllers readable: `throw AppError.notFound('Application not found')`.

### `controllers/authController.js`
- **register:**
  - Checks whether the email exists, and returns 409 if so.
  - `User.create` runs the hashing hook.
  - Returns a token and the user, with status 201 Created.
- **login:**
  - `findOne(...).select('+password')`, then `comparePassword`.
  - Gives the **same message** for "no such email" and "wrong password". This prevents *user enumeration*: an attacker can't learn which emails are registered.
- **me:** returns the current user. The front end calls it on page load to turn a saved token back into a user.

### `controllers/applicationController.js`
- **`findOwned(req)`:**
  - Every single-record query includes `user: req.user.id`.
  - Another user's id gives **404, not 403**. A 403 would confirm that the record exists.
- **`listApplications`:**
  - Builds `filter` from the validated query.
  - **Search:** `escapeRegex()` turns user text into a literal pattern, so `C++` searches for "C++" and `.*` can't match everything or build an expensive regex (ReDoS).
  - Runs `find` (with sort, skip and limit) and `countDocuments` **in parallel** with `Promise.all`.
  - Returns `meta` (page, limit, total, pages) for the pagination controls.
- **`getStats`:**
  - **Aggregation pipeline:** `$match` (my documents) → `$group` by status → count. MongoDB counts, so we don't load every document into Node.
  - `aggregate()` does **not** cast types like `find()` does, so the user id must be converted with `new mongoose.Types.ObjectId(...)`.
  - Follow-ups: active statuses only (wishlist, applied, interview), with `followUpDate <= today + 7 days`. Overdue ones are included on purpose.
  - Response rate = (interview + offer + rejected) / (total − wishlist). Wishlist items were never sent, so they don't count.
  - The three queries run in parallel.
- **`updateApplication`:**
  - Loads the document, `set()`s the changes, re-checks the date rule against the **merged** document (the request may change only one of the two dates), then `save()`s.
  - Why not `findOneAndUpdate`? It skips document middleware, and the rule needs the stored `appliedDate`.
- **`deleteApplication`:** returns `204 No Content`, a success with no body.

### `routes/*.js`
- **Each route reads as a pipeline:** `router.patch('/:id', validate(params), validate(body), updateApplication)`.
- **`/stats` is declared before `/:id`.** Otherwise Express would treat "stats" as an id.
- **Auth routes have a rate limiter:** 20 attempts per 15 minutes per IP, which slows password guessing. It's skipped in tests.

### `scripts/seedData.js` and `seed.js`
- Create the demo user and six sample applications. Dates are relative to today, so the dashboard always has due follow-ups.
- Running it twice is safe: it replaces the demo user's applications.

---

## 4. Frontend, file by file (`client/src`)

### `main.jsx` and `App.jsx`
- **`main.jsx`** wraps the app in `<BrowserRouter>` (URL routing) and `<AuthProvider>` (login state). `<StrictMode>` runs effects twice in development to expose bugs, which is why effects clean up after themselves.
- **`App.jsx`** declares the routes, with **layout routes** as guards:
  - `PublicOnlyRoute` wraps login and register.
  - `ProtectedRoute` wraps the app pages, which sit inside `Layout` (the navbar). `<Outlet />` is where the child page renders.

### `api/http.js`: the single HTTP layer
- **One axios instance** with `baseURL: '/api'`. Point `VITE_API_URL` elsewhere for a separate deployment.
- **Request interceptor:** adds the Bearer token to every request, so no component has to remember it.
- **Response interceptor:** on a **401** for a request that carried a token, it clears the token and dispatches the browser event `jobtrack:session-expired`. `AuthContext` listens and logs out, so `ProtectedRoute` redirects to `/login`.
  - Why an event and not a direct call? `http.js` isn't a React component, so it can't use context. The event decouples them.
- **`getErrorMessage(err)`** turns any failure into readable text. It handles the API error message, a timeout, and "cannot reach server" (no response at all).
- **`getFieldErrors(err)`** turns the server's `details` array into `{ field: message }` for forms.

### `api/authApi.js` and `api/applicationsApi.js`
One small function per endpoint, unwrapping `response.data.data`. Components never write URLs.

### `context/AuthContext.jsx`
- **State:** `user`, plus `status`: `'loading' | 'authenticated' | 'anonymous'`.
- **On first load:** if a token is saved, it calls `/auth/me`. On success the user is set; on failure the token is removed. The `'loading'` state stops the app from flashing the login page during that check.
- **`login` and `register`** call the API, then `startSession` saves the token and sets the user.
- **`useMemo` and `useCallback`** keep the context value stable, so consumers don't re-render for nothing.
- **`useAuth()`** throws if it's used outside the provider. A clear error beats a confusing `undefined`.

### `components/RouteGuards.jsx`
- **`ProtectedRoute`:** shows a spinner while loading. Anonymous users are sent to `/login` with `state.from`, so `LoginPage` can send them back to where they were going.
- **`PublicOnlyRoute`:** logged-in users who open `/login` go to the dashboard.

### `components/ApplicationForm.jsx`
- Shared by **Add** and **Edit**. The page passes `initialValues` and `onSubmit`.
- **Controlled inputs:** one `values` object, and a single `handleChange` that uses the input's `name`.
- **Submit flow:**
  1. Client validation (`utils/validation.js`). If there are errors, show them and stop.
  2. `await onSubmit(values)`.
  3. If that throws, show the server's field errors next to the inputs and a general alert.
- Editing a field clears its error. The submit button is disabled while saving, to prevent double submits.
- **`emptyApplication()` is a function, not a constant,** so "today" is computed when the form opens, not when the file first loaded.

### `components/FormField.jsx`
- One component for label + control + hint/error.
- It connects `<label htmlFor>` to the input `id` and sets `aria-invalid` and `aria-describedby`, so screen readers announce the error. The tests find inputs by their label text for the same reason.

### `pages/DashboardPage.jsx`
- Loads `/applications/stats` once.
- Handles three states: loading (spinner), error (alert with Retry), and empty (a welcome card with a call to action).
- Pipeline bar widths are `count / total * 100%`. Each row links to the list filtered by that status.

### `pages/ApplicationsPage.jsx`
- **Filters live in the URL** (`useSearchParams`). A refresh keeps them, the back button works, and the dashboard can link to `?status=interview`.
- **Search is debounced** (`useDebouncedValue`, 300 ms), so the app makes one API call after the user stops typing instead of one per keystroke.
- **Inline status change** sends a PATCH and replaces that row in state, without reloading the list.
- **Delete** asks for `window.confirm`, then reloads. If the page becomes empty (you deleted the last item on page 3), it steps back a page.
- While a filter change is loading, the table dims (`is-loading`) instead of disappearing.

### `pages/ApplicationFormPage.jsx`
- **One page for `/applications/new` and `/applications/:id/edit`.** `useParams()` tells it which one.
- In edit mode it loads the record, then converts it with `toFormValues` (dates become `YYYY-MM-DD` and `null` becomes `''`, because inputs can't hold `null`).
- The `cancelled` flag in the effect prevents setting state after the component has unmounted.

### `utils/validation.js` and `utils/dates.js`
- **Validation:** mirrors the server rules for instant feedback. **The server stays the authority**, because anyone can bypass the browser with curl.
- **Dates:** formatting, conversion for `<input type="date">`, and `daysUntil` for "2 days overdue". Everything is computed in UTC to match how the dates are stored.

---

## 5. Data model

```js
User        { _id, name, email (unique, lowercase), password (bcrypt hash, hidden), createdAt, updatedAt }
Application { _id, user → User._id, company, position,
              status: wishlist|applied|interview|offer|rejected,
              workMode: onsite|remote|hybrid, location, jobUrl,
              appliedDate, followUpDate|null, notes, createdAt, updatedAt }
indexes:    users.email (unique) · applications {user, createdAt} · applications {user, status}
```

**Why a reference (`user` id) instead of embedding applications inside the user?** Applications are queried, filtered, sorted and paginated on their own, and their number grows without limit. MongoDB documents have a 16 MB maximum. A separate collection with an indexed `user` field is the standard choice for one-to-many relationships that grow.

---

## 6. Security checklist (and where each item lives)

| Risk | Protection | File |
|---|---|---|
| Stolen database leaks passwords | bcrypt hashing with salt | `models/User.js` |
| Password hash leaks through the API | `select: false` + `toJSON` removes it | `models/User.js` |
| Reading or editing other users' data | every query is filtered by `user`; 404 for others | `applicationController.js` |
| Mass assignment (`{ user: otherId }`) | zod strips unknown keys | `validators/` |
| Discovering registered emails | identical login error | `authController.js` |
| Brute-force login | rate limit, 20 attempts per 15 minutes | `routes/authRoutes.js` |
| Forged tokens | JWT signature verification; deleted users rejected | `middleware/auth.js` |
| Regex injection / ReDoS | `escapeRegex` on search | `applicationController.js` |
| `javascript:` links | URL must be http(s) | validators (client + server) |
| Huge payloads | `express.json({ limit: '100kb' })`, `limit` ≤ 50 | `app.js`, validators |
| Header-based attacks | `helmet()` | `app.js` |
| Other websites calling the API from a browser | `cors({ origin: CLIENT_ORIGIN })` | `app.js` |
| Leaking internals in errors | the 500 message is hidden in production | `errorHandler.js` |
| Weak production configuration | throws if the secret or DB is missing | `config/env.js` |

---

## 7. Testing strategy

- **Why in-memory MongoDB and not mocks?** Mocking Mongoose would test our mocks, not our queries. mongodb-memory-server runs a real `mongod`, so unique indexes, aggregation and casting behave exactly as in production. Each test file gets a fresh database (`tests/setup.js`), and collections are emptied after every test, so tests don't depend on each other.
- **Supertest** calls `createApp()` directly, without opening a network port.
- **The tests check the database, not only responses.** Examples: the stored password is a bcrypt hash, a rejected update leaves the record unchanged, and a failed create inserts nothing.
- **React Testing Library** tests the form the way a user uses it: find by label, type, click, then read what's shown.
- **Proof that the tests have teeth:** removing `user: req.user.id` from `findOwned` makes the ownership test fail.

Run `npm test` from the root, or `npm run test:watch --prefix server` while you work.

---

## 8. Design decisions you may be asked about

| Decision | Alternative | Why this one |
|---|---|---|
| JWT in localStorage | httpOnly cookie | Simpler for a SPA served from another port, with no CSRF handling needed. The trade-off is listed under the README's known limitations. |
| zod for validation | express-validator, Joi | One schema validates **and** converts types, and the messages are easy to send to the UI |
| Validation on both sides | server only | The client gives instant feedback; the server keeps the guarantees |
| PATCH (partial) | PUT (full replace) | The inline status change sends one field |
| 404 for other users' records | 403 | Doesn't reveal that the id exists |
| Filters in the URL | component state | Refresh, back button and deep links all work |
| Context API | Redux | The only global state is "who is logged in". Redux would be over-engineering here. |
| Offset pagination (skip/limit) | cursor pagination | Simple, gives "page X of Y", and is fine for per-user data sizes |
| In-memory DB fallback | require MongoDB installed | Reviewers can run the project with zero setup |

---

## 9. Likely interview questions, with short answers

1. **What happens when I log in?**
   - Express validates the body, finds the user with the password hash, and runs bcrypt compare.
   - It signs a JWT with `sub = userId`, valid for 7 days.
   - React stores the token in localStorage, and axios attaches it to every request.
   - `requireAuth` verifies it on each protected call.
2. **How do you stop user A from reading user B's data?**
   Every query includes `user: req.user.id`, where the id comes from the verified token, never from the client. Another user's id returns 404. There's a test for it.
3. **Why hash passwords? Why bcrypt?**
   A leaked database must not reveal passwords. bcrypt is slow on purpose (it has a cost factor) and salted, so precomputed (rainbow) tables don't work.
4. **How are errors handled?**
   - Every error flows to one middleware that maps it to a status code and the format `{ error: { message, details } }`.
   - Express 5 forwards async errors on its own.
   - The front end has one `getErrorMessage()`, and forms show `details` per field.
5. **What is middleware?**
   A function `(req, res, next)` in a chain. It can change the request, end the response, or call `next()`/`next(err)`. Examples here: `requireAuth`, `validate`, `errorHandler`.
6. **What does the aggregation in `/stats` do?**
   `$match` filters to the user's documents, and `$group` by status with `$sum: 1` counts them. The database does the counting.
7. **Why indexes?**
   Without one, `find({ user })` scans every document in the collection. The compound index `{ user, createdAt }` serves the default list query directly, sort included.
8. **Why does the edit page convert dates?**
   `<input type="date">` needs `YYYY-MM-DD`, but the API returns ISO timestamps (or `null`, which a controlled input can't hold).
9. **What is debouncing?**
   Waiting until input stops changing (300 ms) before acting, so one request is sent instead of one per keystroke.
10. **How would you deploy this?**
    - MongoDB Atlas for the database.
    - API on Render or Railway, with `MONGO_URI`, `JWT_SECRET` and `CLIENT_ORIGIN` set.
    - Client built with `npm run build` and hosted on Vercel or Netlify, with `VITE_API_URL` pointing at the API.
11. **What would you improve next?**
    httpOnly-cookie auth with refresh tokens, password reset, a MongoDB text index for search, Playwright end-to-end tests in GitHub Actions CI, and reminders (email or notifications) for due follow-ups.

---

## 10. Exercises to make the code yours

Do these yourself, using Code0 as an assistant. They're also good candidates for your Code0 log (`docs/CODE0_LOG.md`).

1. Add a `salary` field (an optional string) end to end: model → zod schema → form → table. Then add a test.
2. Add a "Delete account" endpoint that also deletes the user's applications. Write the test first.
3. Show the overdue count as a fifth stat card on the dashboard.
4. Add CSV export of the current filtered list.
5. Break something on purpose (remove `escapeRegex`, or change the order of `/stats` and `/:id`). Run the tests, read the failure, then fix it.
