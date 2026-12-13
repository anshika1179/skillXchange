# SkillXchange: implementation plan

**Peer-to-peer skill exchange platform for students. MERN stack, Razorpay in test mode.**

Some of this document repeats the spec and one part of it extends the spec. Where the README and `docs/project-documentation.md` already fix a value, that value is repeated here exactly: 10 percent commission, the 1 to 5 star to 2 to 5 percent discount mapping, 30 day discount validity, and the 20 percent new teacher boost used in the worked example. The extension is the admin panel with its audit trail and the platform fee split, which she asked for after the two documents were written. That is Task 12, and section 20 lists the exact lines the README and the project documentation need so all four documents agree again.

Read this alongside the two existing documents, not instead of them:

| Document | What it is for |
|---|---|
| `README.md` | The specification. Features, models, business rules, theme, roadmap. |
| `docs/project-documentation.md` | The expanded design: objectives, modules, database design, test approach. |
| `docs/implementation-plan.md` (this file) | The order of work: files, endpoints, acceptance checks per task. |
| `docs/business-rules.md` | Written in Task 10. The rules in plain language, for the viva. |

**How to use this plan.** Do the tasks in order. Each one ends with something that runs. Before starting task N+1, tick every acceptance check for task N, because the later tasks assume those numbers are right. Commit at the end of each task with a message that names the task, for example `feat: task 5 session booking`.

---

## 1. Overview

| # | Task | What it delivers | Depends on | Done when |
|---|---|---|---|---|
| 1 | Scaffold | Express server, Vite client, MongoDB connection, theme tokens, health route | nothing | `GET /api/health` returns 200 and the React app loads in charcoal and off white |
| 2 | Auth and session state | Register, login, logout, JWT middleware, protected routes | 1 | You can register, log out, log in, reload, and stay logged in |
| 3 | Skills profile | Teach list with price, learn tags, profile page | 2 | Two skills and three tags survive a refresh, and another user cannot edit them |
| 4 | Search and matching | Search by name and category, "matches you" list | 3 | Searching `python` returns Python skills only; a `figma` tag surfaces figma skills |
| 5 | Teacher profile and booking | Public teacher page, slot picker, session in `pending_payment` | 4 | A booked slot shows as `pending_payment` in both dashboards |
| 6 | Payments in test mode | Razorpay order, signature verification, session confirmed | 5 | A test card confirms the session; a tampered signature does not |
| 7 | Cancellation and refunds | 50 percent refund, recorded on the payment | 6 | Cancelling a confirmed session leaves `refundAmount` at exactly half |
| 8 | Ratings and discounts | Verified rating, teacher average, discount issued and spent once | 7 | Rating an unattended session returns 403; a rating produces a discount that the next booking uses up |
| 9 | Commission and boost | Commission split on payment, zero commission and lower price for unrated teachers | 8 | Two payments show the boost on, then off, with the right commission |
| 10 | Privacy hardening | One projection helper everywhere, error shape, rate limit, `docs/business-rules.md` | 9 | A network tab audit of every page shows no email, no hash, no contact detail |
| 11 | Polish and demo data | Seed script, empty states, README screenshots | 10 | One command seeds the demo, and the full flow runs from seed to second booking |
| 12 | Admin panel and audit trail | Editable settings, one audit row per change, platform fee and revenue totals | 11 and 9 | An admin changes the commission, the trail shows the old and new value, and the next payment uses the new rate |

**Why this order.** Tasks 1 to 6 are the backbone: without a paid, confirmed session there is nothing for the money rules to act on. Tasks 7 to 9 are the rules that make the project distinctive. Task 10 is a pass over everything already built, Task 11 is presentation, and Task 12 is the admin panel she asked for, which needs the commission split from Task 9 and the seeded data from Task 11 to show anything. If time runs short, cut polish, never the rules.

### 1.1 The nine features, and the task that delivers each

| # | Feature from the README | Built in | What proves it works |
|---|---|---|---|
| 1 | Skill exchange | Task 3 (teach list and learn tags), Task 4 (search and matches) | Two skills and three tags persist; a tag surfaces matching skills |
| 2 | Online session scheduling | Task 5 (slots, booking), Task 6 (payment confirms it) | A booked slot is `pending_payment`, then `confirmed` after payment |
| 3 | Cancellation policy | Task 7 | Cancelling a confirmed session leaves a 50 percent refund on the payment |
| 4 | Verified ratings | Task 8 | An unattended session returns 403; one rating per session holds at the index |
| 5 | Rating reward | Task 8 | A rating issues a 2 to 5 percent discount that the next booking uses once |
| 6 | New teacher boost | Task 4 (boosted price on cards), Task 9 (zero commission) | An unrated teacher's 20000 skill shows 16000 and pays zero commission |
| 7 | Privacy by design | Task 2 (the helper), Task 10 (the audit) | No response carries another student's email, hash or contact detail |
| 8 | Revenue model | Task 9 (the split), Task 12 (platform fee and the revenue view) | Every payment row carries a commission rate and amount, a platform fee and a teacher payout, and the admin page totals them |
| 9 | Dual benefit | Task 11 (home page copy), the README and the report | Stated in the interface and in the documentation, not in code |

Feature 9 is the only one with no code behind it. That is correct: it is the pitch, and it belongs in the copy and in the report, not in a controller.

### 1.2 The models, and where each one is created

| Model | Created in | Fields come from | First used by |
|---|---|---|---|
| `User` | Task 2 | Documentation 8.1 | Auth, then every response through `publicUser` |
| `Skill` | Task 3 | Documentation 8.2 | Profile, search, booking |
| `Session` | Task 5 | Documentation 8.3 | Booking, payment, attendance, rating, cancel |
| `Payment` | Task 6 | Documentation 8.4 | Payment verification, refund, commission |
| `Rating` | Task 8 | Documentation 8.5 | Teacher average, discount issue |
| `Discount` | Task 8 | Documentation 8.6 | Next booking price, dashboard |
| `Settings` | Task 12 | New, at her request | The five tunable numbers the admin edits |
| `AuditLog` | Task 12 | New, at her request | One append only row per admin settings change |

Eight collections: the six the README specifies, plus `Settings` and `AuditLog` for the admin panel. The README's "six collections" line has to change with it, and section 20.1 gives the exact edit. Commission is still a configuration value with its amounts stored on each `Payment` rather than a ledger of its own, and the new teacher boost is still derived from `ratingCount === 0`, so neither becomes a collection.

---

## 2. Folder structure

This is the structure the code should end up in. It matches the README tree, plus what the README does not list yet: `server/tests/` for the automated tests, `docs/business-rules.md` written in Task 10, `server/src/config/settings.js` for the default numbers, and the admin files from Task 12. Those are additions, they do not replace anything in the README.

```
skillxchange/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js              # base URL, JWT header, 401 handling
│   │   ├── components/
│   │   │   ├── common/               # Button, Input, Select, Card, Badge, Spinner, EmptyState
│   │   │   ├── layout/               # Navbar, Footer, PageShell
│   │   │   ├── skills/               # SkillCard, SkillForm, SkillTag, SkillPicker
│   │   │   ├── sessions/             # SessionCard, SlotPicker, BookingPanel
│   │   │   ├── payments/             # PriceBreakdown, PayButton
│   │   │   ├── ratings/              # RatingForm, RatingList, StarInput
│   │   │   └── admin/                # SettingsForm, AuditTable, RevenueSummary
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   └── useApi.js
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Search.jsx
│   │   │   ├── TeacherProfile.jsx
│   │   │   ├── BookSession.jsx
│   │   │   ├── Sessions.jsx
│   │   │   ├── SessionDetail.jsx
│   │   │   ├── Admin.jsx             # settings, audit trail, revenue tabs
│   │   │   └── NotFound.jsx
│   │   ├── routes/
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── AdminRoute.jsx
│   │   ├── styles/
│   │   │   ├── theme.css             # the palette tokens
│   │   │   └── globals.css
│   │   ├── utils/
│   │   │   ├── format.js             # dates, paise to rupees
│   │   │   └── money.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                 # mongoose connection
│   │   │   ├── env.js                # reads and validates env vars
│   │   │   └── settings.js           # default numbers, seeded into the Settings document
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Skill.js
│   │   │   ├── Session.js
│   │   │   ├── Payment.js
│   │   │   ├── Rating.js
│   │   │   ├── Discount.js
│   │   │   ├── Settings.js           # the five tunable numbers, one document
│   │   │   └── AuditLog.js           # append only trail of admin changes
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── userController.js
│   │   │   ├── skillController.js
│   │   │   ├── sessionController.js
│   │   │   ├── paymentController.js
│   │   │   ├── ratingController.js
│   │   │   ├── discountController.js
│   │   │   └── adminController.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── userRoutes.js
│   │   │   ├── skillRoutes.js
│   │   │   ├── sessionRoutes.js
│   │   │   ├── paymentRoutes.js
│   │   │   ├── ratingRoutes.js
│   │   │   ├── adminRoutes.js
│   │   │   └── index.js
│   │   ├── middleware/
│   │   │   ├── auth.js               # verify JWT, attach req.user
│   │   │   ├── validate.js           # request body checks
│   │   │   ├── notFound.js
│   │   │   └── error.js              # one JSON error shape
│   │   ├── services/
│   │   │   ├── matchingService.js    # skill overlap and search
│   │   │   ├── pricingService.js     # effective price, boost, discount
│   │   │   ├── commissionService.js  # commission or zero for new teachers
│   │   │   ├── refundService.js      # 50 percent cancellation refund
│   │   │   ├── auditService.js       # diff two settings objects, write one row
│   │   │   └── razorpayClient.js     # order create, signature verify
│   │   ├── utils/
│   │   │   ├── apiError.js
│   │   │   ├── asyncHandler.js
│   │   │   └── publicUser.js         # the only fields safe to send out
│   │   ├── app.js
│   │   ├── server.js
│   │   └── seed.js                   # written in Task 11
│   ├── tests/
│   │   ├── setup.js                  # in-memory MongoDB, test env
│   │   ├── pricing.test.js
│   │   ├── commission.test.js
│   │   ├── refund.test.js
│   │   ├── matching.test.js
│   │   ├── auth.test.js
│   │   ├── sessions.test.js
│   │   ├── payments.test.js
│   │   ├── ratings.test.js
│   │   ├── privacy.test.js
│   │   └── admin.test.js
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── business-rules.md             # written in Task 10
│   ├── project-documentation.md
│   └── implementation-plan.md        # this file
├── .env.example
├── .gitignore
└── README.md
```

**Rule about the tests folder.** Tests live in `server/tests/`, never next to the source. One file per concern, named after the service or the route group it covers. Tasks 8, 9, 10 and 12 are where most of them get written, because those are the tasks where a wrong number or a missing permission costs money.

---

## 3. Environment variables

Two `.env` files, one per app, plus a root `.env.example` that lists both sets so a reviewer sees the full surface in one place. No real key ever goes into the repository. `server/.env` and `client/.env` are git-ignored; the `.env.example` files hold placeholders only.

### server/.env.example

| Variable | Example value | What it is |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test` or `production`. Production hides stack traces. |
| `PORT` | `5000` | Express port. |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/skillxchange` | Database connection string. Tests use a separate database. |
| `JWT_SECRET` | `change-me-in-your-own-env` | Signing secret. Any long random string locally. |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime. |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The one origin allowed by CORS. |
| `RAZORPAY_KEY_ID` | `rzp_test_xxxxxxxxxxxx` | Test mode key id. |
| `RAZORPAY_KEY_SECRET` | `your-test-key-secret` | Test mode secret. Server side only, never sent to the browser. |
| `COMMISSION_RATE` | `10` | Placeholder commission percent. Read by `settings.js`. |
| `NEW_TEACHER_BOOST_PERCENT` | `20` | Placeholder boost percent. Read by `settings.js`. |
| `DISCOUNT_VALID_DAYS` | `30` | Placeholder discount validity. Read by `settings.js`. |
| `PLATFORM_FEE_PERCENT` | `100` | Share of the commission that counts as platform fee. 100 means the whole commission. Seeded into the settings document on first run, then edited in the admin panel. |
| `UNPAID_SESSION_TTL_MINUTES` | `30` | How long a `pending_payment` session holds its slot before it expires. |

### client/.env.example

| Variable | Example value | What it is |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:5000/api` | Base URL for the axios instance. |
| `VITE_RAZORPAY_KEY_ID` | `rzp_test_xxxxxxxxxxxx` | Public test key id, used only to open checkout. |

**What must never happen.** `RAZORPAY_KEY_SECRET` and `JWT_SECRET` never appear in any file under `client/`, in any response body, or in any commit. If one leaks into git history, rotate the key in the Razorpay dashboard and rewrite the commit before the submission.

---

## 4. Local run commands

Two terminals, no root package manager. The README tree has no root `package.json`, so there is nothing to run at the root.

**Terminal 1, the API**

```bash
cd server
npm install
cp .env.example .env        # then fill in your own values
npm run dev                 # nodemon, http://localhost:5000
```

**Terminal 2, the client**

```bash
cd client
npm install
cp .env.example .env
npm run dev                 # vite, http://localhost:5173
```

**Database.** Either a local MongoDB service, or a free MongoDB Atlas cluster. Atlas is easier if the machine has no MongoDB installed: create a cluster, a database user, allow your IP, copy the connection string into `MONGODB_URI`.

**Other commands, once they exist**

| Command | Where | When it exists | What it does |
|---|---|---|---|
| `npm run seed` | `server` | Task 11 | Wipes and reseeds the demo data set |
| `npm test` | `server` | Task 1 (empty), filled from Task 8 | Runs the test files |
| `npm run build` | `client` | Task 1 | Production build, run once before submission to catch import errors |

**First run checklist.** API starts with no unhandled rejection. `curl http://localhost:5000/api/health` returns JSON with status ok. The client loads at 5173 with the off white background. The browser console shows no CORS error.

---

## 5. Conventions that every task follows

Fix these once in Task 1 and do not renegotiate them later.

**Money.** Every amount is an integer in paise. Field names end in nothing special but are always paise: `basePrice`, `amountPaid`, `refundAmount`, `commissionAmount`, `teacherPayout`. Rupees exist only in the interface, converted by `client/src/utils/money.js`. No `parseFloat`, no `toFixed` on the server. Round once, with `Math.round`, at the moment an amount is computed.

**Percentages.** Stored as plain numbers (`10` means 10 percent). Applied as `Math.round(amount * percent / 100)` exactly once per step. Never chain a rounded value into a second rounding of the same percent.

**The money split, in four parts.** A session price splits in one fixed order. Commission is the platform's cut of the session price. The platform fee is the admin's share of that commission, 100 percent by default. The reserve is whatever commission is left after the fee. The teacher gets the rest.

| Step | How it is computed | Where it is stored |
|---|---|---|
| Session price | `amountPaid`, after boost and learner discount | `Session.amountPaid`, `Payment.amount` |
| Commission | `round(amountPaid * commissionRate / 100)` | `Payment.commissionAmount` |
| Platform fee | `round(commissionAmount * platformFeePercent / 100)` | `Payment.platformFeeAmount` |
| Reserve | `commissionAmount - platformFeeAmount`, exact by subtraction, never rounded | not stored, computed for the revenue page |
| Teacher payout | `amountPaid - commissionAmount` | `Payment.teacherPayout` |

At most two roundings, commission first and then the fee, and the reserve is the exact remainder. That is what keeps `platformFeeAmount + reserve + teacherPayout === amountPaid` true on every row. On a cancellation the refund is 50 percent of the session price, the commission, the platform fee and the teacher payout all go to zero, and the half that is not refunded stays with the platform as retained revenue, visible as `amount - refundAmount` on that payment.

**Response shape.** Success returns the resource or the list directly:

```json
{ "skill": { "...": "..." } }
```

Lists return an array plus a count:

```json
{ "items": [], "count": 0 }
```

Errors always come back as one shape, produced by `middleware/error.js`:

```json
{ "error": { "code": "NOT_FOUND", "message": "Skill not found", "fields": {} } }
```

`fields` is present only for validation errors, and maps a field name to a message. `stack` appears only when `NODE_ENV` is not `production`.

**Status codes.** `200` read or update, `201` create, `400` validation, `401` not logged in or bad token, `403` logged in but not allowed, `404` not found, `409` conflict (duplicate email, session already cancelled, session already rated), `422` business rule refused (for example paying for a session that is not `pending_payment`), `429` rate limited, `500` unexpected.

**Every controller** is wrapped in `asyncHandler` so a thrown error reaches `middleware/error.js`. Every handler that can fail throws `new ApiError(status, code, message)` from `utils/apiError.js`. No `res.status(500).send` inside a controller.

**Every user-shaped response** goes through `utils/publicUser.js`. This exists from Task 2, even though it is only audited in Task 10. Build the habit early: if a route returns a user, it returns `publicUser(user)` or `publicUser.self(user)`.

**Validation.** Every `POST` and `PATCH` body is checked by `middleware/validate.js` before the controller runs. Validation checks types, required fields, string lengths and number ranges. It does not check ownership or state; that is the controller's job.

**Theme.** Three tokens only: `--charcoal #1C1C1C`, `--offwhite #F5F3EE`, `--accent #2F6F62`. Borders and disabled states are the two base colours at reduced opacity, never a fourth colour. Destructive actions are charcoal with bold weight and an icon, not red. No gradients. Radii 8px on inputs and buttons, 12px on cards. Spacing on a 4px scale.

---

## 6. Task 1: Scaffold the project

**Goal.** Client and server run locally, the health route answers, environment files exist, and the theme is applied.

**Done when.** `GET /api/health` returns 200 JSON and the React app loads with the charcoal and off white palette.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/package.json` | new | `express`, `mongoose`, `dotenv`, `cors`, `jsonwebtoken`, `bcryptjs`, `razorpay`; dev: `nodemon`, `jest`, `supertest`, `mongodb-memory-server`. Scripts: `dev`, `start`, `test`. |
| `server/src/config/env.js` | new | Reads `.env`, validates that the required keys exist, throws a clear message naming the missing key. |
| `server/src/config/db.js` | new | One `connectDb()` that awaits the mongoose connection and logs the database name. |
| `server/src/config/settings.js` | new | The five tunable numbers: `commissionRate` (10), `newTeacherBoostPercent` (20), `discountValidDays` (30), `discountByScore` (`{5:5, 4:4, 3:3, 2:2, 1:2}`), `platformFeePercent` (100). Reads env overrides, falls back to those placeholders. From Task 12 these become the seed values for the `Settings` document, so treat this file as the defaults, not the final home. |
| `server/src/utils/apiError.js` | new | `class ApiError extends Error` with `status`, `code`, `fields`. |
| `server/src/utils/asyncHandler.js` | new | Wraps an async controller so a rejected promise calls `next(err)`. |
| `server/src/middleware/notFound.js` | new | Throws `ApiError(404, 'NOT_FOUND', ...)` for an unmatched route. |
| `server/src/middleware/error.js` | new | Single error responder. Reads `err.status`, `err.code`, `err.fields`. Hides the stack unless `NODE_ENV` is not `production`. |
| `server/src/routes/index.js` | new | Mounts `/health` now, the other route groups as they are built. |
| `server/src/app.js` | new | Express app: `cors` restricted to `CLIENT_ORIGIN`, `express.json()`, routes, `notFound`, `error`. Exported, not listening, so tests can import it. |
| `server/src/server.js` | new | Connects the database, then `app.listen(PORT)`. Handles `unhandledRejection` by logging and exiting. |
| `server/.env.example` | new | The server table from section 3, placeholders only. |
| `.env.example` | new | Root copy of both blocks, for the reviewer. |
| `.gitignore` | new | `node_modules`, `.env`, `.env.*` except `.env.example`, `dist`, `coverage`, `.DS_Store`, `*.log`. |
| `client/` | new | Created with `npm create vite@latest client -- --template react`, then `npm install`, then Tailwind per its Vite guide. |
| `client/tailwind.config.js` | new | Extends `colors` with `charcoal`, `offwhite`, `accent` pointing at the CSS variables. |
| `client/src/styles/theme.css` | new | `:root` with `--charcoal: #1C1C1C; --offwhite: #F5F3EE; --accent: #2F6F62;`, plus radius and spacing variables. |
| `client/src/styles/globals.css` | new | Imports `theme.css`, sets body background to `--offwhite` and text to `--charcoal`, one sans family, two weights. |
| `client/src/api/axios.js` | new | One axios instance, `baseURL` from `VITE_API_BASE_URL`, request interceptor that adds `Authorization: Bearer <token>`, response interceptor that on 401 clears the token and sends the user to `/login`. |
| `client/src/components/layout/PageShell.jsx` | new | Navbar, page container with a max width, Footer. Charcoal navbar, off white body. |
| `client/src/components/layout/Navbar.jsx` | new | Placeholder links; the real auth-aware version lands in Task 2. |
| `client/src/components/layout/Footer.jsx` | new | Charcoal band, off white small text. |
| `client/src/pages/Home.jsx` | new | Minimal hero band in charcoal with a one line pitch and one accent button. Expanded in Task 11. |
| `client/src/pages/NotFound.jsx` | new | Charcoal heading, a link home. |
| `client/src/App.jsx` | new | `BrowserRouter` with `/` and `*`. Routes grow with each task. |
| `client/.env.example` | new | The client table from section 3. |
| `server/tests/setup.js` | new | Test environment: `NODE_ENV=test`, in-memory MongoDB start and stop, a helper that returns a logged-in agent. Empty of real tests for now. |

**Endpoints added**

| Method | Path | Who can call it | Request | Response | Errors |
|---|---|---|---|---|---|
| GET | `/api/health` | anyone | none | `{ "status": "ok", "env": "development", "uptime": 12 }` | 500 only if the process is broken |

**Model or field changes.** None.

**UI touched.** `PageShell`, `Navbar`, `Footer`, `Home`, `NotFound`, plus the tokens in `theme.css` and the Tailwind colour map. This is where the palette gets proven, so get it right here rather than restyling eleven pages later.

**Business rule.** None implemented, but `settings.js` is created now so that every later task reads the five placeholder numbers from one file instead of hard-coding them in a controller. Task 12 moves them into a document an admin can edit, and this file becomes the seed.

**Acceptance checks**

1. `curl http://localhost:5000/api/health` returns 200 and `{"status":"ok"}`.
2. `curl http://localhost:5000/api/nope` returns 404 in the error shape, with no HTML.
3. The client loads at `http://localhost:5173`, page background is `#F5F3EE`, body text is `#1C1C1C`.
4. A primary button is `--accent` fill with `--offwhite` text. No accent coloured small text sits on a charcoal band.
5. Stop MongoDB and start the server: it logs one clear connection error and exits, instead of an unhandled promise warning.
6. `git status` after copying `.env` shows the file ignored, and `.env.example` is tracked.

**Tests worth writing.** One smoke test in `server/tests/health.test.js`: import `app`, request `/api/health`, expect 200 and `status: "ok"`. It proves the test harness works before there is anything real to test.

**Depends on.** Nothing.

---

## 7. Task 2: Auth and session state

**Goal.** Register, login and logout work, the JWT is stored and sent, and protected pages redirect.

**Done when.** You can register, log out, log in, reload the page and stay logged in, and a wrong password shows an inline error.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/models/User.js` | new | Fields exactly as in the documentation: `name`, `email` (unique, lowercase, trim), `passwordHash` (`select: false`), `bio` (max 300), `learnTags` (lowercase, default `[]`), `ratingAvg` (0), `ratingCount` (0), `sessionsTaught` (0), `role` (`student` or `admin`, default `student`), `createdAt`. Pre-save hook hashes the password with bcrypt, 10 rounds. Method `comparePassword`. |
| `server/src/utils/publicUser.js` | new | Two exports. `publicUser(user)` returns `id, name, bio, ratingAvg, ratingCount, sessionsTaught`. `publicUser.self(user)` returns the same plus `email, learnTags, role, createdAt`. Nothing else can pass through. |
| `server/src/controllers/authController.js` | new | `register`, `login`, `me`, `logout`. Each reads the request, calls nothing but the model, and responds. |
| `server/src/routes/authRoutes.js` | new | `/register`, `/login`, `/me`, `/logout`. `/me` and `/logout` behind `protect`. |
| `server/src/middleware/auth.js` | new | `protect`: reads the bearer token, verifies it, loads the user, attaches `req.user`, throws 401 on any failure. `restrictTo('admin')` for later use. |
| `server/src/middleware/validate.js` | new | `validate(schema)` where a schema is a small object of field rules (`required`, `type`, `min`, `max`, `email`). Returns 400 with a `fields` map. No external validation library is needed at this size. |
| `server/src/routes/index.js` | edit | Mount `/auth`. |
| `client/src/context/AuthContext.jsx` | new | `user`, `token`, `loading`, `login`, `logout`, `refresh`. Token in `localStorage` under `sx_token`. On mount, if a token exists, call `/auth/me` to rehydrate; on 401, clear it. |
| `client/src/hooks/useAuth.js` | new | Thin `useContext` wrapper that throws if used outside the provider. |
| `client/src/pages/Register.jsx` | new | Name, email, password, confirm password. Inline field errors. Charcoal card header, off white form surface. |
| `client/src/pages/Login.jsx` | new | Email, password, one generic error line. |
| `client/src/pages/Dashboard.jsx` | new | Minimal version: greeting, links to profile and search. Filled in later tasks. |
| `client/src/routes/ProtectedRoute.jsx` | new | If `loading`, show the spinner. If no user, `<Navigate to="/login" state={{ from }} />`. Otherwise render children. |
| `client/src/components/common/Input.jsx` | new | Label, input, error text. 8px radius, charcoal border at reduced opacity, accent focus ring. |
| `client/src/components/common/Button.jsx` | new | `variant` is `primary`, `outline` or `ghost`; `loading` state; disabled styling. |
| `client/src/App.jsx` | edit | Wrap in `AuthProvider`, add `/register`, `/login`, `/dashboard` behind `ProtectedRoute`. |
| `client/src/components/layout/Navbar.jsx` | edit | Show name and Logout when logged in, Login and Register when not. |
| `server/tests/auth.test.js` | new | The cases below. |

**Endpoints added**

| Method | Path | Who can call it | Request | Response | Errors |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | anyone | `{ name, email, password }` | 201 `{ token, user }` | 400 missing field, invalid email, password under 8 characters; 409 email already registered |
| POST | `/api/auth/login` | anyone | `{ email, password }` | 200 `{ token, user }` | 400 missing field; 401 `Invalid email or password` (the same message for an unknown email and a wrong password) |
| GET | `/api/auth/me` | logged in | none | 200 `{ user }` | 401 missing, invalid or expired token |
| POST | `/api/auth/logout` | logged in | none | 200 `{ ok: true }` | 401 |

**A note on logout.** The token is stateless, so the server cannot invalidate it. `POST /api/auth/logout` exists so the client has one call to make, and it returns ok without touching the database. The real logout is the client deleting the token and clearing `AuthContext`. Write that in `docs/business-rules.md` in Task 10 so nobody assumes a blocklist exists.

**Model or field changes.** `User` is created here with every field the later tasks need, including `role`, so no migration is needed in Task 9 or Task 10.

**UI touched.** `Register`, `Login`, `Dashboard` (minimal), `Navbar`, `ProtectedRoute`, `AuthContext`. Error text is charcoal with bold weight, not red.

**Business rule.** Privacy, first half. Email is returned only to the account that owns it, through `publicUser.self`. Every other user-shaped response from now on uses `publicUser` and therefore cannot include an email or a hash.

**Acceptance checks**

1. Register with a fresh email, you land on the dashboard with your name in the navbar.
2. Register the same email again: 409, and the form shows "Email already registered" on the email field.
3. Log in with a wrong password: 401, one generic line, no hint about which field was wrong.
4. Reload the page while logged in: still logged in, no flash of the login screen.
5. Log out, then open `/dashboard` directly: redirected to `/login`, and after logging in you land back on `/dashboard`.
6. In the network tab, the `register`, `login` and `me` responses contain no `passwordHash` and no `password` field.

**Tests worth writing.** `auth.test.js`: duplicate email returns 409; wrong password returns 401 with the generic message; `/api/auth/me` with no token returns 401; a valid registration response body has no `passwordHash`; the stored `passwordHash` is not equal to the plain password.

**Depends on.** Task 1.

---

## 8. Task 3: Skills profile

**Goal.** A student can add, edit and remove the skills they teach, and the tags they want to learn.

**Done when.** Two skills and three tags survive a refresh, and another user cannot edit them.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/models/Skill.js` | new | Fields as documented: `owner`, `name`, `slug`, `category`, `description`, `level` (enum), `basePrice` (integer paise), `durationMinutes` (default 60), `isActive` (default true), `createdAt`. Pre-validate hook builds `slug` from `name`. Compound unique index `{ owner: 1, slug: 1 }`. Index on `{ isActive: 1, slug: 1 }` for search. |
| `server/src/controllers/skillController.js` | new | `createSkill`, `updateSkill`, `deactivateSkill`, `listMine`. Every write loads the skill and compares `skill.owner` with `req.user._id` before changing anything. |
| `server/src/controllers/userController.js` | new | `getMe` (profile plus own skills), `updateMe` (name, bio, learnTags). |
| `server/src/routes/skillRoutes.js` | new | `/mine` before `/:id`, then `POST /`, `PATCH /:id`, `DELETE /:id`. All behind `protect`. |
| `server/src/routes/userRoutes.js` | new | `GET /me`, `PATCH /me`. |
| `server/src/routes/index.js` | edit | Mount `/users` and `/skills`. |
| `client/src/pages/Profile.jsx` | new | Two columns. Left: teach skills with an Add skill button and one `SkillCard` per skill. Right: learn tags with `SkillTag` chips and an input to add one. Charcoal page heading, off white cards. |
| `client/src/components/skills/SkillForm.jsx` | new | Create and edit in one component. Name, category, level select, description, price in rupees (converted to paise before sending), duration select (30, 60, 90, 120). Inline validation. |
| `client/src/components/skills/SkillCard.jsx` | new | Name, level badge, price, duration, an Active or Inactive badge, Edit and Deactivate. Used by search later, so keep it presentational: it takes a `skill` prop and optional actions. |
| `client/src/components/skills/SkillTag.jsx` | new | A chip with a remove cross. Used for learn tags. |
| `client/src/components/common/Select.jsx` | new | Labelled select, same styling as `Input`. |
| `client/src/components/common/Badge.jsx` | new | Small pill. Variants: `accent` (New teacher), `muted` (Inactive), `charcoal`. |
| `client/src/components/common/EmptyState.jsx` | new | Icon slot, one line of text, optional action button. |
| `client/src/utils/format.js` | new | `formatDate`, `formatDuration`. |
| `server/tests/skills.test.js` | new | Ownership, price validation, slug normalisation. |

**Endpoints added**

| Method | Path | Who can call it | Request | Response | Errors |
|---|---|---|---|---|---|
| GET | `/api/users/me` | logged in | none | 200 `{ user, skills, learnTags }` | 401 |
| PATCH | `/api/users/me` | logged in | `{ name?, bio?, learnTags? }` | 200 `{ user }` | 400 bio over 300 characters, empty tag, non-string tag; 401 |
| GET | `/api/skills/mine` | logged in | none | 200 `{ items, count }` (own skills, active and inactive) | 401 |
| POST | `/api/skills` | logged in | `{ name, category, description, level, basePrice, durationMinutes }` | 201 `{ skill }` | 400 missing field, bad enum, non-integer price; 401; 422 price below 1000 paise |
| PATCH | `/api/skills/:id` | owner only | any subset of the create body, plus `isActive` | 200 `{ skill }` | 400; 401; 403 not the owner; 404 unknown id |
| DELETE | `/api/skills/:id` | owner only | none | 200 `{ skill }` with `isActive: false` | 401; 403; 404 |

**Model or field changes.** `Skill` is created. `User` gains no new field; `learnTags` already exists from Task 2.

**UI touched.** `Profile` is the new page. `SkillForm`, `SkillCard`, `SkillTag`, `Select`, `Badge`, `EmptyState` are new components. The profile page is the first place with real data, so the empty state matters: a new user sees "No skills yet" with an Add skill button, not a blank panel.

**Business rule.** Two of them. **Ownership:** every write is checked against `req.user._id` on the server, not just hidden in the interface. **Deactivate, never delete:** `DELETE` sets `isActive: false`, so a skill disappears from search while past sessions keep their copied price. That is the price history rule from the README starting to hold.

**Acceptance checks**

1. Add two skills and three tags, refresh the page, all five are still there.
2. Log in as a second account and send `PATCH /api/skills/<first account's skill id>`: 403.
3. Submit `basePrice: 0`: 422 with a message about the minimum price. Submit `basePrice: 500.5`: 400.
4. A skill named "Python basics" is stored with slug `python-basics`. Two teachers can both have that slug; the same teacher cannot create it twice (409 from the compound index).
5. Deactivate a skill: it shows an Inactive badge and drops out of the active list, and it is not deleted from the database.
6. A tag typed as " Figma " is saved as `figma`.

**Tests worth writing.** `skills.test.js`: another user's `PATCH` returns 403; `basePrice: 0` returns 422; the slug is normalised from the name; a duplicate slug for the same owner returns 409.

**Depends on.** Task 2.

---

## 9. Task 4: Search and matching

**Goal.** Search skills by name or category, and show a "matches you" list built from the learner's learn tags.

**Done when.** Searching `python` returns Python skills only, and a learner whose tag is `figma` sees figma skills in the matches section.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/services/matchingService.js` | new | `searchSkills({ q, category, page, limit })` and `matchForUser(userId)`. Pure query building plus one `lean()` read that joins the teacher's `name`, `ratingAvg`, `ratingCount`. |
| `server/src/services/pricingService.js` | new | `priceForSkill(skill, teacher)` returns `{ basePrice, boostPercent, boostAmount, effectivePrice, isNewTeacher }`. Boost only for now: if `teacher.ratingCount === 0`, subtract `newTeacherBoostPercent` (20). Task 8 adds the learner discount, Task 9 adds commission. The README lists this file under Task 8 because that is where the discount lands; search needs the boosted price here, so it is created now and extended later. It is the same file, not a second one. |
| `server/src/controllers/skillController.js` | edit | `search` and `matches` handlers. Both map every result through `publicUser(teacher)` and `priceForSkill`. |
| `server/src/routes/skillRoutes.js` | edit | `GET /` and `GET /matches`, both above `/mine` and `/:id`. |
| `client/src/pages/Search.jsx` | new | Search input with a debounce, a category filter, a grid of `SkillCard`, and a separate "Matches you" band above the results when the learner has tags. |
| `client/src/components/skills/SkillCard.jsx` | edit | Accepts the computed price and the `isNewTeacher` flag, and shows the accent New teacher badge plus the struck-through base price when boosted. |
| `client/src/hooks/useApi.js` | new | `{ data, loading, error, run }`. One place for loading and error states so every page behaves the same. |
| `client/src/components/common/Spinner.jsx` | new | Accent ring spinner. |
| `server/tests/matching.test.js` | new | Case insensitivity, own-skill exclusion, inactive exclusion, boost math. |

**Endpoints added**

| Method | Path | Who can call it | Request | Response | Errors |
|---|---|---|---|---|---|
| GET | `/api/skills?q=&category=&page=1&limit=12` | logged in | query string | 200 `{ items, count, page, limit }`. Each item: `{ skill, teacher (public), price }` | 400 bad page or limit; 401 |
| GET | `/api/skills/matches` | logged in | none | 200 `{ items, count }`, same item shape, empty list when the user has no tags | 401 |

**Model or field changes.** No new field. `Skill` gets the search index from Task 3 used for the first time. Search matches on `name`, `slug` and `category` with a case-insensitive regex, escaping the user input so a stray bracket cannot break the query. A text index is not worth adding at this size, and the simple version is easier to explain in a viva.

**UI touched.** `Search` is the new page. `SkillCard` gains the price display and the New teacher badge. `Spinner` and `useApi` are new shared pieces.

**Business rule.** The **new teacher boost, display half**. An unrated teacher's skill shows `effectivePrice` rather than `basePrice`, with the base price struck through so the learner can see the discount is real. The boost is derived from `ratingCount === 0`, never stored as a flag. A learner's own skills are excluded from their matches.

**Acceptance checks**

1. Search `python` returns only skills whose name, slug or category contains it. Search `PYTHON` returns the same rows.
2. A search with no matches returns `{ items: [], count: 0 }` and the page shows an empty state, not an error.
3. A learner with `learnTags: ["figma"]` sees figma skills in Matches you, and never their own listings.
4. Deactivate a skill and it disappears from both search and matches.
5. A teacher with no ratings: a skill at 20000 paise shows 16000 (20 percent boost). After that teacher has one rating, the same skill shows 20000.
6. The search response contains no teacher email. Check the network tab.

**Tests worth writing.** `matching.test.js`: case-insensitive search; own skills excluded from matches; inactive skills excluded; `priceForSkill` returns 16000 for a 20000 skill with an unrated teacher and 20000 for a rated one.

**Depends on.** Task 3.

---

## 10. Task 5: Teacher profile and session booking

**Goal.** A teacher's public page shows skills, price and rating, and a learner can pick a slot to create a session in `pending_payment`.

**Done when.** A booked slot appears as `pending_payment` in both dashboards, and a user cannot book their own skill.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/models/Session.js` | new | Fields as documented: `teacher`, `learner`, `skill`, `scheduledAt`, `durationMinutes`, `status` (enum with `pending_payment`, `confirmed`, `completed`, `cancelled_by_learner`, `cancelled_by_teacher`, `expired`), `basePrice`, `boostApplied`, `discountApplied` (nullable), `amountPaid` (0 until paid), `teacherAttended`, `learnerAttended`, `cancelledAt`, `refundAmount` (0), `createdAt`. Indexes on `{ teacher: 1, scheduledAt: 1 }` and `{ learner: 1, scheduledAt: -1 }`. |
| `server/src/controllers/sessionController.js` | new | `createSession`, `listMine`, `getOne`, plus a local `buildSlots(teacherId, date)` helper and `expireStaleSessions()` called at the top of `listMine`. Slot rules live here rather than in a new service file, because the README service list has no slot service and the rule is three lines. |
| `server/src/routes/sessionRoutes.js` | new | `POST /`, `GET /`, `GET /:id`. All behind `protect`. |
| `server/src/controllers/userController.js` | edit | Add `getPublicTeacher`: one user through `publicUser`, their active skills with `priceForSkill`, rating summary. |
| `server/src/controllers/skillController.js` | edit | Add `getOne` (single active skill with price) and `getSlots`. |
| `server/src/routes/userRoutes.js` | edit | `GET /:id/public`. |
| `server/src/routes/skillRoutes.js` | edit | `GET /:id` and `GET /:id/slots`, below the named routes. |
| `server/src/routes/index.js` | edit | Mount `/sessions`. |
| `server/src/utils/publicUser.js` | edit | Confirm nothing new is needed. If a teacher page wants a join date, add `createdAt` to the public set and note it in `docs/business-rules.md` in Task 10. |
| `client/src/pages/TeacherProfile.jsx` | new | Charcoal hero with the teacher's name, rating average, rating count and a New teacher badge when unrated. Below: skills with price and duration, a ratings section that shows a placeholder until Task 8, and a Book a session button per skill. |
| `client/src/pages/BookSession.jsx` | new | Skill summary, a date picker, `SlotPicker`, and `BookingPanel` with the price breakdown. The confirm button creates the session and, until Task 6, explains that payment comes next. |
| `client/src/pages/Sessions.jsx` | new | Two tabs, As learner and As teacher, each a list of `SessionCard` with a status badge. |
| `client/src/components/sessions/SlotPicker.jsx` | new | Date strip for the next 14 days and a grid of times. A taken slot is disabled and shows as muted. |
| `client/src/components/sessions/BookingPanel.jsx` | new | Sticky panel: skill, teacher, date and time, duration, price line, Continue button. |
| `client/src/components/sessions/SessionCard.jsx` | new | One row: other student's name, skill, date, status badge, link to detail. Never an email. |
| `client/src/components/skills/SkillPicker.jsx` | new | Selects one of a teacher's skills when they list several. |
| `client/src/utils/format.js` | edit | `formatDateTime` in the user's local format. |
| `client/src/App.jsx` | edit | Routes `/teachers/:id`, `/book/:skillId`, `/sessions`. |
| `server/tests/sessions.test.js` | new | The cases below. |

**Endpoints added**

| Method | Path | Who can call it | Request | Response | Errors |
|---|---|---|---|---|---|
| GET | `/api/users/:id/public` | logged in | none | 200 `{ user, skills, priceSummary }` | 401; 404 unknown user |
| GET | `/api/skills/:id` | logged in | none | 200 `{ skill, teacher, price }` | 401; 404 unknown or inactive skill |
| GET | `/api/skills/:id/slots?date=YYYY-MM-DD` | logged in | query string | 200 `{ date, slots: [{ startAt, endAt, available }] }` | 400 bad or missing date, date more than 30 days ahead; 404 |
| POST | `/api/sessions` | logged in learner | `{ skillId, scheduledAt }` | 201 `{ session, price }` | 400 missing field or bad date; 401; 403 booking your own skill; 404 skill; 409 that slot is already held; 422 scheduled time in the past |
| GET | `/api/sessions?role=learner` | logged in | query string, `role` is `learner` or `teacher` | 200 `{ items, count }` | 400 bad role; 401 |
| GET | `/api/sessions/:id` | the two participants only | none | 200 `{ session, teacher, learner, skill, payment }` (payment is null until Task 6) | 401; 403 not a participant; 404 |

**Model or field changes.** `Session` is created in full. The `expired` status is added to the enum now, because the unpaid session sweep needs it from the first day.

**UI touched.** `TeacherProfile`, `BookSession`, `Sessions` are new pages. `SlotPicker`, `BookingPanel`, `SessionCard`, `SkillPicker` are new components. Status badges use charcoal and accent only: `pending_payment` is a muted outline, `confirmed` is accent, `completed` is charcoal, any `cancelled` or `expired` state is a muted outline with the reason as text.

**Business rule.** Three of them. **Price history:** `basePrice`, `durationMinutes` and `boostApplied` are copied onto the session at creation, so editing the skill later changes nothing about a past booking. **Own-skill block:** a learner cannot book their own skill, checked on the server. **Slot hold with expiry:** a `pending_payment` session holds its slot until `UNPAID_SESSION_TTL_MINUTES` (30 by default) passes, after which the next list call marks it `expired` and the slot frees. No cron job is needed for a project this size, and the lazy sweep is easy to explain.

**Acceptance checks**

1. Book a slot as a second account: the session shows as `pending_payment` in As learner for you and in As teacher for the teacher, after a refresh.
2. `POST /api/sessions` with your own skill id returns 403.
3. A `scheduledAt` one hour in the past returns 422.
4. Book, then edit the skill's price from 20000 to 30000: the existing session still shows 20000.
5. Book the same slot twice with two accounts: the second returns 409, and the slot is disabled in the picker for the second learner.
6. Set `UNPAID_SESSION_TTL_MINUTES=1`, create a session, wait, refresh the list: it is `expired` and the slot is bookable again.

**Tests worth writing.** `sessions.test.js`: booking your own skill returns 403; a past `scheduledAt` returns 422; `basePrice` and `boostApplied` are copied at creation and survive a later skill edit; a second booking of the same slot returns 409.

**Depends on.** Task 4.

---

## 11. Task 6: Payments in test mode

**Goal.** A pending session becomes confirmed only after a verified sandbox payment.

**Done when.** A Razorpay test card confirms the session, and a tampered signature leaves it in `pending_payment`.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/models/Payment.js` | new | Fields as documented: `session` (unique index, one payment per session), `payer`, `amount`, `currency` (`INR`), `gateway` (`razorpay`), `mode` (`test`), `orderId`, `paymentId`, `signatureVerified`, `status` (enum), `commissionRate`, `commissionAmount`, `teacherPayout`, `refundAmount`, `createdAt`. |
| `server/src/services/razorpayClient.js` | new | `createOrder({ amount, receipt, notes })` calling the SDK with the test key, and `verifySignature({ orderId, paymentId, signature })` doing the HMAC SHA256 check with `crypto` against `RAZORPAY_KEY_SECRET`. Returns a boolean, never throws for a bad signature. |
| `server/src/controllers/paymentController.js` | new | `createOrder`: loads the session, checks the caller is the learner and the session is `pending_payment`, computes the amount with `priceForSkill`, creates the gateway order, writes the `Payment` row, returns the order id. `verify`: recomputes the amount from the stored payment, verifies the signature, then in one place marks the payment `paid` and the session `confirmed`. |
| `server/src/routes/paymentRoutes.js` | new | `POST /order`, `POST /verify`, both behind `protect`. |
| `server/src/routes/index.js` | edit | Mount `/payments`. |
| `server/src/controllers/sessionController.js` | edit | `getOne` includes the payment once it exists. |
| `client/src/components/payments/PriceBreakdown.jsx` | new | Rows: base price, new teacher boost (negative, only when applied), learner discount (negative, only when applied, zero until Task 8), total. All in rupees, formatted from paise. |
| `client/src/components/payments/PayButton.jsx` | new | Loads Razorpay checkout, opens it with the order id and the public key, and posts the result to `/api/payments/verify`. Disabled while a request is in flight so a double click cannot create two orders. |
| `client/src/pages/BookSession.jsx` | edit | Wire the panel to the real flow: create the session, then open checkout, then go to the session detail page. |
| `client/src/utils/money.js` | new | `paiseToRupees(paise)` and `formatINR(paise)`. The only place paise becomes a string with a rupee sign. |
| `client/index.html` | edit | Add the Razorpay checkout script tag. |
| `server/tests/payments.test.js` | new | The cases below, with the gateway client stubbed. |

**Endpoints added**

| Method | Path | Who can call it | Request | Response | Errors |
|---|---|---|---|---|---|
| POST | `/api/payments/order` | the learner of that session | `{ sessionId }` | 201 `{ orderId, amount, currency, keyId, payment }` | 400 missing field; 401; 403 not the learner; 404 session; 409 a paid payment already exists for this session; 422 session is not `pending_payment` |
| POST | `/api/payments/verify` | the learner of that session | `{ orderId, paymentId, signature }` | 200 `{ session, payment }` | 400 missing field; 401; 404 unknown order; 409 already verified; 422 signature invalid |
| GET | `/api/sessions/:id/payment` | the two participants | none | 200 `{ payment }` | 401; 403; 404 no payment yet |

**Model or field changes.** `Payment` is created. `Session` gains no field; `amountPaid` is filled at verification. `commissionRate` and `commissionAmount` are written as `0` in this task and `teacherPayout` as the full amount, because commission is Task 9. Leave a one line comment at that spot saying so, otherwise it reads like a bug.

**UI touched.** `PriceBreakdown` and `PayButton` are new. `BookSession` becomes a three step panel: choose slot, review price, pay. Failure states are charcoal text with a bold weight, and the session stays visible as `pending_payment` with a Pay now button to retry.

**Business rule.** **Advance payment.** Nothing from the client is trusted. The amount is recomputed on the server from the session and the skill, not taken from the request. A session becomes `confirmed` only inside `verify`, only after the signature check passes, and only once. The payment row records `mode: "test"` so a sandbox payment can never be mistaken for real money.

**Acceptance checks**

1. Pay with a Razorpay test card in the sandbox: the session shows `confirmed`, the payment shows `paid` and `signatureVerified: true`.
2. Change one character of the signature before posting it: 422, the session is still `pending_payment`, and no amount is recorded.
3. Post the same successful verification twice: the second returns 409 and there is still exactly one `Payment` row for that session.
4. The payment row has `mode: "test"`, `currency: "INR"`, and `amount` equal to `session.amountPaid`.
5. `commissionAmount + teacherPayout === amount` on every payment. In this task commission is 0 and payout equals the amount.
6. Search the built client bundle for the Razorpay secret: it is absent. Only the public key id appears.

**Tests worth writing.** `payments.test.js` with `razorpayClient` stubbed: a valid signature confirms the session; an invalid signature returns 422 and leaves the session `pending_payment`; a second verification returns 409 and creates no second payment; the amount sent to the gateway equals the server computed price, not a client supplied one.

**Depends on.** Task 5.

---

## 12. Task 7: Cancellation and refunds

**Goal.** Cancelling a confirmed session refunds 50 percent and records it.

**Done when.** `amountPaid` of 1000 paise leaves `refundAmount` at 500, and the payment becomes `partially_refunded`.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/services/refundService.js` | new | `refundForCancellation({ session, payment, cancelledBy })` returns `{ refundAmount, paymentStatus, teacherPayout }`. One `Math.round` on `amountPaid * 50 / 100`. Learner cancellation gives 50 percent; teacher cancellation gives 100 percent, which is the documented gap decision. |
| `server/src/controllers/sessionController.js` | edit | `cancelSession`: caller must be the learner (teacher path is allowed only when the README decision is applied, and then it is a full refund), the session must be `confirmed` or `pending_payment`, the call must be idempotent-safe (a second cancel is 409). |
| `server/src/services/razorpayClient.js` | edit | `refundPayment({ paymentId, amount })` for test mode. Wrapped in a try and catch: the local record is written even when the gateway call fails, and the failure is logged. A college project should never lose the record because a sandbox call timed out. |
| `server/src/routes/sessionRoutes.js` | edit | `POST /:id/cancel`. |
| `client/src/pages/SessionDetail.jsx` | new | Session summary, the other student's name only, status, price paid, refund amount when cancelled, a Cancel session button with a confirm step that states the 50 percent rule before the request is sent. |
| `client/src/components/sessions/SessionCard.jsx` | edit | Show the refund line on a cancelled session and link to the detail page. |
| `client/src/App.jsx` | edit | Route `/sessions/:id`. |
| `server/tests/refund.test.js` | new | The refund maths as pure unit tests, no HTTP. |

**Endpoints added**

| Method | Path | Who can call it | Request | Response | Errors |
|---|---|---|---|---|---|
| POST | `/api/sessions/:id/cancel` | the learner of that session | none | 200 `{ session, refundAmount, payment }` | 401; 403 not the learner; 404; 409 already cancelled, already completed, or already expired |

**Model or field changes.** No new field. `Session.refundAmount`, `Session.cancelledAt`, `Session.status` and the `Payment` refund fields are written here for the first time.

**UI touched.** `SessionDetail` is new and is the page the viva will look at. `SessionCard` gains the refund line. The cancel confirmation states the rule in words before the button is enabled, so nobody is surprised by half a refund.

**Business rule.** **Cancellation refund.** Fifty percent of `amountPaid`, rounded once, written to `Payment.refundAmount` with status `partially_refunded` and copied to `Session.refundAmount`. The teacher's payout for that session becomes 0. A `pending_payment` session cancels with no refund because nothing was paid, and its status becomes `cancelled_by_learner` without touching a payment that does not exist. Teacher-initiated cancellation is the documented gap: it refunds in full, sets `cancelled_by_teacher`, and the decision is written into `docs/business-rules.md` in Task 10.

**Acceptance checks**

1. Pay for a session, cancel it: `refundAmount` is exactly 500 when `amountPaid` is 1000, the payment is `partially_refunded`, and `teacherPayout` is 0.
2. Cancel a `pending_payment` session: status `cancelled_by_learner`, no refund amount, no payment row created.
3. Cancel the same session twice: the second call returns 409.
4. Cancel a session belonging to another account: 403.
5. Cancel a `completed` session: 409.
6. The detail page shows "Refunded Rs 5.00" for the 1000 paise example, formatted by `formatINR`, not by string concatenation.

**Tests worth writing.** `refund.test.js`: 1000 gives 500; 15360 gives 7680, which is the worked example from the documentation; 1001 gives 501 (one rounding, not two); a teacher cancellation gives the full amount; a `pending_payment` cancellation gives 0.

**Depends on.** Task 6.

---

## 13. Task 8: Ratings and discounts

**Goal.** The learner can rate only a session they attended, the rating updates the teacher's average, and it issues a discount that works on the next booking.

**Done when.** Rating an unattended session returns 403, a rating updates the average, and the next booking shows the reduced price with the discount marked `used`.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/models/Rating.js` | new | `session` (ref Session, **unique index**, this is what enforces one rating per session), `teacher`, `learner`, `score` (1 to 5, integer), `comment` (max 500), `createdAt`. |
| `server/src/models/Discount.js` | new | `user`, `fromRating`, `percent` (2 to 5), `status` (`active`, `used`, `expired`), `usedOnSession` (nullable), `expiresAt`, `createdAt`. Compound index `{ user: 1, status: 1 }`. |
| `server/src/controllers/ratingController.js` | new | `createRating` (eligibility checks, then one write path), `listForTeacher`. |
| `server/src/controllers/discountController.js` | new | `listMine`: the learner's discounts, newest first, with a computed `isExpired` flag so the client does not need date maths. |
| `server/src/services/pricingService.js` | edit | Add the discount step to `priceForSkill`, and two new functions: `issueDiscountForRating({ userId, ratingId, score })` using `discountByScore` and `discountValidDays`, and `bestActiveDiscount(userId)` which returns the highest percent active discount or null. Issuing lives here because the README business rules table names `pricingService.js` as the home of the learner discount rule. |
| `server/src/controllers/sessionController.js` | edit | `markAttendance`: learner only, session must be `confirmed`, the scheduled time must have passed. Sets `learnerAttended: true`, status `completed`, and increments the teacher's `sessionsTaught`. |
| `server/src/controllers/paymentController.js` | edit | At `verify`, take `bestActiveDiscount`, apply it, and mark that discount `used` with the session id in the same operation. The amount stored on the payment must equal the amount the learner actually paid. |
| `server/src/routes/ratingRoutes.js` | new | `POST /sessions/:id/rating` is mounted on the session routes; this file holds the read route `GET /teachers/:id/ratings`. |
| `server/src/routes/sessionRoutes.js` | edit | `POST /:id/attendance`, `POST /:id/rating`. |
| `server/src/routes/userRoutes.js` | edit | `GET /:id/ratings` (public list) and `GET /me/discounts`. Both call the new controllers, so no new route file is invented. |
| `client/src/components/ratings/StarInput.jsx` | new | Five stars, accent fill for selected, keyboard accessible with arrow keys. |
| `client/src/components/ratings/RatingForm.jsx` | new | `StarInput` plus an optional comment box with a character count up to 500, and a submit that explains the rule: one rating per session. |
| `client/src/components/ratings/RatingList.jsx` | new | Average, count, then each rating with the learner's name, score, comment and date. Used on the teacher profile and on the session detail page. |
| `client/src/pages/SessionDetail.jsx` | edit | Mark attended button, then the rating form once attended, then the rating once submitted. Discount earned is shown as a small accent line. |
| `client/src/pages/TeacherProfile.jsx` | edit | Replace the ratings placeholder with `RatingList`. |
| `client/src/components/payments/PriceBreakdown.jsx` | edit | Show the learner discount row with its percent when one is active, and a line saying it will be used on this booking. |
| `client/src/pages/Sessions.jsx` | edit | Show "Rate this session" on completed sessions that have no rating yet. |
| `server/tests/pricing.test.js` | new | The score mapping, the highest discount rule, and the 30 day expiry. |
| `server/tests/ratings.test.js` | new | The eligibility cases and the unique index. |

**Endpoints added**

| Method | Path | Who can call it | Request | Response | Errors |
|---|---|---|---|---|---|
| POST | `/api/sessions/:id/attendance` | the learner of that session | none | 200 `{ session }` | 401; 403 not the learner; 404; 409 already marked or already completed; 422 the session time has not passed yet |
| POST | `/api/sessions/:id/rating` | the learner of that session | `{ score, comment? }` | 201 `{ rating, teacher, discount }` | 400 score missing or not an integer from 1 to 5, comment over 500 characters; 401; 403 not your session, session not `completed`, or attendance not marked; 404; 409 already rated |
| GET | `/api/users/:id/ratings` | logged in | none | 200 `{ items, count, ratingAvg, ratingCount }` | 401; 404 |
| GET | `/api/users/me/discounts` | logged in | none | 200 `{ items, count }` | 401 |

**Model or field changes.** `Rating` and `Discount` are created. `User.ratingAvg` and `User.ratingCount` are recalculated on every rating from the ratings collection with an aggregate, not incremented, so a bug in one write cannot leave a wrong average forever. `User.sessionsTaught` is incremented when attendance is marked.

**UI touched.** `StarInput`, `RatingForm`, `RatingList` are new. `SessionDetail` becomes the busiest page in the app: status, price, attendance, rating, cancel. Keep the sections stacked in that order so the page reads as a timeline.

**Business rule.** **Rating eligibility and the discount loop.** A rating is accepted only when the session belongs to the requesting learner, the status is `completed`, and `learnerAttended` is true. One rating per session is enforced by the unique index, so a repeated request fails at the database, not only in the controller. Saving a rating recalculates the teacher's average and issues a discount: 5 gives 5 percent, 4 gives 4, 3 gives 3, 2 gives 2, 1 gives 2. The discount is valid for 30 days. Only one discount applies per booking, the highest active one, and it becomes `used` with the session it was spent on.

**Acceptance checks**

1. `POST /api/sessions/:id/rating` on a session where attendance is not marked returns 403.
2. Rate a completed session, then rate it again: 409. A direct duplicate insert in the shell fails on the unique index.
3. Two ratings of 5 and 4 leave the teacher at `ratingAvg: 4.5`, `ratingCount: 2`.
4. A score of 5 creates an active discount of 5 percent with `expiresAt` exactly 30 days later.
5. Book again as that learner: the price breakdown shows the discount, the amount charged is the discounted amount, and the discount is `used` with that session id.
6. Create two active discounts by hand, 5 percent and 3 percent: the next booking applies 5 percent only.

**Tests worth writing.** `pricing.test.js`: every score maps to the right percent; the highest active discount wins; an expired discount is ignored; a discount past its `expiresAt` reports as expired. `ratings.test.js`: unattended session 403; another learner's session 403; duplicate rating 409; average recalculates correctly; a rating issues exactly one discount.

**Depends on.** Task 7.

---

## 14. Task 9: Commission and new teacher boost

**Goal.** Commission is charged on paid sessions, and is zero with a discounted price while a teacher has no ratings.

**Done when.** A new teacher's skill shows the boost price and the payment records `commissionRate: 0`; after the first rating the same skill shows the normal price and the next payment records the standard commission.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/services/commissionService.js` | new | `splitPayment({ amount, teacher, boostApplied })` returns `{ commissionRate, commissionAmount, teacherPayout }`. Rate is 0 while `teacher.ratingCount === 0`, otherwise `settings.commissionRate`. One rounding on the commission amount, payout is `amount - commissionAmount` so the two always add up. |
| `server/src/services/pricingService.js` | edit | Add `quote({ skill, teacher, learner })` which returns the full ordered breakdown: base, boost, learner discount, final amount, and whether the boost applied. Every place that needs a price calls `quote`, so there is one order of operations in the codebase. |
| `server/src/controllers/paymentController.js` | edit | Replace the placeholder zero commission with `splitPayment`, storing `commissionRate`, `commissionAmount` and `teacherPayout` on the payment. |
| `server/src/controllers/sessionController.js` | edit | `createSession` stores the `quote` result on the session, so `boostApplied` and `amountPaid` agree with what the learner was shown. |
| `server/src/config/settings.js` | edit | Read `COMMISSION_RATE`, `NEW_TEACHER_BOOST_PERCENT` and `DISCOUNT_VALID_DAYS` from the environment with the documented placeholders as defaults. |
| `server/src/controllers/paymentController.js` | edit | `earningsSummary`: for the logged-in teacher, totals for sessions taught, gross paid, commission kept and payout, from the payment records only. |
| `server/src/routes/userRoutes.js` | edit | `GET /me/earnings`. |
| `client/src/components/skills/SkillCard.jsx` | edit | Show the boost price with the base price struck through, plus a New teacher badge. |
| `client/src/pages/TeacherProfile.jsx` | edit | When the teacher is unrated, a line under the price: the price is reduced while the teacher is new, and the teacher keeps the whole amount. |
| `client/src/pages/SessionDetail.jsx` | edit | The teacher's own view shows the commission split for a paid session: amount paid, platform fee, payout. The learner's view never shows the commission. |
| `client/src/pages/Dashboard.jsx` | edit | A small earnings block for a teacher: sessions taught, total payout. |
| `server/tests/commission.test.js` | new | The split maths for rated and unrated teachers. |

**Endpoints added**

| Method | Path | Who can call it | Request | Response | Errors |
|---|---|---|---|---|---|
| GET | `/api/users/me/earnings` | logged in | none | 200 `{ sessionsTaught, grossPaid, commissionTotal, payoutTotal }` | 401 |

No other endpoint is added. Commission changes what `POST /api/payments/verify` stores, not the shape of the API.

**Model or field changes.** No new model and no new field. The commission fields on `Payment` stop being placeholders and start carrying real numbers. The boost stays derived from `ratingCount === 0` and is never stored as a flag on the user.

**UI touched.** `SkillCard`, `TeacherProfile`, `SessionDetail`, `Dashboard`. The teacher's payout must not appear anywhere the learner can see it, so the split block is rendered behind a role check on the session, not just hidden with CSS.

**Business rule.** **Commission and the new teacher boost.** The order of operations for one booking is fixed: base price, then the boost discount if the teacher is unrated, then the learner's earned discount, then commission on the final amount. The worked example from the documentation must come out of the code exactly: 20000 base, 20 percent boost to 16000, 4 percent learner discount to 15360, 0 commission because the teacher is unrated, payout 15360. A 50 percent cancellation on that session refunds 7680 and leaves the payout at 0. Once the teacher has one rating, the boost is gone with no job and no flag update, and the same booking would charge 10 percent commission. At this stage the commission is the platform's whole cut; Task 12 splits it into a platform fee and a reserve, adds the two fee fields to the payment, and keeps the totals adding up.

**Acceptance checks**

1. An unrated teacher's skill at 20000 shows 16000, and paying for it records `commissionRate: 0`, `commissionAmount: 0`, `teacherPayout: 16000`.
2. Rate that teacher once, then reload their profile: the skill shows 20000 and the New teacher badge is gone.
3. The next payment on that skill records `commissionRate: 10`, `commissionAmount: 2000`, `teacherPayout: 18000`.
4. Run the full worked example end to end with a 4 percent discount held: amount 15360, commission 0, payout 15360. Cancel it and the refund is 7680.
5. `commissionAmount + teacherPayout === amount` on every row in the payments collection. Check with a query, not by eye. Task 12 keeps this true when it splits the commission.
6. `GET /api/users/me/earnings` totals match the payment rows for that teacher, and a refunded session contributes no payout.

**Tests worth writing.** `commission.test.js`: unrated teacher gives rate 0 and full payout; rated teacher gives 10 percent and the right split; an odd amount rounds once and the two parts still add to the total; the boost flag on the session does not change the rate once the teacher is rated.

**A gap the documents already had, and how it closes.** `docs/project-documentation.md` section 6.10 describes an admin area that edits the commission rate, the discount mapping, the boost percent and the validity in days, while the README roadmap has no admin task and states there are six collections with commission as configuration. She has now asked for that panel, with an audit trail and a platform fee share of the commission, so the gap closes in Task 12 instead of the feature being dropped. Until Task 12 lands, the numbers live in `server/src/config/settings.js`. Task 12 seeds them into a `Settings` document, adds the fifth number, and gives an admin the fields to edit. Write in `docs/business-rules.md` in Task 10 that the admin panel arrives in Task 12, next to the teacher-cancellation decision, so the document is honest at every commit rather than only at the end.

**Depends on.** Task 8.

---

## 15. Task 10: Privacy hardening

**Goal.** No endpoint can leak an email, a password hash or any contact detail, and every user response goes through one helper.

**Done when.** A network tab audit of every page shows no email other than your own, no hash, and no contact detail.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/utils/publicUser.js` | edit | Final form: `publicUser(user)` and `publicUser.self(user)` as the only two ways a user leaves the server. Add a short comment listing the exact fields, because this file is the privacy rule. |
| `server/src/controllers/*.js` | edit | Every response that contains a user is changed to pass through the helper. Grep for `res.json` and for `lean()` reads that return a user document, and fix each one. This is the real work of the task. |
| `server/src/middleware/error.js` | edit | Confirm no stack trace and no raw Mongo error message when `NODE_ENV` is `production`. A duplicate key error becomes a friendly 409, not a database string. |
| `server/src/routes/authRoutes.js` | edit | Add `express-rate-limit` on `/login` and `/register`: 10 attempts per 15 minutes per IP, response 429 with the standard error shape. |
| `server/src/app.js` | edit | CORS restricted to `CLIENT_ORIGIN` only. `express.json({ limit: '100kb' })`. Optional: `helmet()` for headers, which costs nothing. |
| `server/src/controllers/sessionController.js` | edit | `getOne` and the list responses must never include the other participant's email, even for the teacher. Only id, name, rating and sessions taught. |
| `client/src/pages/TeacherProfile.jsx` | edit | Remove any email field if one slipped in during Tasks 4 or 5. |
| `client/src/pages/SessionDetail.jsx` | edit | Same check. The page shows a name and a session, nothing else about the other student. |
| `docs/business-rules.md` | new | Plain language rules for the viva, each with the number and where it lives in the code. Also the decisions and gaps: teacher cancellation as a full refund, logout being client side, unpaid session expiry at 30 minutes, and the money split as it stands after Task 9. Task 12 extends this file with the platform fee and the audit trail. |
| `server/tests/privacy.test.js` | new | The cases below. |

**Endpoints added.** None. This task changes what existing endpoints return and how they fail.

**Model or field changes.** None.

**UI touched.** `TeacherProfile` and `SessionDetail` for the audit. Every other page is checked in the browser but should need no change if the helper was used from Task 2 onward.

**Business rule.** **Privacy by design.** Every user-shaped response is built by one projection helper that can only emit a fixed set of fields: id, name, bio, rating average, rating count, sessions taught. Email, password hash and any contact field cannot leave the server because no code path puts them in a response. The check is on the server, so a new page cannot leak by forgetting to hide a field.

**Acceptance checks**

1. Open every page with the network tab recording. The only responses containing an email are `/api/auth/me` and `/api/users/me`, and that email is your own.
2. Open a session detail page as the teacher: the learner's email is not in the response, and not on the page.
3. Send a request to another user's session id with your own token: 403, and the body contains no session data.
4. Set `NODE_ENV=production`, force a 500 by breaking one controller on purpose, and confirm the response has `error.code`, `error.message` and no `stack` and no database text. Revert the break.
5. Eleven failed logins in a row from the same IP: the eleventh returns 429 with the standard error shape.
6. `git log -p` contains no `rzp_live`, no `RAZORPAY_KEY_SECRET` value and no `.env` file. `docs/business-rules.md` exists and matches the code on all five numbers, with the platform fee marked as arriving in Task 12.

**Tests worth writing.** `privacy.test.js`: the teacher profile response has no `email` and no `passwordHash`; a session detail response for a participant has no email for the other participant; a forced error in production mode returns no `stack`; the login route returns 429 after the limit; a duplicate registration returns 409 with a friendly message, not a Mongo string.

**Depends on.** Task 9.

---

## 16. Task 11: Polish and demo data

**Goal.** The app looks finished on the theme, and a seed script creates a demo set that shows every rule.

**Done when.** You seed, log in as the demo learner, book, pay with a test card, mark attendance, rate, and book again with the discount, without touching the database by hand.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/seed.js` | new | Wipes the collections it owns and writes the demo set described below. Idempotent: running it twice gives the same state. Prints a table of demo logins to the console at the end. Task 12 adds the admin account, the settings document and a few audit rows. |
| `server/package.json` | edit | `"seed": "node src/seed.js"`. |
| `client/src/components/common/Button.jsx` | edit | Final states: hover, focus ring in accent, disabled, loading. |
| `client/src/components/common/Input.jsx` | edit | Error state with a charcoal bold message and an icon, not red. |
| `client/src/components/common/EmptyState.jsx` | edit | Used on every list: no skills, no sessions, no ratings, no discounts. |
| `client/src/components/layout/PageShell.jsx` | edit | Responsive down to a narrow laptop width. Charcoal navbar sticky. |
| `client/src/pages/Home.jsx` | edit | Real hero: one line pitch, how it works in four steps, two calls to action. Charcoal band, off white body, accent primary button. |
| `client/src/pages/Dashboard.jsx` | edit | Three blocks: upcoming sessions, my skills, my discount if one is active. |
| `client/src/pages/NotFound.jsx` | edit | Final copy. |
| `README.md` | edit | Add a Screenshots section with five images, a Demo accounts table, and update the Status section so it describes the built state instead of the planning state. Tick the roadmap checkboxes that are actually done. |
| `docs/screenshots/` | new | The five images: home, search, teacher profile, booking with price breakdown, session detail with rating. |
| `server/tests/*.test.js` | edit | Whatever broke during polish, plus one end-to-end test of the full happy path against the in-memory database. |

**The demo data set.** Small enough to explain in a viva, complete enough to show every rule.

| What | Contents |
|---|---|
| Students | Six, each with a bio and learn tags. Two have ratings, two are brand new teachers, one is the demo learner with a rating history, one is dormant so an empty dashboard can be shown. |
| Skills | Eight, spread across Programming, Design, Music, Maths and Photography. Prices between 10000 and 40000 paise. One inactive skill, to show it disappears from search without breaking a past session. |
| Sessions | One `pending_payment`, two `confirmed`, two `completed` and rated, one `cancelled_by_learner` with a 50 percent refund, one `expired`. |
| Payments | One per paid session, with the commission split filled in. The cancelled one is `partially_refunded` with the payout at 0. |
| Ratings | Three, scores 5, 4 and 3, with short comments. One teacher deliberately left unrated so the boost can be shown live. |
| Discounts | One active at 4 percent, one `used`, one `expired`, so the discount list on the dashboard is not empty. |

**Endpoints added.** None. The seed is a script, not a route. Never expose a seed endpoint in the API: it is the easiest way to wipe a demo by accident.

**Model or field changes.** None.

**UI touched.** Everything, lightly. This is the pass where spacing, empty states and error copy get fixed, not a redesign. If a screen needs a new component at this stage, the earlier task was under-specified, so fix the component and note it.

**Business rule.** All of them, demonstrated at once. The seed is what proves the rules interact correctly: the unrated teacher shows the boost, the rated teacher shows commission, the cancelled session shows the half refund, and the active discount shows up on the next booking.

**Acceptance checks**

1. `npm run seed` on an empty database, then log in as the demo learner: sessions, skills and one active discount are all visible.
2. Book an unrated teacher's skill: the price breakdown shows the boost, the total is the boosted amount, and the payment records zero commission.
3. Rate a completed session: the teacher's average changes on their profile, and a discount appears on the dashboard.
4. Book again with the discount: the reduced amount is charged and the discount disappears from the active list.
5. Cancel a confirmed session: the detail page shows the 50 percent refund and the payment shows `partially_refunded`.
6. `npm test` in `server` is green, `npm run build` in `client` succeeds, and the five screenshots in `README.md` load on GitHub.

**Tests worth writing.** One end-to-end test: register two users, create a skill, book, verify a stubbed payment, mark attendance, rate, book again, and assert the discount was applied and used. It is the same path as the viva demo, so a break is caught before the demo.

**Depends on.** Task 10.

---

## 17. Task 12: Admin panel and audit trail

**Goal.** An admin can change the five platform settings, every change is recorded with who changed it and the old and new value, and the platform fee share of each commission shows up as platform earnings.

**Done when.** Changing the commission from 10 to 12 shows up in the audit trail with both values, the next payment uses 12, and the payments made before it still read 10.

**Files**

| Path | New or edit | What goes in it |
|---|---|---|
| `server/src/models/Settings.js` | new | One document, key `global` (unique). Fields: `commissionRate`, `newTeacherBoostPercent`, `discountValidDays`, `discountByScore` (object keyed 1 to 5), `platformFeePercent`, `updatedBy` (ref User), `updatedAt`. |
| `server/src/models/AuditLog.js` | new | `actor` (ref User), `actorName` (a snapshot, so a deleted account still reads), `action` (`settings.update`), `entity` (`Settings`), `changes` (array of `{ field, from, to }`), `ip`, `createdAt`. Indexes on `{ createdAt: -1 }` and `{ actor: 1 }`. Append only: no update or delete path anywhere in the codebase. |
| `server/src/config/settings.js` | edit | Becomes `loadSettings()`: reads the `global` document, creates it from the environment defaults on first run, and returns plain values. Controllers load it once per request and pass it into the service functions, so the services stay simple and testable. |
| `server/src/services/auditService.js` | new | `recordChanges({ actor, before, after, ip })` compares two settings objects field by field, writes one `AuditLog` row containing only the fields that actually changed, and returns the row id. No change means no row. |
| `server/src/controllers/adminController.js` | new | `getSettings`, `updateSettings`, `listAudit`, `revenueSummary`. |
| `server/src/routes/adminRoutes.js` | new | The four routes, all behind `protect` and `restrictTo('admin')`. |
| `server/src/routes/index.js` | edit | Mount `/admin`. |
| `server/src/middleware/auth.js` | edit | `restrictTo('admin')` is already written in Task 2; this is its first real use. Confirm it returns 403 for a student and 401 only for a missing token. |
| `server/src/models/Payment.js` | edit | Add `platformFeePercent` and `platformFeeAmount` (paise). |
| `server/src/services/commissionService.js` | edit | `splitPayment({ amount, teacher, settings })` now returns `commissionRate`, `commissionAmount`, `platformFeePercent`, `platformFeeAmount` and `teacherPayout`. |
| `server/src/controllers/paymentController.js` | edit | Load the settings once per request, pass them to `splitPayment`, store the three amounts on the payment. |
| `server/src/services/pricingService.js` | edit | Take `settings` as an argument instead of reading the config directly, so a unit test can pass any numbers it likes. |
| `server/src/controllers/sessionController.js` | edit | Same change where the quote is built at booking time. |
| `server/src/seed.js` | edit | Add one admin account, the `global` settings document, and three audit rows that look like real edits, so the admin pages are not empty on the first look. |
| `client/src/pages/Admin.jsx` | new | Three tabs: Settings, Audit trail, Revenue. Charcoal tab bar, off white panels. |
| `client/src/components/admin/SettingsForm.jsx` | new | The five values in one form, the current value shown beside each field, and a short preview listing what will change before the save is sent. |
| `client/src/components/admin/AuditTable.jsx` | new | Newest first: when, who, field, from, to. Paged, with a filter by field name. |
| `client/src/components/admin/RevenueSummary.jsx` | new | Gross paid, commission, platform fee, reserve, payouts, refunds, sessions paid and sessions refunded. |
| `client/src/routes/AdminRoute.jsx` | new | Sends a non-admin to the dashboard. This is a convenience, not the guard: the server checks the role on every admin route. |
| `client/src/App.jsx` | edit | `/admin` behind `AdminRoute`. |
| `client/src/pages/Dashboard.jsx` | edit | An Admin link that only renders when `role === 'admin'`. |
| `server/tests/admin.test.js` | new | The cases below. |

**Endpoints added**

| Method | Path | Who can call it | Request | Response | Errors |
|---|---|---|---|---|---|
| GET | `/api/admin/settings` | admin only | none | 200 `{ settings }` | 401; 403 |
| PATCH | `/api/admin/settings` | admin only | any subset of the five values | 200 `{ settings, auditLogId }` | 400 out of range (commissionRate 0 to 50, newTeacherBoostPercent 0 to 50, discountValidDays 1 to 365, discountByScore values 0 to 10, platformFeePercent 0 to 100); 401; 403; 422 nothing actually changed |
| GET | `/api/admin/audit?page=&limit=&field=` | admin only | query string | 200 `{ items, count }` | 400 bad page, limit or field; 401; 403 |
| GET | `/api/admin/revenue` | admin only | none | 200 `{ grossPaid, commissionTotal, platformFeeTotal, reserveTotal, payoutTotal, refundTotal, sessionsPaid, sessionsRefunded }` | 401; 403 |

**Model or field changes.** Two new collections, `Settings` and `AuditLog`, and two new fields on `Payment`. `User.role` already exists from Task 2, so no user migration is needed and no admin route has to invent a second account type.

**UI touched.** `Admin`, `SettingsForm`, `AuditTable`, `RevenueSummary`, `AdminRoute`, plus the admin link on `Dashboard`. Same palette and no fourth colour: the new value is charcoal bold, the old value is muted, and a decrease is marked with an icon rather than a red.

**Business rule.** Three rules here.

1. **Settings are data, not code.** The five numbers live in one document, so a change needs no redeploy and applies to the next booking, never to a past payment. Each payment keeps the rates it was charged at, which is why the audit trail and the payment record together can explain any amount months later.
2. **The money split has four parts.** Session price splits into commission, commission splits into platform fee and reserve, and the teacher gets the rest: `teacherPayout = amount - commissionAmount`, `platformFeeAmount = round(commissionAmount * platformFeePercent / 100)`, reserve `= commissionAmount - platformFeeAmount`. The default `platformFeePercent` is 100, so the whole commission is platform fee and the reserve is zero until she lowers it. Rounding happens at most twice, once on the commission and once on the fee, and the reserve is the exact remainder by subtraction, so `platformFeeAmount + reserve + teacherPayout === amount` on every row.
3. **Every settings change is audited.** One row per save, listing only the fields that changed, with the admin's id, name and IP, the old value and the new value. The log is append only, and nothing in the app can edit or delete a row.

**The worked example, with the fee added.** The first column is the example from the documentation, an unrated teacher with a 4 percent learner discount. The second is the same 20000 skill once that teacher has a rating, at the default 10 percent commission and a 100 percent platform fee. The third shows what happens the day she lowers the fee share to 40 percent.

| Step | Unrated teacher, 4 percent discount | Rated teacher, default fee | Rated teacher, fee at 40 percent |
|---|---|---|---|
| Session price | 15360 | 20000 | 20000 |
| Commission | 0, because the teacher is unrated | 2000 | 2000 |
| Platform fee | 0 | 2000 | 800 |
| Reserve | 0 | 0 | 1200 |
| Teacher payout | 15360 | 18000 | 18000 |
| Check | 0 + 0 + 15360 = 15360 | 2000 + 0 + 18000 = 20000 | 800 + 1200 + 18000 = 20000 |

Lowering the fee share moves money between the platform fee and the reserve. It never changes what the learner pays or what the teacher receives, and it never rewrites a payment that has already been made.

**Acceptance checks**

1. A student token on `GET /api/admin/settings` returns 403. An admin token returns the five values.
2. Change `commissionRate` from 10 to 12: the response shows 12, and the audit trail shows one row with field `commissionRate`, from 10, to 12, the admin's name and the time.
3. The next payment on a 20000 session records `commissionRate: 12`, `commissionAmount: 2400`, `platformFeePercent: 100`, `platformFeeAmount: 2400`, `teacherPayout: 17600`. The payments made before the change still read 10.
4. Set `platformFeePercent` to 40: the next payment stores a fee of 960, a reserve of 1440 (2400 minus 960) and a payout of 17600, and the three parts add to 20000.
5. `commissionRate: 60` returns 400, `discountByScore: { "5": 20 }` returns 400, and neither attempt writes an audit row.
6. The revenue page totals equal a query over the payments collection, and a refunded session contributes zero commission and zero platform fee.

**Tests worth writing.** `admin.test.js`: a student gets 403 on all four routes; a save writes one audit row per changed field and no row when nothing changed; out of range values are rejected and write nothing; the four part split adds up for awkward amounts (1999 paise at 10 percent, and at 40 percent); changing a setting leaves existing payments untouched.

**Depends on.** Task 11 for the seed and the theme pass, and Task 9 for the commission split it extends. If the semester runs short it can be built before Task 11, but then the seed and the screenshots have to be redone afterwards.

---

## 18. Definition of done for the whole project

The project is done when all of these are true, not when the last task is started.

**Function.** A new student can register, publish a skill, be found by search and by the matches list, book a slot, pay in test mode, have the session confirmed, mark attendance, rate the teacher, and carry a discount into the next booking. An admin can change any of the five platform numbers, see the change in the audit trail with the old and new value, and read the platform fee and payout totals. Every one of those steps works from a clean seeded database with no manual database edits.

**Rules.** The five numbers hold in the code and in the documentation: 10 percent commission, the 1 to 5 star to 2 to 5 percent mapping, 30 day discount validity, 20 percent new teacher boost, and a platform fee of 100 percent of the commission. The worked example in section 10.2 of the documentation is reproduced by a test, not by hand: 20000 to 16000 to 15360, zero commission and zero platform fee because the teacher is unrated, and a 7680 refund on cancellation.

**Money.** Every amount is an integer in paise. On every payment row, `platformFeeAmount + reserve + teacherPayout === amount`, and `commissionAmount === platformFeeAmount + reserve`. A refund leaves the commission, the platform fee and the payout at 0, with the unrefunded half recorded as retained revenue. A used discount cannot be used twice.

**Privacy.** No response contains another student's email, a password hash or any contact detail. The check is enforced on the server by one helper, and proven by the network tab audit in Task 10.

**Tests.** `npm test` in `server` passes. The service tests cover pricing, commission, refund, discount mapping and matching. The API tests cover auth, sessions, payments, ratings, privacy and the admin routes. There is one end-to-end test of the full happy path.

**Repository.** Twelve commits or more, one per task, in order, each with a message that names the task. No secret in the history. `.env.example` files present. `README.md` roadmap ticked where true and the Status section accurate.

**Documents.** Four documents agree with each other and with the code: `README.md`, `docs/project-documentation.md`, `docs/implementation-plan.md` and `docs/business-rules.md`. The README has caught up with Task 12 using the list in section 20.1, so its collection count, its Payment fields, its roadmap and its out of scope line all match the code. The decisions are written down, not left as silent differences.

**Demo.** The full flow has been rehearsed twice end to end, on the machine that will be used for the viva, with the seed script run first. Screenshots are in the README. A fallback exists if the network fails: a seeded local database and a screen recording of the flow.

---

## 19. Risks

| Risk | How likely | What it costs | What to do |
|---|---|---|---|
| Razorpay test account activation takes days, or the sandbox is unreachable on demo day | Medium | Blocks Task 6 and everything after it | Create the test account in week 1, before Task 6. Keep `razorpayClient.js` behind a thin interface so the flow can be tested with a stub. Record a working payment once it works. |
| A money rule is wrong and only shows up in the viva | Medium | The most visible kind of failure | The service layer exists for this. Write the pricing, commission and refund tests before the UI for those tasks, and make the worked example a test. |
| Scope creep: chat, video calls, learner ratings | High | The project does not finish | The out of scope list is the answer. If a feature is not in the README features table, it does not go in. |
| Database or network failure in the college lab | Medium | A dead demo | Seed locally, keep a local `mongod` as the fallback, and keep a screen recording of the full flow. |
| Secrets committed by accident | Low but expensive | Leaked key, awkward fix in front of a reviewer | `.env` ignored from Task 1. Run `git log -p` in Task 10. Rotate the key in the dashboard if it happens, then rewrite the commit. |
| Two people editing the same controller at once | Medium on a team | Lost work, confusing history | One branch per task, named `task-5-booking`. Merge only after the acceptance checks pass. |
| Time zone confusion between the browser, the server and the database | Medium | A session shows the wrong time in the demo | Store UTC everywhere. Convert only in `client/src/utils/format.js`. Test with one booking made near midnight. |
| The discount is spent twice by two rapid clicks | Low | A wrong amount on one payment | Mark the discount `used` with an atomic `findOneAndUpdate` filtered on `status: 'active'`, not a read followed by a save. |
| The docs drift from the code as the build goes | High | Reviewer asks a question the documents cannot answer | Update `docs/business-rules.md` in the same commit as the rule it describes. Tick the README roadmap as each task closes. |
| A settings change silently rewrites history | Medium | Every past payment looks wrong to a reviewer | Payments store the rates they were charged at, and settings only affect new bookings. Prove it: change the commission, then read an old payment. |
| The audit trail misses a change made outside the panel | Medium | A trail that looks complete when it is not | Every settings write goes through one controller that calls `auditService`. No other code path may write the settings document, and `docs/business-rules.md` says so. |
| The platform fee sub-split is still a guess | Medium | A number in the viva nobody can defend | Default it to 100 percent of the commission, keep it one config value, and say plainly that a lower share is a later business decision rather than a missing feature. |
| A settings cache serves a stale value after a save | Low | The next booking uses the old rate | Load the settings once per request and do not cache across requests. If a cache is added later, clear it inside the save handler, and test that the very next request sees the new number. |
| Polish left to the last week | High | An unfinished looking project with good code | Task 11 is a pass, not a build. If week 13 arrives with Tasks 9 and 10 unfinished, cut screenshots before cutting rules. |

---

## 20. Where this plan makes the existing documents more specific

Section 20.1 is different: it lists the edits the two existing documents need because she added the admin panel after they were written. Section 20.2 is the original list, the places where the documents left a detail open and the plan had to choose, worth knowing before the build starts.

### 20.1 What the README and the project documentation need

She asked for the admin panel, the audit trail and the platform fee after both documents were written. The plan builds them as Task 12, so the two existing documents now have to catch up or the four documents will disagree. Six small edits.

| Where | Change |
|---|---|
| README, data models, `User` | Add `role: String` (`student` or `admin`). The project documentation already has it in section 8.1. |
| README, data models, `Payment` | Add `platformFeePercent` and `platformFeeAmount`. |
| README, the Commission paragraph and the business rules table | Say that the commission splits into a platform fee and a reserve, that the platform fee defaults to 100 percent of the commission, and that Task 12 owns it. |
| README, roadmap | Add Task 12 in the same shape as the other eleven: goal, files, test. Leave it unticked. |
| README, the "six collections" lines and the architecture section | Change to eight collections and add `Settings` and `AuditLog` to the folder tree and the request path note. In the project documentation, sections 7 and 8 need the same two collections and the `/admin` route group in the diagram. |
| README, out of scope | The line that puts admin analytics out of scope now conflicts with Task 12. Narrow it to "revenue charts beyond the totals on the admin page, dispute handling and a full analytics suite". |

Two more, if she wants the documents to be exact:

- Project documentation section 6.10 says the admin area shows "payments with their commission and payout split". That becomes commission, platform fee, reserve and payout, with the audit trail as a fourth bullet.
- Project documentation section 13, the testing table, has a row for admin configuration. Add the audit cases from Task 12 to it: one row per changed field, no row when nothing changed, and a rejected value writing nothing.

### 20.2 Other places where the plan had to choose

| Detail | What the documents say | What this plan does |
|---|---|---|
| Where the five tunable numbers live | README names a `COMMISSION_RATE` config and calls the others placeholders; the documentation describes an admin area that edits four of them | One `Settings` document, seeded on first run from `server/src/config/settings.js`, edited through the admin panel in Task 12. The fifth number, the platform fee share, is new and is described in 20.1. |
| When `pricingService.js` appears | The README lists it under Task 8 | Created in Task 4 with the boost step, because search must show the boosted price. Extended in Task 8 for the discount and used by Task 9 for the split. Same file, earlier. |
| Where the automated tests live | Neither document names a tests folder | `server/tests/`, one file per concern, created in Task 1 with a health test. |
| The platform fee | Neither document mentions a platform fee or a sub-split of the commission | Added in Task 12 at her request: a `platformFeePercent` value defaulting to 100, with `platformFeeAmount` stored on each payment and the reserve computed as the remainder. |
| The audit trail | The documentation asks for an admin area but says nothing about recording changes | Added in Task 12: an `AuditLog` collection, append only, one row per save, one entry per changed field with the old and new value, the admin and the time. |
| Unpaid sessions | Both documents say unpaid sessions expire and free the slot, without a duration | `UNPAID_SESSION_TTL_MINUTES`, 30 by default, swept lazily when a session list is read. No background job. |
| Teacher cancellation | README calls it a gap and says treat it as a full refund until decided in Task 7 | Implemented in Task 7 as a full refund with status `cancelled_by_teacher`, and written into `docs/business-rules.md`. |
| Logout with a stateless token | The documentation says logout clears the token on the client | The server route returns ok and does nothing else. No token blocklist. Written down so nobody assumes one. |
| Slot availability | Both documents say the learner picks a slot from the teacher's available slots, without defining availability | A fixed grid of 60 minute slots between 09:00 and 21:00 local time for the next 14 days, minus sessions already holding that time. Simple, explainable, and replaceable later without touching the booking rule. |
| Admin role | The documentation defines a student and an admin role and an admin config module; the README roadmap has no admin task and no `role` field | `role` exists on `User` from Task 2, and Task 12 builds the admin routes and pages the documentation already describes. The README needs the field and the task; 20.1 lists both edits. |
| When the error middleware and the two utils appear | The README lists `middleware/error.js`, `utils/apiError.js` and `utils/asyncHandler.js` under Task 2 | Created in Task 1, because the health route, the 404 check and the "one error shape" acceptance check all need them. Same files, one task earlier. |
| When `publicUser.js` appears | The README lists it under Task 5 | Created in Task 2 with the first user response, because the privacy rule is easier to keep from the start than to retrofit. Task 5 only confirms it needs nothing new. |
| Where attendance marking lives | The README flow diagram has `POST /api/sessions/:id/attendance`, but no roadmap task names it | Implemented in Task 8, because attendance is what unlocks the rating and Task 8 is where that rule is built. It is the same route the diagram shows. |
