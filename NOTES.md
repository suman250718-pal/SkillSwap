# SkillSwap – Engineering & Submission Notes

## Completed Features

### Core Architecture & Persistence
- **Single Rules Layer (`js/rules.js`)**: All mutations to bookings, slots, offers, ratings, and ledger entries flow exclusively through `SkillSwap.Rules`. Every rule function returns `{ ok, message, data }` and re-validates using `Date.now()` at click time.
- **Ledger-Derived Balances**: Member balances are never stored as mutable fields; `getMemberBalance` always computes `10 + sum(member ledger amounts)`.
- **Persistence (`js/store.js`)**: State is persisted under `localStorage` key `skillswap_v1` with `try/catch` protection and an in-memory fallback. Includes a **Reset Demo** button with confirmation.

### Five Required Modules
1. **Skill Marketplace**: 14 seeded offers across 6 categories (`Programming`, `Languages`, `Music`, `Design`, `Academics`, `Creative Arts`), all 3 levels (`Beginner`, `Intermediate`, `Advanced`), durations (`30`/`60` min), costs (`1–5` credits), and seeded ratings (plus `"New"` for unrated offers and `"Fully Booked"` handling). Live combined search (title/mentor), category filter, level filter, sort (`cost_asc`, `cost_desc`, `rating_desc`), Clear filters, and empty state. Own offers keep booking buttons clickable with a `"Your offer"` tag so self-booking rejection can be demonstrated.
2. **Credit Wallet**: Current balance, starting credits, net ledger sum, live reconciliation banner (`Balance X = 10 starting + (Y) ledger ✓`), and chronological running-balance ledger table with empty state.
3. **Session Booking**: Slot picker modal listing Free, Taken, and Past slots; enforces all 5 booking checks in exact order (self-booking → slot taken/past → 3 active bookings max → interval time overlap `startA < endB && startB < endA` → sufficient credits). Shows booking confirmation modal with unique `SS-YYYYMMDD-XXXX` ID.
4. **My Sessions**: Learner session list with status badges (`Booked`, `Completed`, `Cancelled`), cancellation confirm dialog previewing the exact 2-hour refund (`100%` if `>= 2h`, `Math.floor(cost * 0.5)` if `< 2h`, including `0` refunds), slot release on cancel, and one-time `1–5` star rating for completed sessions.
5. **Mentor Desk**: Offer creation form with field-level validation (title 3–60 chars, category, level, 30/60 duration, integer cost 1–5, >= 1 future slot within 7 days, no duplicate slots), mentor's published offers list, bookings table sorted earliest-first with `"Mark Completed"` (enforcing `status === Booked` and `now >= slot.startTime`, crediting mentor only at completion), and collapsible **Demo Tools – for testing only** panel.

### Optional Enhancements Implemented
- **CSV Ledger Export**: Downloadable CSV of the active member's ledger with running balances.
- **Dark Mode Toggle**: Persisted theme toggle (`skillswap_theme_v1`) with high-contrast tokens.
- **Category Recommendations**: Marketplace strip suggesting open offers matching categories the member previously booked.
- **Mentor Leaderboard**: Ranks mentors by completed sessions and average ratings.

### Self-Test Suite (`tests.html`)
- Implements all 15 required test scenarios in an isolated in-memory state against `js/rules.js`, verifying credit reconciliation (`balance === 10 + sum(ledger)`) for all 5 members after every scenario.

## AI Tools Used
- Built with **Antigravity** (AI coding assistant powered by Google DeepMind).

## Assumptions & Choices Made
1. **Roll Number**: `Roll No: 2601030065` is displayed clearly in the header, Marketplace hero, and footer.
2. **Seed Data Layout**: `Aarav` (`m1`) starts with 10 credits and 0 active bookings so the default landing member can immediately demonstrate booking a 3-credit session (`10 → 7`), hitting the 3-booking cap, and testing insufficient credits. `Meera`, `Rohan`, `Ishita`, and `Kabir` hold seeded bookings (including one Completed+Rated session and one Fully Booked offer `off-14`) with matching ledger entries so every member reconciles from load.
3. **Clickable Mentor Completion & Taken Slots**: For `Booked` sessions in Mentor Desk before start time, `"Mark Completed"` stays clickable so clicking it demonstrates the `"Session has not started yet."` rule error; similarly, taken slots inside an open offer's slot modal stay clickable to demonstrate the `"This slot is unavailable"` rule error, while offers with 0 open slots disable the card's booking button and display `"Fully Booked"`.
4. **Booking ID Format**: Uses `SS-YYYYMMDD-XXXX` (4-character alphanumeric suffix from an unambiguous character set) and verifies uniqueness against `state.bookings`.

## Known Issues / Limitations
- Client-side `localStorage` is per-browser/origin; opening the app in an incognito window starts fresh from seed data (ideal for clean demos).
- Clock-dependent rules rely on the user's device clock (`Date.now()`).
