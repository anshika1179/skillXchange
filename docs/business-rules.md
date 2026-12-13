# SkillXchange Business Rules

Plain-language reference of every rule, number, and design decision in the codebase.

## 1. Money & Units
- All monetary amounts are stored and computed as **integer paise** (1 rupee = 100 paise).
- Conversion to rupees (`₹`) happens only in the client (`client/src/utils/money.js`).
- Percentages are rounded once per step using `Math.round`.

## 2. Pricing, New Teacher Boost & Learner Discounts
- **New teacher boost:** `20%` (`NEW_TEACHER_BOOST_PERCENT` in `server/src/config/settings.js`, applied in `server/src/services/pricingService.js`).
  - Applies automatically whenever `teacher.ratingCount === 0` (derived, never stored as a flag).
- **Rating reward (learner discount):** Rating a completed, attended session issues one discount valid for `30` days (`DISCOUNT_VALID_DAYS` in `server/src/config/settings.js`):
  - 5 stars → `5%`
  - 4 stars → `4%`
  - 3 stars → `3%`
  - 2 stars → `2%`
  - 1 star → `2%`
- **Order of operations:** `basePrice` → subtract new teacher boost (if unrated) → subtract highest active learner discount → final amount.
- **One discount per booking:** Only the highest active non-expired discount is applied (`bestActiveDiscount` in `pricingService.js`), stored on the session (`appliedDiscountId`), and marked `used` once payment is verified.

## 3. Commission Split
- **Standard commission:** `10%` (`COMMISSION_RATE` in `server/src/config/settings.js`, computed in `server/src/services/commissionService.js`).
- **New teacher exemption:** `0%` commission while `teacher.ratingCount === 0`.
- **Invariant:** `commissionAmount + teacherPayout === amountPaid` on every paid payment.
- *Note:* Splitting commission into platform fee (`PLATFORM_FEE_PERCENT = 100`) and reserve, along with the admin settings panel and audit trail, arrives in Task 12.

## 4. Cancellation & Refunds
- **Learner cancellation of a `confirmed` session:** `50%` refund of `amountPaid` (`refundForCancellation` in `server/src/services/refundService.js`), payment status becomes `partially_refunded`, `teacherPayout` becomes `0`.
- **Teacher cancellation of a `confirmed` session (documented gap decision):** `100%` full refund of `amountPaid`, payment status becomes `refunded`, `teacherPayout` becomes `0`.
- **Cancellation of a `pending_payment` session:** Free, `0` refund, no payment record touched.
- On any cancellation, `slotHeld` is cleared to `null` so the slot becomes available again.

## 5. Slot Holding & Expiry
- Slots are 60 minutes from `09:00` to `21:00` in `Asia/Kolkata` (`SLOT_TIMEZONE` in `server/src/config/env.js`, `server/src/utils/time.js`).
- A `pending_payment` session holds its slot (`slotHeld: true` with a unique partial index on `{ teacher, scheduledAt }`) for `30` minutes (`UNPAID_SESSION_TTL_MINUTES`).
- Expired unpaid sessions are swept lazily by `expireStaleSessions()` in `server/src/controllers/sessionController.js`, setting `status: 'expired'` and `slotHeld: null`.

## 6. Verified Ratings
- Only the learner of a `completed` session with `learnerAttended: true` can rate (`server/src/controllers/ratingController.js`).
- One rating per session is enforced by a unique index on `Rating.session`.
- Teacher `ratingAvg` and `ratingCount` are recalculated via MongoDB aggregation on every new rating.

## 7. Authentication & Privacy
- **Stateless logout:** `POST /api/auth/logout` returns `{ ok: true }`; the client deletes `sx_token` from `localStorage` and clears `AuthContext` (no server token blocklist).
- **Privacy by design:** Every user object leaving the server passes through `server/src/utils/publicUser.js`. Public responses include only `id, name, bio, ratingAvg, ratingCount, sessionsTaught`. `email` is returned only to the account owner via `publicUser.self`. `passwordHash` is never returned.
- **Rate limiting & errors:** `/api/auth/login` and `/api/auth/register` are rate-limited to `10` requests per `15` minutes per IP (`429 RATE_LIMITED`). `server/src/middleware/error.js` never exposes stack traces in responses.
