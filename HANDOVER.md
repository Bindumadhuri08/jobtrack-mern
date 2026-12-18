# Handover: JobTrack (Frigga Cloud MERN assessment)

This document is for the person taking over this project and submitting it for the **Frigga Cloud Software Developer Intern** assessment.
It says what's already done, what's still missing, and exactly what you need to do to finish.

---

## 1. What you are receiving

A working MERN application called **JobTrack**, a job application tracker. Users register, log in and track each job application through Wishlist → Applied → Interview → Offer / Rejected. A dashboard shows statistics and follow-ups that are due.

| Item | Status |
|---|---|
| Backend: Express 5 + MongoDB (Mongoose) REST API, JWT auth, validation, error handling | ✅ Done |
| Frontend: React 19 (Vite) with login, register, dashboard, list, add/edit | ✅ Done |
| 37 automated tests (31 API + 6 UI) | ✅ All passing at handover |
| Manual browser test of every workflow | ✅ Done once at handover. **Repeat it yourself** (section 5). |
| `README.md`: everything the email asks for | ✅ Done, except the parts marked below |
| `docs/IMPLEMENTATION_GUIDE.md`: explanation of every file and decision, plus interview Q&A | ✅ Done |
| **Code0 usage: 3 to 5 documented activities** | ❌ **You must do this** |
| **Screenshots / demo video** | ❌ **You must do this** |
| **Public GitHub repository + link sent to Frigga** | ❌ **You must do this** |

### Contents of the zip

```
jobtrack-mern/
├── HANDOVER.md                  ← this file
├── README.md                    ← the README Frigga will read (GitHub shows it on the repo page)
├── package.json                 ← root scripts: install:all, dev, test, build
├── .gitignore                   ← keeps node_modules and .env out of git
├── .vscode/extensions.json      ← recommends the Code0 extension
├── docs/
│   ├── IMPLEMENTATION_GUIDE.md  ← read this to understand everything
│   ├── CODE0_LOG.md             ← template for your Code0 activities
│   └── screenshots/             ← put your screenshots here
├── server/                      ← Express API (src/ and tests/)
└── client/                      ← React app (src/)
```

`node_modules` folders are **not** in the zip (they're huge, and `npm install` recreates them).

---

## 2. A note on honesty (please read)

The email says:

> "AI-generated code that you cannot validate or explain will not be considered a successful implementation."

The weights include **"Independent understanding of the implementation" (5%)** and **"AI tool usage" (15%)**. In practice, an interviewer will ask you to explain the code, change something live, or justify a decision.

- The initial code was written with an AI assistant (Claude). Using AI tools is allowed and expected in this assessment, but **don't claim you wrote every line by hand**. If asked, say that you used AI assistance and how you validated the result.
- **Never invent Code0 activities.** Do them for real (section 6). They will also teach you the codebase.
- **Budget at least 1 to 2 days** to study the code before submitting (section 4). If you can't explain a file, you're not ready.

---

## 3. Get it running (about 15 minutes)

### Prerequisites
- **Node.js 20 or newer** (https://nodejs.org, LTS). Check with `node -v`.
- **Git** (https://git-scm.com). Check with `git --version`.
- **VS Code** with the **Code0** extension (https://marketplace.visualstudio.com/items?itemName=frigga.code0).
- MongoDB is **optional** (see below).

### Steps
```bash
# 1. Unzip, then open a terminal in the jobtrack-mern folder
cd jobtrack-mern

# 2. Install all dependencies (root + server + client)
npm run install:all

# 3. Run the tests: you should see 31 passed and 6 passed
npm test

# 4. Start the app: API on :5000, React on :5173
npm run dev
```
Open **http://localhost:5173** and log in with **demo@jobtrack.dev / Demo@1234**.

**Database options:**
- **No configuration (the default).** The API starts an in-memory MongoDB with demo data. The **first** run of `npm test` or `npm run dev` downloads a MongoDB binary of several hundred MB. Wait for it; later runs are fast. Data resets whenever the server restarts.
- **Real MongoDB (recommended for your demo video).** Create a free MongoDB Atlas cluster (or install MongoDB locally). Then:
  1. Copy `server/.env.example` to `server/.env`.
  2. Set `MONGO_URI` and a long random `JWT_SECRET`.
  3. Run `npm run seed --prefix server` for demo data.

**Troubleshooting:**

| Problem | Fix |
|---|---|
| "Port 5173 is already in use" | Close the other app using it, or change `port` in `client/vite.config.js` |
| Port 5000 is in use | Set `PORT=5001` in `server/.env` and change the proxy target in `client/vite.config.js` to match |
| "Cannot reach the server" in the UI | The API isn't running, or it crashed. Check the `[api]` lines in the terminal. |
| The first test run looks stuck | It's downloading the MongoDB binary. Give it a few minutes. |
| `npm install` reports "2 moderate severity vulnerabilities" | They're in `minimatch`, pulled in by `nodemon`, the dev-only auto-restart tool. It isn't used at runtime or installed in production, so they don't affect the app. **Don't** run `npm audit fix --force`: it downgrades nodemon. If an interviewer asks, explain exactly that. |

---

## 4. Understand the code (1 to 2 days, don't skip)

Read **`docs/IMPLEMENTATION_GUIDE.md`** with the code open beside it, in this order:

1. **Section 1** (big picture) and **section 2** (one request, end to end). Follow the request through the actual files.
2. **Backend**, in this order: `models/` → `validators/` → `middleware/` → `controllers/` → `routes/` → `app.js` → `server.js`.
3. **Frontend**, in this order: `api/http.js` → `context/AuthContext.jsx` → `App.jsx` → `components/RouteGuards.jsx` → `pages/` → `components/ApplicationForm.jsx`.
4. **Tests:** `server/tests/*.test.js`. Each test name describes a behaviour, so they double as a specification.
5. **Section 9:** practise answering the 11 interview questions **out loud**, without looking.

**Self-check.** You're ready when you can answer these without notes:
- What happens, step by step, when a user logs in? Where is the token stored, and where is it checked?
- Why can't user A read user B's applications? Which line enforces it?
- Why are controllers in Express 5 written without try/catch?
- Why must the `/stats` route be declared before `/:id`?
- What does the aggregation pipeline in `getStats` do?
- Why is there validation on both the client and the server?

**Prove it to yourself.** Make one small change **without AI**. For example, add an "Overdue" stat card to the dashboard.

---

## 5. Manual test checklist (do it yourself, on your machine)

Run `npm run dev` and tick each item:

- [ ] Log in with an empty form → error messages appear
- [ ] Log in as the demo user → dashboard shows 6 total and a 60% response rate
- [ ] Applications page: search "react" → only Nimbus Labs is shown; the URL contains `?search=react`
- [ ] Change a status from the dropdown → a success message appears, and it stays changed after a refresh
- [ ] Add an application with `ftp://bad` as the URL and a follow-up date before the applied date → both errors appear
- [ ] Fix the errors and save → the new application appears in the list
- [ ] Edit an application → the change is saved
- [ ] Delete an application → after confirming, it's removed
- [ ] Register with `demo@jobtrack.dev` → "An account with this email already exists"
- [ ] Register a new user → empty-state welcome dashboard
- [ ] Log out → you're sent to the login page, and `/dashboard` redirects back to login

---

## 6. Next steps to complete the task (the checklist)

### Step 1: Code0 activities (required, 15% of the grade)
Install Code0 in VS Code and do **3 to 5 real activities**. `docs/CODE0_LOG.md` has five ready-made ideas, each mapped to an area the email names (understanding, component/API development, testing, debugging, refactoring). For each activity:
1. Ask Code0, and **take a screenshot** of the interaction. Save it as `docs/screenshots/code0-1.png`, and so on.
2. Check its answer yourself: run `npm test`, try it in the browser, read the code.
3. Fill in the template in `docs/CODE0_LOG.md`: goal, prompt, what it produced, what you verified, outcome.

**Recommended set** (it also improves the project):
- **Understanding:** ask Code0 to explain the PATCH request flow, and compare its answer with the guide.
- **Feature:** add a `salary` field end to end with Code0's help.
- **Testing:** ask Code0 to write a test for the salary field, or for the delete-ownership rule.
- **Debugging:** move the `/stats` route below `/:id` on purpose, and ask Code0 why `/api/applications/stats` now fails.

After any code change, run `npm test` and keep it green.

### Step 2: Fill in the README's Code0 section
In `README.md`, under **"AI development experience: Code0"**:
- Replace the placeholder with a short paragraph on how you used Code0.
- Add a list of your 3 to 5 tasks, each with one line on what you verified.
- Link to `docs/CODE0_LOG.md`.

### Step 3: Screenshots and a demo
- Save these four files in `docs/screenshots/` (the README already links them): `dashboard.png`, `applications.png`, `form-validation.png`, `login.png`.
- **Strongly recommended:** a 2 to 3 minute demo video (Loom, or YouTube unlisted) covering login → dashboard → add with validation errors → edit status → search → delete. Put the link in the README under "Demo video".

### Step 4: Personalise the README
- Replace `<your-username>` in the clone command with your GitHub username.
- If you add features (like salary), update the Features table and the test count.
- Re-read the "Known limitations" section and make sure you can explain each item.

### Step 5: Create the public GitHub repository
```bash
cd jobtrack-mern
git init
git add .
git commit -m "Initial commit: JobTrack MERN application"
```
1. On GitHub, create a **public** repository named `jobtrack-mern`. Don't add a README, `.gitignore` or license; the project has them already.
2. Then run:
```bash
git remote add origin https://github.com/<your-username>/jobtrack-mern.git
git branch -M main
git push -u origin main
```
- **Tip:** commit your Code0 work as **separate commits** with clear messages, for example `feat: add salary field (with Code0)` or `test: ownership test for delete`. A meaningful history looks more professional than one giant commit.
- **Check before pushing:** `git status` must **not** list `node_modules/` or `server/.env`. `.gitignore` handles this, but confirm it.

### Step 6 (optional but impressive): a live demo link
- **Database:** a MongoDB Atlas free cluster. Copy its connection string.
- **API:** deploy to Render (free web service). Root directory `server`, build command `npm install`, start command `npm start`. Set the env vars `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` and `CLIENT_ORIGIN=<your frontend URL>`.
- **Frontend:** deploy to Vercel or Netlify. Root directory `client`, build command `npm run build`, output folder `dist`. Set the env var `VITE_API_URL=https://<your-api>.onrender.com/api`. Add a rewrite so all paths serve `index.html` (React Router).
- Seed the live database with `npm run seed --prefix server`, using the Atlas `MONGO_URI` in your local `server/.env`.
- Put the live link in the README.

### Step 7: Submit
Reply to the Frigga Cloud email with:
- the GitHub repository link
- the demo video link and/or the live app link
- a two-line summary: what the app solves and the stack used

---

## 7. Final checklist before you hit send

- [ ] `npm test` passes on your machine
- [ ] You did the manual test checklist (section 5)
- [ ] 3 to 5 real Code0 activities are documented in `docs/CODE0_LOG.md` and summarised in the README
- [ ] The screenshots show up in the README on GitHub (open the repo page and check)
- [ ] `<your-username>` is replaced in the README
- [ ] The repo is **public**, and `.env` and `node_modules` are not in it
- [ ] You can answer the self-check questions in section 4 without notes
- [ ] The demo or live link works in a private (incognito) browser window

Good luck!
