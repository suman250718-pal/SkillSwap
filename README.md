# SkillSwap – Peer Skill Exchange & Time-Credit Platform

SkillSwap is a zero-dependency, static front-end web application where students teach what they know, learn what they need, and pay each other in time credits instead of money.

## Project Structure

- `index.html` — Main single-page application (Marketplace, Wallet, My Sessions, Mentor Desk, Booking & Confirm Modals)
- `css/styles.css` — Mobile-first responsive styling with light & dark mode support
- `js/seed.js` — Deterministic demo seed data (5 members, 14 offers across 6 categories, seeded bookings & ledger)
- `js/store.js` — Versioned `localStorage` persistence (`skillswap_v1`) wrapped in `try/catch` with in-memory fallback
- `js/rules.js` — Single source of truth for all business rules (booking, 2-hour cancellation refunds, mentor completion, rating, offer validation, ledger reconciliation)
- `js/ui.js` — Pure DOM rendering and toast notifications
- `js/app.js` — Event wiring, modal management, CSV export, and Demo Tools
- `tests.html` — Automated 15-scenario self-test suite running against `js/rules.js` in an isolated state

## Running Locally

Because SkillSwap uses plain HTML, CSS, and `<script defer>` JavaScript (no ES modules, no build step, no backend):

1. **Direct file open**: Double-click `index.html` (or open it in Chrome/Safari/Firefox).
2. **Or via a local static server** (optional):
   ```bash
   python3 -m http.server 8080
   ```
   Then visit `http://localhost:8080`.
3. **Run the self-test suite**: Open `tests.html` in your browser (or click **Open Self-Test Suite** in the app footer).

- Roll Number displayed in header, Marketplace hero, and footer: `2601030065`.

## Deploying as Static Files

### Netlify (Drag & Drop)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag the entire `SkillSwap` project folder into the upload area.
3. Netlify immediately publishes a public HTTPS URL without any build command or sign-in.

### Vercel
1. Install Vercel CLI (`npm i -g vercel`) or import the Git repository in the Vercel dashboard.
2. Choose **Other / Static** (no build command, output directory `.`).
3. Run `vercel --prod` from the `SkillSwap` folder.

### GitHub Pages
1. Push the folder to a GitHub repository.
2. Open **Settings → Pages**, select the `main` branch and `/ (root)` folder, and save.
