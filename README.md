# SkillXchange

**Students teach, students learn, nobody pays for a course.**

SkillXchange is a peer-to-peer skill exchange platform for students. A student lists the skills they can teach and the skills they want to learn. The platform matches them with another student, they book an online session with advance payment, and after the session the learner gives a verified rating. Ratings build a teacher's reputation and earn the learner a discount on their next booking. The platform keeps a small commission from each paid session.

---

## The problem

Students already have skills worth paying for: one can teach Python, another can teach graphic design. What they do not have is a cheap, trusted way to trade those skills. Coaching and online courses cost money that students do not have, and a random student offering to teach is hard to trust because there is no record of whether they are any good.

SkillXchange solves both sides at once:

- **Learners** get one-to-one teaching at a price far below a course, with a rating they can check before booking.
- **Teachers** earn from what they already know and build real teaching experience for their placement profile.
- **Trust** comes from three things: advance payment held through the platform, ratings that only students who actually attended a session can give, and strict privacy, where no contact details are ever shared.

## Who it is for

- College students who want to learn a skill but cannot afford a course.
- College students who know a skill well enough to teach it and want income plus teaching experience.
- A single campus or a group of campuses to start with, since matching works best when the pool of students is small and real.

---

## Key features

| # | Feature | One line |
|---|---------|----------|
| 1 | Skill exchange | Every profile lists the skills a student can teach and the skills they want to learn. |
| 2 | Online session scheduling | A learner picks a slot on a teacher's skill and pays in advance to confirm it. |
| 3 | Cancellation policy | Cancelling after a session is confirmed refunds 50 percent of the amount paid. |
| 4 | Verified ratings | Only the student who attended a session can rate that teacher for that session. |
| 5 | Rating reward | Rating a teacher gives the learner a 2 to 5 percent discount on their next booking. |
| 6 | New teacher boost | A teacher with no ratings yet is shown at a discounted price and keeps 100 percent of the payment, with no commission, until they earn their first rating. |
| 7 | Privacy by design | No personal data or contact details of any user are shown or shared with anyone. |
| 8 | Revenue model | The platform keeps a small commission from each paid session. |
| 9 | Dual benefit | Teachers gain teaching experience for placements, learners prepare for their goals for less money. |
| 10 | Student Subscription | A subscription-based option may be introduced to provide students with additional flexibility and benefits when booking future learning sessions. | 

---

## How it works

1. A student signs up with name, email and password.
2. On the profile page they add skills they can teach, each with a short description and a price per session.
3. They also add skills they want to learn, as plain tags such as `python` or `figma`.
4. The student browses or searches for a skill they want to learn. Matches are teachers whose listed skill overlaps with what the learner wants.
5. They open a teacher's profile and see the skills offered, the price, the rating and the past ratings.
6. They pick a date and time for an online session and pay the amount in advance. The session becomes confirmed only after payment succeeds.
7. If the learner cancels after confirmation, the platform refunds 50 percent of what was paid.
8. At the scheduled time the session happens online. After it ends, the learner marks the session attended.
9. The learner rates the teacher from 1 to 5 and can leave a short comment. This rating is the only one allowed for that session.
10. The rating updates the teacher's average and unlocks a 2 to 5 percent discount on the learner's next booking. That discount is applied automatically at the next payment and is used up once.
11. When the teacher earns their first rating, the new teacher boost ends and the standard commission starts applying to their sessions.

---

## Tech stack

| Layer | Choice | Why |
|-------|--------|-----|
| Frontend | React 18 with Vite | Fast dev server, simple project structure. |
| Styling | Tailwind CSS with the palette as CSS variables | Two-colour theme is easy to enforce with tokens. |
| HTTP client | Axios | One place for the base URL and the JWT header. |
| Backend | Node.js with Express | Standard REST API, easy to read for a reviewer. |
| Database | MongoDB with Mongoose | Skills and sessions are documents, and the schema is small. |
| Auth | JWT with bcrypt password hashing | Stateless auth, no sessions to store. |
| Payments | Razorpay in test mode (sandbox) | Standard Indian gateway with a documented test flow. |
| Money handling | Amounts stored in paise as integers | Avoids floating point errors in refunds and commission. |

**Payments run in test mode only.** This is a college project. The app uses Razorpay sandbox keys, test cards and test UPI handles. No real money moves, no live keys go into the repository, and no real payout account is connected. All keys are read from `.env` and `.env.example` holds placeholder values only.

---

## Architecture

### Request path

```
React page -> axios call -> Express route -> middleware (auth) -> controller -> service -> Mongoose model -> MongoDB
```

Business rules such as pricing, commission, refund and discount live in `server/src/services/`, not in controllers. Controllers only read the request, call a service and send a response. This keeps the money rules in one file each and testable on their own.

### Folder structure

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
│   │   │   └── ratings/              # RatingForm, RatingList, StarInput
│   │   ├── context/
│   │   │   └── AuthContext.jsx       # user, token, login, logout
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   └── useApi.js             # loading, error, data wrapper
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Profile.jsx           # my teach skills, my learn tags
│   │   │   ├── Search.jsx
│   │   │   ├── TeacherProfile.jsx
│   │   │   ├── BookSession.jsx
│   │   │   ├── Sessions.jsx          # my bookings, as learner and as teacher
│   │   │   ├── SessionDetail.jsx     # attendance, rating, cancel
│   │   │   └── NotFound.jsx
│   │   ├── routes/
│   │   │   └── ProtectedRoute.jsx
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
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                 # mongoose connection
│   │   │   └── env.js                # reads and validates env vars
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Skill.js
│   │   │   ├── Session.js
│   │   │   ├── Payment.js
│   │   │   ├── Rating.js
│   │   │   └── Discount.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── userController.js
│   │   │   ├── skillController.js
│   │   │   ├── sessionController.js
│   │   │   ├── paymentController.js
│   │   │   ├── ratingController.js
│   │   │   └── discountController.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── userRoutes.js
│   │   │   ├── skillRoutes.js
│   │   │   ├── sessionRoutes.js
│   │   │   ├── paymentRoutes.js
│   │   │   ├── ratingRoutes.js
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
│   │   │   └── razorpayClient.js     # order create, signature verify
│   │   ├── utils/
│   │   │   ├── apiError.js
│   │   │   ├── asyncHandler.js       # wraps async controllers so errors reach the error middleware
│   │   │   └── publicUser.js         # the only fields safe to send out
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
├── docs/
│   └── business-rules.md
├── .env.example
├── .gitignore
└── README.md
```

### Data models

**User**

- `name: String`
- `email: String` (unique, lowercase, never returned to another user)
- `passwordHash: String` (never selected by default)
- `bio: String` (short, written by the student)
- `learnTags: [String]` (what they want to learn, used for matching)
- `ratingAvg: Number` (default 0)
- `ratingCount: Number` (default 0)
- `sessionsTaught: Number` (default 0)
- `createdAt: Date`

Derived, not stored: `isNewTeacher` is true when `ratingCount === 0`.

**Skill**

- `owner: ObjectId` (ref User, the teacher)
- `name: String`
- `slug: String` (indexed, for search)
- `category: String`
- `description: String` (what the session covers)
- `level: String` (`beginner`, `intermediate`, `advanced`)
- `basePrice: Number` (paise, per session, set by the teacher)
- `durationMinutes: Number` (default 60)
- `isActive: Boolean` (default true)
- `createdAt: Date`

**Session**

- `teacher: ObjectId` (ref User)
- `learner: ObjectId` (ref User)
- `skill: ObjectId` (ref Skill)
- `scheduledAt: Date`
- `durationMinutes: Number`
- `status: String` (`pending_payment`, `confirmed`, `completed`, `cancelled_by_learner`, `cancelled_by_teacher`)
- `basePrice: Number` (the teacher's price at booking time, copied so later edits do not rewrite history)
- `boostApplied: Boolean` (new teacher boost was on at booking time)
- `discountApplied: ObjectId` (ref Discount, nullable)
- `amountPaid: Number` (paise, what the learner actually paid)
- `teacherAttended: Boolean`
- `learnerAttended: Boolean`
- `cancelledAt: Date`
- `refundAmount: Number` (paise)
- `createdAt: Date`

**Payment**

- `session: ObjectId` (ref Session)
- `payer: ObjectId` (ref User, the learner)
- `amount: Number` (paise)
- `currency: String` (`INR`)
- `gateway: String` (`razorpay`)
- `mode: String` (`test`)
- `orderId: String` (gateway order id)
- `paymentId: String` (gateway payment id, set after verification)
- `signatureVerified: Boolean`
- `status: String` (`created`, `paid`, `refunded`, `partially_refunded`, `failed`)
- `commissionRate: Number` (0 for new teacher boost)
- `commissionAmount: Number` (paise)
- `teacherPayout: Number` (paise, amount minus commission)
- `refundAmount: Number` (paise)
- `createdAt: Date`

**Rating**

- `session: ObjectId` (ref Session, unique index so one rating per session)
- `teacher: ObjectId` (ref User)
- `learner: ObjectId` (ref User)
- `score: Number` (1 to 5)
- `comment: String` (optional, max length)
- `createdAt: Date`

**Discount**

- `user: ObjectId` (ref User, the learner who earned it)
- `fromRating: ObjectId` (ref Rating)
- `percent: Number` (2 to 5)
- `status: String` (`active`, `used`, `expired`)
- `usedOnSession: ObjectId` (ref Session, nullable)
- `expiresAt: Date`
- `createdAt: Date`

**Commission**

Commission is not a separate collection. The rate is one config value, and the computed amount is stored on each `Payment` as `commissionRate` and `commissionAmount`. This is enough for the app and for a simple revenue report. A separate ledger collection is only worth adding if an admin revenue screen is built later, which is out of scope for now.

### Key relationships

- A **User** has many **Skills** they teach, and one list of `learnTags` they want to learn.
- A **Skill** belongs to one teacher. A teacher can list several skills.
- A **Session** joins one teacher, one learner and one skill, and has exactly one **Payment**.
- A **Rating** belongs to one **Session**, and that session's teacher and learner.
- A **Discount** comes from one **Rating** and belongs to the learner. It can be used on one later **Session**.
- Deleting or deactivating a **Skill** never deletes past **Sessions**, because the price is copied onto the session.

### Booking, payment and rating flow

```mermaid
sequenceDiagram
    participant L as Learner (React)
    participant A as Express API
    participant D as MongoDB
    participant R as Razorpay (test)

    L->>A: GET /api/skills?q=python
    A->>D: find active skills, compute effective price
    D-->>A: skills with teacher rating and boost flag
    A-->>L: teacher cards with the price the learner will pay

    L->>A: POST /api/sessions { skillId, scheduledAt }
    A->>D: create Session, status pending_payment
    A->>R: create order for the effective amount
    R-->>A: order id
    A->>D: create Payment, status created
    A-->>L: session id, order id, amount

    L->>R: pay with a test card
    R-->>L: payment id and signature
    L->>A: POST /api/payments/verify { orderId, paymentId, signature }
    A->>A: verify signature, compute commission or zero for a new teacher
    A->>D: Payment paid, Session confirmed
    A-->>L: confirmed session

    Note over L,A: after the session ends
    L->>A: POST /api/sessions/:id/attendance
    A->>D: learnerAttended true, Session completed
    L->>A: POST /api/sessions/:id/rating { score, comment }
    A->>D: Rating created, teacher ratingAvg updated, Discount issued
    A-->>L: discount percent to use on the next booking
```

---

## Business rules

All money is stored in paise as integers. Percentages are stored as numbers and rounded once, when the amount is calculated.

| Rule | Where it lives | What it does |
|------|----------------|--------------|
| Advance payment | `paymentController` + `Payment` | A session is `pending_payment` until the gateway payment is verified. Unpaid sessions expire and free the slot. |
| Commission | `commissionService.js`, `COMMISSION_RATE` config | A fixed percent of the session amount is kept by the platform on every paid session. Default placeholder is 10 percent, decided in Task 9. |
| New teacher boost | `pricingService.js` + `commissionService.js` | While `ratingCount === 0`, the skill shows a discounted price and commission is 0, so the teacher receives the full amount paid. The boost ends the moment the first rating is saved. |
| Learner discount | `pricingService.js` + `Discount` | A rating issues a 2 to 5 percent discount for the learner's next booking. It applies to one session, then becomes `used`. |
| Discount stacking | `pricingService.js` | Only one learner discount applies per booking. If more than one is active, the highest percent is used. |
| Cancellation refund | `refundService.js` + `Payment` | Cancelling after confirmation refunds 50 percent of `amountPaid`. The teacher's payout for that session becomes 0. |
| Rating eligibility | `ratingController` | A rating is accepted only when the session belongs to the learner, the session is `completed` and `learnerAttended` is true. One rating per session, enforced by a unique index. |
| Privacy | `publicUser.js` | Every user-shaped response goes through one projection helper. Email, password hash and any contact field can never leave the server. |
| Discount validity | `Discount.expiresAt`, `DISCOUNT_VALID_DAYS` config | An issued discount stays active for 30 days and then becomes `expired`. Placeholder value, confirm before Task 8. |
| Price history | `Session.basePrice` | The price at booking time is copied onto the session, so editing a skill later never changes what a past session cost or refunded. |

**Rating percent mapping** (configurable in one file, confirm before Task 8):

| Score | Discount |
|-------|----------|
| 5 | 5 percent |
| 4 | 4 percent |
| 3 | 3 percent |
| 2 | 2 percent |
| 1 | 2 percent |

---

## UI theme

Charcoal black and off white, with one muted accent. No pure black, no pure white, no gradients, no second accent colour.

| Token | Hex | Role |
|-------|-----|------|
| `--charcoal` | `#1C1C1C` | Dark sections, navbar, footer, primary button fill, body text on off white |
| `--offwhite` | `#F5F3EE` | Page background, card surface, text on charcoal |
| `--accent` | `#2F6F62` (muted teal) | Primary action fill, active tab, price and rating highlights, focus ring, selected state |

**When to use which**

- Page background is `--offwhite`. Text on it is `--charcoal`.
- Navbar, footer, hero band and modal headers are `--charcoal` with `--offwhite` text.
- Cards sit on `--offwhite` with a thin `--charcoal` border at 12 percent opacity. No shadows beyond a soft one.
- `--accent` is for things you can act on or that carry a number: primary buttons, links, the price line, star fills, the "New teacher" badge.
- One accent per screen area. If a block already has an accent button, the secondary button is an outline in `--charcoal`.

**Rules**

1. Only these three colours are used. Borders, dividers and disabled states are `--charcoal` or `--offwhite` at reduced opacity, which are tints of the same two colours, not new colours.
2. Error text and destructive actions use `--charcoal` with a bold weight plus an icon, not a red. If a red becomes unavoidable, it is added to the palette deliberately and written here first.
3. Contrast check: `--offwhite` on `--charcoal` is about 15.5 to 1, `--accent` text on `--offwhite` is about 5.3 to 1. `--accent` on `--charcoal` is about 2.9 to 1, so on dark areas accent is used only as a fill or a badge with `--offwhite` text, never as small text.
4. Type: one sans family, two weights. Headings 600, body 400. Line length capped around 70 characters.
5. Radii: 8px on inputs and buttons, 12px on cards. Spacing on a 4px scale.

---

## Roadmap

- [ ] **Task 1: Scaffold the project**
  - Goal: client and server run locally, health route responds, environment files exist.
  - Files: root `README.md`, `.gitignore`, `.env.example`, `server/src/app.js`, `server/src/server.js`, `server/src/config/db.js`, `server/src/config/env.js`, `server/src/routes/index.js`, `client/` from Vite, `client/src/api/axios.js`, `client/src/styles/theme.css`, `tailwind.config.js`.
  - Test: `GET /api/health` returns 200 JSON, the React app loads with the charcoal and off white palette applied.

- [ ] **Task 2: Auth and session state**
  - Goal: register, login and logout work, JWT is stored and sent, protected pages redirect.
  - Files: `server/src/models/User.js`, `server/src/controllers/authController.js`, `server/src/routes/authRoutes.js`, `server/src/middleware/auth.js`, `server/src/middleware/error.js`, `server/src/utils/apiError.js`, `server/src/utils/asyncHandler.js`, `client/src/context/AuthContext.jsx`, `client/src/pages/Register.jsx`, `client/src/pages/Login.jsx`, `client/src/routes/ProtectedRoute.jsx`.
  - Test: register, log out, log in, reload the page and stay logged in. A wrong password shows an inline error.

- [ ] **Task 3: Skills profile**
  - Goal: a student can add, edit and remove the skills they teach, and the tags they want to learn.
  - Files: `server/src/models/Skill.js`, `server/src/controllers/skillController.js`, `server/src/routes/skillRoutes.js`, `client/src/pages/Profile.jsx`, `client/src/components/skills/SkillForm.jsx`, `client/src/components/skills/SkillCard.jsx`, `client/src/components/skills/SkillTag.jsx`.
  - Test: add two skills and three learn tags, refresh, they are still there. Another user cannot edit your skill.

- [ ] **Task 4: Search and matching**
  - Goal: search skills by name or category, and show a "matches you" list based on learn tags.
  - Files: `server/src/services/matchingService.js`, `server/src/controllers/skillController.js`, `client/src/pages/Search.jsx`, `client/src/components/skills/SkillCard.jsx`.
  - Test: searching `python` returns Python skills only. A learner whose tag is `figma` sees figma skills in the matches section.

- [ ] **Task 5: Teacher profile and session booking**
  - Goal: a teacher's public page shows skills, price, rating and reviews, and a learner can pick a slot to create a pending session.
  - Files: `server/src/models/Session.js`, `server/src/controllers/sessionController.js`, `server/src/routes/sessionRoutes.js`, `server/src/utils/publicUser.js`, `client/src/pages/TeacherProfile.jsx`, `client/src/pages/BookSession.jsx`, `client/src/components/sessions/SlotPicker.jsx`, `client/src/components/sessions/BookingPanel.jsx`.
  - Test: book a slot, the session appears in both dashboards as `pending_payment`. A user cannot book their own skill.

- [ ] **Task 6: Payments in test mode**
  - Goal: a pending session becomes confirmed only after a verified sandbox payment.
  - Files: `server/src/models/Payment.js`, `server/src/services/razorpayClient.js`, `server/src/controllers/paymentController.js`, `server/src/routes/paymentRoutes.js`, `client/src/components/payments/PriceBreakdown.jsx`, `client/src/components/payments/PayButton.jsx`, `client/src/pages/BookSession.jsx`.
  - Test: pay with a Razorpay test card, session shows `confirmed`. A tampered signature is rejected and the session stays `pending_payment`.

- [ ] **Task 7: Cancellation and refunds**
  - Goal: cancelling a confirmed session refunds 50 percent and records it.
  - Files: `server/src/services/refundService.js`, `server/src/controllers/sessionController.js`, `server/src/models/Payment.js`, `client/src/pages/SessionDetail.jsx`, `client/src/components/sessions/SessionCard.jsx`.
  - Test: cancel a confirmed session, `amountPaid` is 1000 paise for example and `refundAmount` becomes 500, payment status becomes `partially_refunded`. Cancelling a `pending_payment` session refunds nothing and just closes it.

- [ ] **Task 8: Ratings and discounts**
  - Goal: the learner can rate only an attended session, and the rating issues a working discount.
  - Files: `server/src/models/Rating.js`, `server/src/models/Discount.js`, `server/src/controllers/ratingController.js`, `server/src/controllers/discountController.js`, `server/src/services/pricingService.js`, `server/src/routes/ratingRoutes.js`, `client/src/components/ratings/RatingForm.jsx`, `client/src/components/ratings/RatingList.jsx`, `client/src/components/ratings/StarInput.jsx`, `client/src/pages/SessionDetail.jsx`.
  - Test: rating an unattended session returns 403. Rating an attended one updates the teacher average and creates an active discount. The next booking shows the reduced price and the discount becomes `used`.

- [ ] **Task 9: Commission and new teacher boost**
  - Goal: commission is charged on paid sessions, and is zero with a discounted price while a teacher has no ratings.
  - Files: `server/src/services/commissionService.js`, `server/src/services/pricingService.js`, `server/src/controllers/paymentController.js`, `client/src/components/skills/SkillCard.jsx`, `client/src/pages/TeacherProfile.jsx`.
  - Test: a new teacher's skill shows the boost price and the payment records `commissionRate: 0`. After the first rating, the same skill shows the normal price and the next payment records the standard commission.

- [ ] **Task 10: Privacy hardening**
  - Goal: no endpoint can leak an email, a hash or any contact detail, and every user response goes through one helper.
  - Files: `server/src/utils/publicUser.js`, all controllers, `server/src/middleware/error.js`, `client/src/pages/TeacherProfile.jsx`, `client/src/pages/SessionDetail.jsx`, `docs/business-rules.md`.
  - Test: open every page and check the network tab. No response contains an email, a phone number or `passwordHash`. A shared session link shows the session but not the other student's contact details.

- [ ] **Task 11: Polish and demo data**
  - Goal: the app looks finished on the theme, and a seed script creates a demo set that shows every rule.
  - Files: `server/src/seed.js`, `client/src/components/common/*`, `client/src/components/layout/*`, `client/src/pages/Home.jsx`, `README.md` screenshots section.
  - Test: seed, log in as the demo learner, book, pay with a test card, rate and book again with the discount. Screenshots added to the README.

---

## Out of scope for now

Keeping these out is what makes the project finishable in one semester.

- Real money, live payment keys or real payouts. Test mode only.
- Built-in video calling. A session happens on an external call, and the app only holds the schedule and the record.
- In-app chat or messaging between students. It would also weaken the privacy rule.
- Teacher identity verification, KYC or college email verification. Anyone can register.
- Ratings for learners, and public learner profiles.
- Notifications by email, SMS or push. The dashboard is the source of truth.
- Admin analytics, revenue charts and dispute handling. Commission is recorded on each payment instead.
- Mobile apps, multi-language support and accessibility beyond sensible keyboard and contrast basics.
- Refund percentages other than the fixed 50 percent, and partial session completion.
- Teacher-initiated cancellation is a gap in the stated rules, which only describe learner cancellation. Until decided in Task 7, treat it as a full refund and note the decision in `docs/business-rules.md`.

---

## Demo accounts

After running `npm run seed` in `server/`, these demo accounts are available (password for all: `password123`):

| Role | Email | Password |
|---|---|---|
| Demo learner | `rohan@college.edu` | `password123` |
| Rated teacher | `aarav@college.edu` | `password123` |
| Rated teacher | `priya@college.edu` | `password123` |
| New teacher (20% boost) | `kabir@college.edu` | `password123` |
| New teacher (20% boost) | `meera@college.edu` | `password123` |
| Dormant student | `diya@college.edu` | `password123` |

## Status

Planning stage. No code yet. This README is the spec: the roadmap tasks, the data models and the business rules table are what the code will be built against.
