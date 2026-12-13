# SkillXchange

### A peer-to-peer skill exchange platform for students

**Full project documentation**

| | |
|---|---|
| **Project title** | SkillXchange: peer-to-peer skill exchange platform for students |
| **Category** | Web application (full stack) |
| **Project type** | Multidisciplinary |
| **Technology stack** | MERN: MongoDB, Express, React, Node.js, with JWT auth and Razorpay in test mode |
| **Student name** | Anshika |
| **Institution** | ______________________________ |
| **Course / branch** | ______________________________ |
| **Semester** | Semester 6-7 (project team formation) |
| **Guide** | ______________________________ |
| **Academic year** | ______________________________ |

---

## 1. Abstract

Students already have skills worth paying for: one can teach Python, another can teach design. What they lack is a cheap, trusted way to trade those skills. Courses cost money students do not have, and a student offering to teach is hard to trust without a record of whether they are any good.

SkillXchange is a peer-to-peer skill exchange platform for students. A student lists the skills they can teach and the skills they want to learn, and the platform matches them with another student, who books an online session and pays in advance through a payment gateway in test mode. After the session, the learner gives a verified rating that only an attending student can give. Ratings build a teacher's reputation and earn the learner a discount on the next booking, while the platform keeps a small commission on each paid session. New teachers are shown at a discounted price and pay no commission until they earn their first rating. Teachers gain teaching experience for placements, and learners prepare for their goals for less.

**Keywords:** skill exchange, peer learning, MERN stack, verified ratings, online payments, student marketplace.

---

## 2. Problem statement and motivation

**The problem.** A student who wants to learn a skill has three options today, and all three are weak. Paid courses and coaching are expensive, and most students cannot afford them for every skill they want. Free content on the internet is cheap but has no accountability: there is no one to ask a question, no feedback on whether the learner is doing it right, and no schedule. Asking a senior or a classmate is the cheapest option of the three, but it depends on knowing the right person, and there is no way to judge in advance whether they can actually teach.

On the other side, a student who is genuinely good at something has no easy way to turn that into income or into evidence of teaching ability. Tutoring apps exist, but they are built for professional tutors, they take a large cut, and a first-time teacher with no reviews never gets a booking.

**Why it matters for students specifically.** Two things are scarce in student life: money to spend on learning, and credible experience to show at placement time. SkillXchange addresses both with the same transaction. The learner pays less than a course would cost. The teacher earns something and, more importantly, builds a record of sessions taught and ratings received, which is real material for a resume or an interview.

**The trust problem.** Any marketplace between strangers fails without trust, and students are an especially privacy-sensitive group. A student will not book a session with a stranger if doing so exposes their phone number or email. They also will not pay in advance unless the money is protected, and they will not trust a rating if anyone can write one. The design therefore rests on three decisions: payment is held through the platform and released on a verified transaction, ratings are accepted only from a learner who attended that specific session, and no personal contact detail is ever sent to another user.

**Motivation.** This project was chosen because it is a complete, finishable web application whose hard part is not the user interface but the set of business rules behind it: advance payment, cancellation and partial refund, commission, a discount that must be earned and then spent once, and a boost that must switch itself off at the right moment. Those rules are what make it a real engineering exercise rather than a CRUD application.

---

## 3. Objectives

1. Build a working web platform where a student can publish the skills they can teach and the skills they want to learn, and find another student who matches.
2. Let a learner book an online session with a teacher and confirm it only through an advance payment, so an unpaid booking never occupies a slot.
3. Implement a cancellation policy that refunds exactly 50 percent of the amount paid when a confirmed session is cancelled, and records the refund.
4. Allow a rating only from the learner who attended that session, one rating per session, and use those ratings to compute the teacher's average score.
5. Reward a rating with a discount of 2 to 5 percent on the learner's next booking, valid for 30 days and usable once.
6. Give a teacher with no ratings a boost: a discounted listing price and zero commission, which ends automatically when the first rating is saved.
7. Charge a configurable commission on every paid session and record the split between platform and teacher on each payment.
8. Guarantee privacy by design, so that no endpoint returns another user's email address, password hash or contact details.
9. Keep all money values as integers in paise so that refunds, commission and discounts never suffer rounding errors.
10. Deliver a documented, testable codebase built in eleven ordered tasks, with the business rules kept in one service layer rather than scattered through controllers.

---

## 4. Scope

### 4.1 In scope

- Registration and login with email and password, JWT-based sessions, hashed passwords.
- A profile that holds the skills a student can teach (with description, level, price and duration) and the skills they want to learn (as tags).
- Search by skill name or category, and a "matches you" list built from the learner's tags.
- A teacher's public page: skills, price, rating average, number of ratings and past comments.
- Slot selection and session creation in a `pending_payment` state.
- Advance payment through Razorpay in test mode, with server-side signature verification before a session becomes `confirmed`.
- Cancellation after confirmation with a 50 percent refund and a recorded refund amount.
- Attendance marking by the learner, which unlocks the rating form.
- Verified ratings, teacher average recalculation, and automatic issue of a discount.
- Discount application on the next booking, one discount per booking, marked used afterwards.
- Commission calculation per paid session, with zero commission while a teacher is still unrated.
- An admin configuration area for the platform settings that the rules depend on: commission rate, discount mapping, boost percentage and discount validity.
- A seed script that creates demo students, skills, sessions, payments and ratings so every rule can be demonstrated in a viva.

### 4.2 Out of scope

- Real money, live gateway keys, real payouts or a settlement account. Test mode only.
- Built-in video calling. A session happens on an external call; the app holds the schedule and the record.
- In-app chat or messaging between students. It would also weaken the privacy rule.
- Teacher identity verification, KYC or college email verification. Anyone can register.
- Ratings for learners, and public learner profiles.
- Email, SMS or push notifications. The dashboard is the source of truth.
- Revenue charts, dispute handling and a full admin analytics suite. Commission is recorded on each payment instead.
- Mobile applications, multi-language support, and accessibility beyond sensible keyboard and contrast basics.
- Refund percentages other than the fixed 50 percent, and partial session completion.

---

## 5. User roles and permissions

The system has two kinds of account, a student and an admin. A student holds both sides of the exchange at once: the same account can teach one skill and learn another. The learner and teacher views below are therefore two contexts of the same student role, not two separate registrations.

| Capability | Student as learner | Student as teacher | Admin |
|---|---|---|---|
| Register and log in | Yes | Yes | Created by seed or by another admin |
| Edit own profile and bio | Yes | Yes | Own profile only |
| Add skills to teach | Yes | Yes | No |
| Add skills to learn (tags) | Yes | Yes | No |
| Search and browse teachers | Yes | Yes | Yes, read only |
| View a teacher's public page | Yes | Yes | Yes |
| Book a session | Yes, on another student's skill | No, cannot book own skill | No |
| Pay for a session | Yes | No | No |
| Mark attendance | Yes, own session | No | No |
| Rate a teacher | Yes, own attended session, once | No, cannot rate self | No |
| See own sessions | Yes, as learner | Yes, as teacher | All sessions, read only |
| Cancel a session | Yes, own booking | Not implemented; treated as full refund if needed | No |
| Earn a discount | Yes | No | No |
| See own ratings received | No | Yes | Yes |
| Read another user's email or contact details | No | No | No |
| Change commission rate, discount mapping, boost percentage | No | No | Yes |
| See platform revenue figures | No | No | Yes, per payment records |
| Deactivate own skill listing | No | Yes | Yes |

Two permissions are enforced everywhere and are worth stating separately: **a student can never read another student's email address or contact details**, and **a student can never rate a teacher they did not attend a session with**. Both are checked on the server, not in the interface.

---

## 6. Modules

### 6.1 Authentication

Registration takes a name, an email and a password. The password is hashed with bcrypt before it is stored; the hash column is excluded from queries by default, so it can never reach a response by accident. Login returns a signed JWT, which the client stores and sends on every request through one axios instance. A middleware verifies the token, loads the user and attaches it to the request, so every protected route works from `req.user` and no controller parses a token itself.

The module also owns logout, the `401` path that clears the token on the client, and the "protected page" wrapper on the front end. There is no password reset flow in scope; a forgotten password is handled by an administrator resetting the account in the database during the demo.

### 6.2 Skill profile

A student's profile has two lists. The **teach list** holds real skill documents, each with a name, a slug used for search, a category, a description of what the session covers, a level, a base price in paise and a duration. The **learn list** is a set of plain tags such as `python` or `figma`, which is all the matching needs.

A student can add, edit, deactivate and remove their own skills and tags. Ownership is checked on the server for every write, so one student cannot edit another's listing. Deactivating a skill hides it from search without deleting it, which keeps past sessions and their prices intact.

### 6.3 Search and matching

Search runs over the skill name, the category and the slug. A query returns active skills only, with the teacher's rating average, rating count, and the price the learner would actually pay after the new teacher boost. The result is a list of teacher cards, not raw documents, because the price shown is a computed value.

The matching section is separate and cheaper: it takes the learner's learn tags and returns active skills whose name or category matches any of them, excluding the learner's own listings. Matching is deliberately simple overlap on normalised strings. A ranking model is not needed at campus scale, and a simple rule is easy to explain in a viva.

### 6.4 Session booking

A learner opens a teacher's page, picks a skill, picks a date and time from the teacher's available slots, and creates a session. The session is created with the status `pending_payment`, and it copies the teacher's base price and the boost flag onto itself at that moment. That copy matters: editing a skill later must not change what a past session cost or what was refunded on it.

The module also lists a student's sessions in both roles, shows a session detail page, and expires unpaid bookings so a slot is not held forever. A learner cannot book their own skill, and a session cannot be created in the past.

### 6.5 Payments in test mode

Payment is a two-step flow, and the second step is what makes it safe. The client asks the server to start a payment; the server computes the amount from the pricing service, creates a Razorpay order in test mode, stores a `Payment` row with status `created`, and returns the order id. The client opens the gateway with that order id. When the gateway reports success, the client sends the payment id and signature back to the server, and **the server verifies the signature itself** before marking the payment `paid` and the session `confirmed`.

Nothing is trusted from the client. An unverified or tampered signature leaves the session in `pending_payment`. This is the one place where a mistake would be expensive, so the check lives on the server and is covered by a test of its own. The gateway is used only through its test keys, read from environment variables; no key is committed to the repository.

### 6.6 Cancellation and refunds

A confirmed session can be cancelled by the learner. The rule is fixed: **50 percent of the amount paid is refunded** and the session closes. The refund is computed in paise from `amountPaid`, rounded once, written to the payment as `refundAmount` with the status `partially_refunded`, and copied to the session.

Cancelling a session that is still `pending_payment` refunds nothing, because nothing was paid; the session simply closes. Teacher-initiated cancellation is not part of the stated rules, so the module treats it as a full refund and records the decision in `docs/business-rules.md` rather than inventing a silent rule.

### 6.7 Ratings and discounts

A rating is accepted only when three conditions hold: the session belongs to the learner making the request, the session is `completed`, and the learner has marked attendance. A unique index on the session id enforces one rating per session at the database level, so even a repeated request cannot create a second one.

Saving a rating does three things in one operation: it stores the score and optional comment, it recalculates the teacher's average and count from the ratings collection rather than incrementing a running number, and it issues a discount to the learner. The discount percent comes from the score through a single mapping table, and it is valid for 30 days.

The discount is applied at the learner's next booking. Only one discount applies per booking; if more than one is active, the highest percent wins. The discount used is marked `used` with the session it was spent on, so it cannot be spent twice.

### 6.8 Commission and new teacher boost

Two rules interact here, and getting the order right is the point of the module.

**Commission** is a fixed percentage of the amount paid, configurable in one place and defaulting to 10 percent. It is computed at verification time and stored on the payment as `commissionRate`, `commissionAmount` and `teacherPayout`, so a revenue figure can be produced later without replaying the rules.

**The new teacher boost** applies while a teacher has no ratings at all. Two things change: the listed price is discounted by a configured percentage, and the commission rate is zero, so the teacher receives the full amount paid. The boost is derived, never stored as a flag on the user: it is simply `ratingCount === 0`. That is why it switches off by itself the moment the first rating is saved, with no background job and no risk of a stale flag.

The order of operations for one booking is: base price, then boost discount if the teacher is unrated, then the learner's earned discount, then commission on the final amount. Each step is a pure function in `pricingService.js` and `commissionService.js`, which is what makes the rules testable on their own.

### 6.9 Privacy and security

Privacy is a design rule, not a setting. Every user-shaped response is built by one projection helper, `publicUser.js`, which can only emit a fixed set of fields: id, name, bio, rating average, rating count and sessions taught. Email, password hash and any contact field cannot leave the server because there is no code path that puts them in a response.

On top of that projection: passwords are hashed and never selected by default, all input is validated before it reaches a controller, every error returns one JSON shape with no stack trace in production, rate limiting protects the auth routes, CORS is restricted to the client origin, secrets are read from environment variables only, and `.env` is git-ignored while `.env.example` holds placeholders.

### 6.10 Admin configuration

The admin role exists for one reason: the money rules are placeholders that a real deployment would tune, so they must live in one editable place rather than in code that has to be redeployed. The admin area manages the commission rate, the rating-to-discount mapping, the new teacher boost percentage and the discount validity in days, and shows the payments with their commission and payout split.

An admin can also deactivate a skill that breaks the rules. An admin cannot read a user's password hash or email through any admin screen, because the same projection helper is used everywhere.

---

## 7. System architecture

SkillXchange is a three-tier application. The React single page application is the only thing the browser runs. It talks to one Express API over JSON, and the API is the only component that talks to MongoDB or to the payment gateway. Business rules live in a service layer between the controllers and the models.

```mermaid
flowchart TB
  subgraph CLIENT["Client - React 18 + Vite"]
    C1["Auth"]
    C2["Skill profile"]
    C3["Search and match"]
    C4["Session booking"]
    C5["Ratings and discounts"]
  end
  subgraph API["API - Node.js + Express"]
    MW["Middleware: JWT auth, validation, error handler"]
    R1["/auth"]
    R2["/skills"]
    R3["/sessions"]
    R4["/payments"]
    R5["/ratings"]
    R6["/admin config"]
  end
  subgraph DATA["Data - MongoDB with Mongoose"]
    D1[("User")]
    D2[("Skill")]
    D3[("Session")]
    D4[("Payment")]
    D5[("Rating")]
    D6[("Discount")]
  end
  RZ["Razorpay test mode"]
  CLIENT -->|"HTTPS JSON"| MW
  MW --> R1
  MW --> R2
  MW --> R3
  MW --> R4
  MW --> R5
  MW --> R6
  R4 -->|"create order"| RZ
  RZ -->|"webhook and signature"| R4
  R1 --> D1
  R2 --> D2
  R3 --> D3
  R4 --> D4
  R5 --> D5
  R6 --> D6
```

**How to read it.** Everything enters through the middleware band, so authentication and validation cannot be skipped by adding a new route. The six route groups map one to one onto the six collections, with one deliberate exception: the admin config route owns the `Discount` collection because the discount rules are what an admin tunes. The client never calls Razorpay directly for anything that matters. It only opens the checkout window; the order is created by the API, and the API confirms a session only after it has verified the payment signature itself.

**Request path in one line.**

```
React page -> axios -> Express route -> middleware (auth, validation) -> controller -> service -> Mongoose model -> MongoDB
```

**Why the service layer exists.** Controllers read the request, call one service and send a response. Pricing, commission, refund and discount logic each live in their own file in `server/src/services/`. That is what allows a rule such as "50 percent refund" to be unit tested without an HTTP request, and it is the reason the money rules can be changed in one place.

---

## 8. Database design

MongoDB is used through Mongoose. Six collections cover the whole application. Two things are deliberately not collections: the commission is stored on each payment rather than in a ledger, and the new teacher boost is derived from the rating count rather than stored as a flag.

```mermaid
erDiagram
    USER ||--o{ SKILL : "teaches"
    USER ||--o{ SESSION : "books as learner"
    USER ||--o{ RATING : "receives as teacher"
    USER ||--o{ DISCOUNT : "earns as learner"
    SKILL ||--o{ SESSION : "is booked in"
    SESSION ||--o| PAYMENT : "is paid by"
    SESSION ||--o| RATING : "is rated in"
    RATING ||--o| DISCOUNT : "issues"
    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string bio
        string learnTags
        number ratingAvg
        number ratingCount
        number sessionsTaught
        date createdAt
    }
    SKILL {
        ObjectId _id PK
        ObjectId owner FK
        string name
        string slug
        string category
        string description
        string level
        number basePrice
        number durationMinutes
        boolean isActive
        date createdAt
    }
    SESSION {
        ObjectId _id PK
        ObjectId teacher FK
        ObjectId learner FK
        ObjectId skill FK
        date scheduledAt
        string status
        number basePrice
        boolean boostApplied
        ObjectId discountApplied FK
        number amountPaid
        boolean learnerAttended
        number refundAmount
    }
    PAYMENT {
        ObjectId _id PK
        ObjectId session FK
        ObjectId payer FK
        number amount
        string orderId
        string paymentId
        boolean signatureVerified
        string status
        number commissionRate
        number commissionAmount
        number teacherPayout
        number refundAmount
    }
    RATING {
        ObjectId _id PK
        ObjectId session FK
        ObjectId teacher FK
        ObjectId learner FK
        number score
        string comment
        date createdAt
    }
    DISCOUNT {
        ObjectId _id PK
        ObjectId user FK
        ObjectId fromRating FK
        number percent
        string status
        ObjectId usedOnSession FK
        date expiresAt
    }
```

### 8.1 User

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key. |
| `name` | String | Required, shown to other students. |
| `email` | String | Required, unique, lowercased. Never returned to another user. |
| `passwordHash` | String | bcrypt hash, `select: false` so it is not loaded unless asked for. |
| `bio` | String | Short self description, max 300 characters. |
| `learnTags` | [String] | What the student wants to learn, lowercased, used for matching. |
| `ratingAvg` | Number | Default 0, recalculated from the ratings collection. |
| `ratingCount` | Number | Default 0. `ratingCount === 0` is the new teacher condition. |
| `sessionsTaught` | Number | Default 0, incremented on a completed session. |
| `role` | String | `student` or `admin`. |
| `createdAt` | Date | Set automatically. |

### 8.2 Skill

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key. |
| `owner` | ObjectId | Ref `User`, the teacher. Indexed. |
| `name` | String | Required, for example `Python basics`. |
| `slug` | String | Normalised name, indexed for search. |
| `category` | String | For example `Programming`, `Design`. |
| `description` | String | What the session covers. |
| `level` | String | `beginner`, `intermediate` or `advanced`. |
| `basePrice` | Number | Paise, per session, set by the teacher. |
| `durationMinutes` | Number | Default 60. |
| `isActive` | Boolean | Default true. Inactive skills are hidden from search, never deleted. |
| `createdAt` | Date | Set automatically. |

### 8.3 Session

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key. |
| `teacher` | ObjectId | Ref `User`. Indexed. |
| `learner` | ObjectId | Ref `User`. Indexed. |
| `skill` | ObjectId | Ref `Skill`. |
| `scheduledAt` | Date | Date and time of the session. |
| `durationMinutes` | Number | Copied from the skill at booking time. |
| `status` | String | `pending_payment`, `confirmed`, `completed`, `cancelled_by_learner`, `cancelled_by_teacher`, `expired`. |
| `basePrice` | Number | The teacher's price at booking time, copied so later edits do not rewrite history. |
| `boostApplied` | Boolean | Whether the new teacher boost was on when the session was booked. |
| `discountApplied` | ObjectId | Ref `Discount`, nullable. |
| `amountPaid` | Number | Paise, what the learner actually paid after boost and discount. |
| `learnerAttended` | Boolean | Default false. Required before a rating is accepted. |
| `teacherAttended` | Boolean | Default false. Recorded, not used in a rule yet. |
| `cancelledAt` | Date | Set when the learner cancels. |
| `refundAmount` | Number | Paise, 50 percent of `amountPaid` on a confirmed cancellation. |
| `createdAt` | Date | Set automatically. |

### 8.4 Payment

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key. |
| `session` | ObjectId | Ref `Session`, unique, one payment per session. |
| `payer` | ObjectId | Ref `User`, the learner. |
| `amount` | Number | Paise, the amount charged. |
| `currency` | String | `INR`. |
| `gateway` | String | `razorpay`. |
| `mode` | String | `test`, recorded so a test payment can never be mistaken for a real one. |
| `orderId` | String | Gateway order id. |
| `paymentId` | String | Gateway payment id, set after verification. |
| `signatureVerified` | Boolean | Default false. Must be true before a session is confirmed. |
| `status` | String | `created`, `paid`, `refunded`, `partially_refunded`, `failed`. |
| `commissionRate` | Number | Percentage applied. Zero while the teacher is unrated. |
| `commissionAmount` | Number | Paise, the platform's share. |
| `teacherPayout` | Number | Paise, amount minus commission. |
| `refundAmount` | Number | Paise, set on cancellation. |
| `createdAt` | Date | Set automatically. |

### 8.5 Rating

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key. |
| `session` | ObjectId | Ref `Session`, **unique index**, which enforces one rating per session. |
| `teacher` | ObjectId | Ref `User`. |
| `learner` | ObjectId | Ref `User`. |
| `score` | Number | Integer, 1 to 5. |
| `comment` | String | Optional, max 500 characters. |
| `createdAt` | Date | Set automatically. |

### 8.6 Discount

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key. |
| `user` | ObjectId | Ref `User`, the learner who earned it. Indexed with `status`. |
| `fromRating` | ObjectId | Ref `Rating`, the rating that issued it. |
| `percent` | Number | 2 to 5, taken from the score mapping. |
| `status` | String | `active`, `used` or `expired`. |
| `usedOnSession` | ObjectId | Ref `Session`, nullable. |
| `expiresAt` | Date | 30 days from issue. |
| `createdAt` | Date | Set automatically. |

### 8.7 Relationships and the decisions behind them

- A **User** has many **Skills** to teach, and one `learnTags` list of skills to learn.
- A **Skill** belongs to one teacher. A teacher can list several skills.
- A **Session** joins one teacher, one learner and one skill, and has at most one **Payment**.
- A **Rating** belongs to exactly one **Session**, and carries that session's teacher and learner so a rating can be queried without a second lookup.
- A **Discount** comes from one **Rating**, belongs to the learner, and can be spent on one later **Session**.
- Deactivating or deleting a **Skill** never touches past **Sessions**, because the price and duration are copied onto the session at booking time.
- **Commission is not a collection.** The rate is configuration and the amount is stored on each payment. A separate ledger is only worth adding if a revenue dashboard is built later, which is out of scope.

---

## 9. User flow: booking to rating

The diagram shows the path from finding a teacher to spending the discount on the next booking, with the two special rules as side notes.

```mermaid
flowchart TD
  S1["1 Find a teacher"] --> S2["2 Open the teacher profile"]
  S2 --> S3["3 Book a slot"]
  S3 --> S4["4 Pay in advance, Razorpay test mode"]
  S4 --> S5["5 Session confirmed"]
  S5 --> S6{"Cancelled after confirmation?"}
  S6 -->|"Yes"| S7["6 Refund 50 percent, session closed"]
  S6 -->|"No"| S8["7 Session happens online"]
  S8 --> S9["8 Learner marks it attended"]
  S9 --> S10["9 Rate the teacher, 1 to 5"]
  S10 --> S11["10 Discount 2 to 5 percent, valid 30 days"]
  S11 --> S12["11 Next booking, discount applied"]
  S12 -.-> S13["After the discount is used, the cycle starts again at step 1"]
  S2 -.-> NB["New teacher boost: discounted price, 0 percent commission until first rating"]
  S5 -.-> CM["Commission on every paid session, default 10 percent"]
```

### 9.1 Numbered walkthrough

1. **Find a teacher.** The learner searches for a skill or opens the "matches you" list built from their learn tags. Results show the teacher's rating, the number of ratings, and the price they would actually pay.
2. **Open the teacher profile.** Skills, price, rating average, and past ratings with comments. If the teacher has no ratings yet, the page shows the new teacher boost: a discounted price and a note that the teacher keeps the whole amount.
3. **Book a slot.** The learner picks a date and time. A session is created as `pending_payment`, with the price and boost flag copied onto it. The slot is held for a limited time.
4. **Pay in advance.** The API creates a Razorpay order in test mode and returns the order id. The learner pays with a test card. The session becomes `confirmed` only after the API verifies the payment signature itself.
5. **Session confirmed.** Both dashboards show the confirmed session. The payment records the commission split: the platform's share and the teacher's payout. For an unrated teacher the commission rate is zero and the payout is the full amount.
6. **Cancellation, if it happens.** Cancelling a confirmed session refunds 50 percent of the amount paid, records the refund on the payment, closes the session, and removes the teacher's payout for it. Cancelling before payment refunds nothing because nothing was paid.
7. **The session happens.** Teaching happens on an external call; the app holds the schedule and the record. Afterwards the learner marks the session attended.
8. **Attendance unlocks the rating.** The rating form appears only after attendance is marked, and only for the learner of that session. One rating per session, enforced by a unique index.
9. **Rate the teacher.** A score from 1 to 5 and an optional comment. Saving it recalculates the teacher's average from the ratings collection and ends the new teacher boost if this was the first rating.
10. **A discount is issued.** The score maps to a discount of 2 to 5 percent, valid for 30 days, active until it is spent.
11. **The next booking spends it.** At the next payment the highest active discount is applied, shown in the price breakdown, and marked `used` with the session it was spent on.

---

## 10. Business rules

All money is stored in paise as integers. Percentages are stored as numbers and rounded once, when the amount is calculated. The numbers marked as placeholders are configuration values, not constants in code.

| Rule | Where it lives | What it does |
|---|---|---|
| Advance payment | `paymentController` and `Payment` | A session stays `pending_payment` until the gateway payment is verified. Unpaid sessions expire and free the slot. |
| Commission | `commissionService.js`, `COMMISSION_RATE` config | A fixed percent of the session amount is kept by the platform on every paid session. Placeholder default: 10 percent. |
| New teacher boost | `pricingService.js` and `commissionService.js` | While `ratingCount === 0` the skill shows a discounted price and commission is 0, so the teacher receives the full amount paid. The boost ends the moment the first rating is saved, because it is derived from the rating count rather than stored as a flag. |
| Learner discount | `pricingService.js` and `Discount` | A rating issues a 2 to 5 percent discount for the learner's next booking. It applies to one session, then becomes `used`. Placeholder validity: 30 days. |
| Discount stacking | `pricingService.js` | Only one learner discount applies per booking. If more than one is active, the highest percent is used. |
| Cancellation refund | `refundService.js` and `Payment` | Cancelling after confirmation refunds 50 percent of `amountPaid`. The teacher's payout for that session becomes 0. |
| Rating eligibility | `ratingController` | A rating is accepted only when the session belongs to the learner, the session is `completed` and `learnerAttended` is true. One rating per session, enforced by a unique index. |
| Privacy | `publicUser.js` | Every user-shaped response goes through one projection helper. Email, password hash and any contact field can never leave the server. |
| Price history | `Session.basePrice` | The price at booking time is copied onto the session, so editing a skill later never changes what a past session cost or refunded. |

### 10.1 Rating to discount mapping

Placeholder mapping, configurable in one file and confirmed before the ratings module is built:

| Score | Discount |
|---|---|
| 5 | 5 percent |
| 4 | 4 percent |
| 3 | 3 percent |
| 2 | 2 percent |
| 1 | 2 percent |

### 10.2 Worked example

A teacher lists a skill at Rs 200 (20000 paise) and has no ratings yet. A learner holds a 4 percent discount from an earlier rating.

| Step | Calculation | Result |
|---|---|---|
| Base price | 20000 paise | 20000 |
| New teacher boost, 20 percent placeholder | 20000 minus 4000 | 16000 |
| Learner discount, 4 percent | 16000 minus 640 | 15360 |
| Amount paid | | **Rs 153.60** |
| Commission, 0 percent because the teacher is unrated | 0 | 0 |
| Teacher payout | 15360 minus 0 | **Rs 153.60** |

Now suppose the learner cancels after confirmation: the refund is 50 percent of 15360, which is 7680 paise, or Rs 76.80, and the teacher payout for that session becomes 0. After the teacher receives a first rating, the same booking would charge the standard 10 percent commission and the boost would no longer apply.

---

## 11. Technology stack

| Layer | Choice | Why it was chosen |
|---|---|---|
| Frontend framework | React 18 with Vite | Component structure suits a page-per-flow application, and Vite gives a fast dev server with almost no configuration. |
| Styling | Tailwind CSS with the palette as CSS variables | A two-colour theme is easiest to enforce through tokens; a utility layer keeps the interface consistent without a separate stylesheet per page. |
| HTTP client | Axios | One instance holds the base URL and the JWT header, and one interceptor handles a `401`. |
| Routing | React Router | Protected routes and nested session pages are straightforward, and the pattern is widely documented. |
| Backend | Node.js with Express | The same language on both sides, a small surface for a reviewer to read, and a routing style that maps cleanly onto the six route groups. |
| Database | MongoDB with Mongoose | Skills and sessions are naturally document shaped, the schema is small, and Mongoose validators and indexes cover what the app needs without migrations. |
| Authentication | JWT with bcrypt | Stateless auth means no session store, and bcrypt is the standard for password hashing. |
| Payments | Razorpay in test mode | A documented sandbox with test cards and a server-side signature check, which is the part the project needs to demonstrate. |
| Money handling | Integers in paise | Floating point rupees break refunds and commission; integers remove the class of bug entirely. |
| Validation | A request validation middleware | Keeps malformed input out of controllers and gives one error shape for the whole API. |
| Diagrams | Mermaid in Markdown | Diagrams live next to the text in the repository and render on GitHub, so they cannot go stale as separate image files. |
| Version control | Git and GitHub | Task-by-task commits make the eleven-step build visible in the history. |

**A note on payments.** Payments run in test mode only. The application uses Razorpay sandbox keys, test cards and test UPI handles. No real money moves, no live key is committed, and no real payout account is connected. All keys are read from environment variables, and `.env.example` holds placeholders only.

---

## 12. Implementation plan

The build is split into eleven tasks. Each task ends in something that runs and can be tested on its own, so progress is visible and a broken week does not block the next one.

- [ ] **Task 1: Scaffold the project.** Client and server run locally, health route responds, environment files exist. Deliverable: a running skeleton with the theme tokens applied.
- [ ] **Task 2: Auth and session state.** Register, login and logout work, the JWT is stored and sent, protected pages redirect. Deliverable: a logged-in dashboard.
- [ ] **Task 3: Skills profile.** A student can add, edit and remove skills to teach and tags to learn. Deliverable: a working profile page.
- [ ] **Task 4: Search and matching.** Search by name or category, plus a "matches you" list from learn tags. Deliverable: a search page returning teacher cards with computed prices.
- [ ] **Task 5: Teacher profile and session booking.** Public teacher page, slot picker, and sessions created as `pending_payment`. Deliverable: a bookable session in both dashboards.
- [ ] **Task 6: Payments in test mode.** A pending session becomes confirmed only after a verified sandbox payment. Deliverable: an end-to-end test payment with server-side signature verification.
- [ ] **Task 7: Cancellation and refunds.** Cancelling a confirmed session refunds 50 percent and records it. Deliverable: a refund visible on the payment record.
- [ ] **Task 8: Ratings and discounts.** Rating only an attended session, teacher average recalculated, discount issued and spent once. Deliverable: a rating that produces a working discount.
- [ ] **Task 9: Commission and new teacher boost.** Commission on paid sessions, zero commission and a discounted price while a teacher is unrated. Deliverable: two payments showing the boost on and off.
- [ ] **Task 10: Privacy hardening.** No endpoint can leak an email, a hash or a contact detail; every user response goes through one helper. Deliverable: a clean network-tab audit of every page.
- [ ] **Task 11: Polish and demo data.** The app looks finished on the theme, and a seed script creates a demo set that shows every rule. Deliverable: a repeatable demo script and README screenshots.

### 12.1 Suggested week-by-week timeline

Assumes one semester of about fifteen working weeks and roughly 8 to 10 hours a week per team member. Tasks 1 to 6 are the backbone and should not be skipped; Tasks 7 to 11 are the rules that make the project distinctive.

| Week | Work | Milestone |
|---|---|---|
| 1 | Requirement freeze, business rules table, data model draft, repository and project board | Rules and schema agreed |
| 2 | Task 1: scaffold, theme tokens, health route, environment files | Skeleton running locally |
| 3 | Task 2: auth, JWT, protected routes | A user can register and log in |
| 4 | Task 3: skills profile, teach list and learn tags | Profile is real data |
| 5 | Task 4: search and matching | A learner can find a teacher |
| 6 | Task 5: teacher page, slots, session creation | A session exists in `pending_payment` |
| 7 | Task 6: Razorpay test mode, order creation, signature verification | First confirmed paid session |
| 8 | Task 7: cancellation and 50 percent refund | Refund recorded correctly |
| 9 | Task 8 part one: attendance and verified rating, teacher average | Rating flow working |
| 10 | Task 8 part two: discount issue, application, expiry | Discount earned and spent once |
| 11 | Task 9: commission and new teacher boost | Both money paths demonstrated |
| 12 | Task 10: privacy audit, error shapes, rate limiting | No leak on any endpoint |
| 13 | Task 11: polish, empty states, seed script, screenshots | Demo data ready |
| 14 | Testing pass, bug fixing, report writing | Test results recorded |
| 15 | Final demo, viva preparation, submission | Project submitted |

---

## 13. Testing approach

Testing is organised by module. The rule-based modules carry unit tests on the service functions, because that is where a wrong number costs money. The flows carry API tests. The interface is checked by hand against a short script so a demo cannot fail on a step nobody rehearsed.

| Module | Cases worth testing |
|---|---|
| Authentication | Register with a duplicate email is rejected. Login with a wrong password returns a generic error, not "user not found". A request with no token gets `401`. An expired token gets `401` and the client clears it. The password hash never appears in any response. |
| Skill profile | A student can create, edit and deactivate their own skill. Editing another student's skill returns `403`. A deactivated skill disappears from search but past sessions still show it. A price of zero or a negative price is rejected. |
| Search and matching | Searching a skill name returns matching active skills only. A learner's own skills are excluded from their matches. Matching is case insensitive. A search with no results returns an empty list, not an error. |
| Session booking | A session is created as `pending_payment` with the price copied onto it. Booking your own skill is rejected. Booking a past time is rejected. Editing the skill's price afterwards does not change the existing session's price. An unpaid session expires and frees the slot. |
| Payments in test mode | A successful test payment marks the session `confirmed` and the payment `paid`. A tampered signature is rejected and the session stays `pending_payment`. A repeated verification of the same payment does not confirm twice. The commission split on the payment adds up to the amount paid. |
| Cancellation and refunds | Cancelling a confirmed session sets `refundAmount` to exactly half of `amountPaid`, status `partially_refunded`, and the teacher payout to 0. Cancelling a `pending_payment` session refunds nothing. Cancelling twice is rejected. Another student cannot cancel someone else's session. |
| Ratings and discounts | Rating an unattended session returns `403`. Rating a session twice is rejected by the unique index, not just by the controller. Rating another learner's session returns `403`. The teacher average recalculates correctly after a second rating. A 5 score issues a 5 percent discount with a 30 day expiry. A used discount cannot be used again. Only the highest active discount applies to a booking. |
| Commission and boost | An unrated teacher's skill shows the boosted price and a payment records `commissionRate: 0` with payout equal to the amount. After the first rating the same skill shows the normal price and the next payment records the standard commission. A refunded session leaves no payout. |
| Privacy and security | Every page's network responses are checked for an email, a phone number or `passwordHash`. A shared session link shows the session without the other student's contact details. Error responses carry no stack trace in production mode. Rate limiting blocks repeated failed logins. `.env` is not in the repository. |
| Admin configuration | Only an admin can change the commission rate, the discount mapping and the boost percentage. A change takes effect on the next booking, not on past payments. A non-admin request returns `403`. |
| End-to-end demo script | Seed the database, log in as the demo learner, search, book, pay with a test card, mark attendance, rate, then book again and see the discount applied. This is the sequence rehearsed for the viva. |

**How the testing is done.** Service functions are tested with plain unit tests and fixed inputs, including the worked example in section 10.2 so the numbers in this document are the numbers the code produces. API routes are tested with request-level tests that check status codes and response shapes. The unique index on `Rating.session` is tested by attempting a duplicate insert directly, because a controller check alone would not prove the database enforces it.

---

## 14. Expected outcome and future scope

### 14.1 Expected outcome

At the end of the semester the project delivers a working web application where a student can register, publish skills, be found by another student, take a paid online session, and build a rating record; and where a learner can book, pay in test mode, cancel with a correct partial refund, rate only after attending, and carry a discount into the next booking. Every money rule is computed in one service layer, covered by tests, and visible on the payment record. The repository contains the code, the eleven-task history, the README with the diagrams, this documentation, and a seed script that reproduces the full demo in one command.

Beyond the software, the outcome includes a written record of the business rules and the reasoning behind them, which is what a reviewer or an interviewer is most likely to ask about.

### 14.2 Future scope

- **Real payments and payouts.** Move from sandbox to a live gateway with a settlement account and a proper reconciliation report. This needs a legal and tax setup, which is why it is out of scope now.
- **Built-in video sessions.** An embedded call with the schedule and the room in one place, removing the need for an external link.
- **Reputation beyond a score.** Weight ratings by recency, show a rating distribution, and add a response from the teacher so a low rating has context.
- **Skill verification.** A short assessment or a college email domain check before a student can teach a skill, which would raise trust without adding a full KYC process.
- **Recommendations.** Replace tag overlap with a ranked match that uses past bookings and ratings once there is enough data to learn from.
- **Notifications.** Email or push reminders before a session and on a rating, which would cut no-shows.
- **Admin analytics.** Revenue over time, refund rate, popular skills and teacher retention, built on the commission data already stored on each payment.
- **Dispute handling.** A recorded path for "the session did not happen" claims, which today would be handled outside the app.
- **Accessibility and mobile.** A full accessibility audit and a responsive layout tested on small screens, then a mobile application if usage justifies it.

---

## 15. References

1. MongoDB documentation, data modelling and indexes. https://www.mongodb.com/docs/
2. Mongoose documentation, schemas, validation and middleware. https://mongoosejs.com/docs/
3. Express documentation, routing and middleware. https://expressjs.com/
4. React documentation, components, hooks and state. https://react.dev/
5. Vite documentation, project setup and build. https://vitejs.dev/
6. Tailwind CSS documentation, design tokens and theming. https://tailwindcss.com/docs
7. Razorpay developer documentation, orders, checkout and webhook signature verification. https://razorpay.com/docs/
8. JSON Web Token introduction. https://jwt.io/introduction
9. bcrypt password hashing, Node.js implementation. https://www.npmjs.com/package/bcrypt
10. Mermaid documentation, flowchart and entity relationship syntax. https://mermaid.js.org/

---

## 16. Acknowledgements

I thank my project guide and the department faculty for their guidance through the planning and review stages of this project, and my team members for their work on the review and testing of the business rules. I also acknowledge the open source community behind the tools listed above, on which this project is built.

---

*Status: planning stage. The README in the repository is the specification; this document expands it into the design, rules, plan and test approach that the code will be built against.*
