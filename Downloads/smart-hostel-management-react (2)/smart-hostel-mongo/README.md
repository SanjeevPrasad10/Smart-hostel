# Smart Hostel Management System — React + MongoDB + Dynamic Config

This is the latest version of the project: MongoDB backend, React frontend,
and the previously-hardcoded parts of the app (complaint categories,
laundry machine count/time slots) are now stored in the database and
editable by an admin through the UI — no code changes needed to add a new
complaint category or change how many washing machines the hostel has.

> ⚠️ **Testing note:** I could not run a live MongoDB instance in the
> sandbox I built this in (no network access to download the MongoDB
> binary there — confirmed by trying `mongodb-memory-server`, which failed
> with a blocked download, not a code error). The **backend logic** was
> reviewed carefully and every file loads without errors. The **React
> frontend** WAS fully built and tested — `npm run build` and `npm run
> lint` both pass cleanly with zero errors. You'll be the first to run the
> full stack together end-to-end — test it and tell me immediately if
> anything breaks.

---

## 1. What's new in this version

| Before | Now |
|---|---|
| Vanilla HTML/CSS/JS frontend | React (Vite) with React Router, Context API, reusable components |
| Top tabs navigation | Sidebar navigation (data-driven per role) |
| Hardcoded `CATEGORIES` array in `aiService.js` | `Category` collection in MongoDB, editable via Admin dashboard |
| Hardcoded `MACHINES = 3` / `SLOTS = [...]` in `laundry.js` | `HostelConfig` collection, editable via Admin dashboard |
| `admin` role existed but had no real UI | New **Admin Dashboard**: overview stats, category management, laundry settings |

---

## 2. Setup

### Backend
```bash
cd backend
npm install                  # pure JS, no native compilation
cp .env.example .env         # paste your MongoDB Atlas URI in here
npm run seed                 # creates demo users, categories, hostel rules, laundry config
npm start                    # http://localhost:5000
```

### Frontend (development)
Open a **second terminal**, keep the backend running in the first:
```bash
cd frontend-react
npm install
npm run dev                  # http://localhost:5173 (proxies /api to :5000)
```

### Frontend (production build, served by the backend)
```bash
cd frontend-react
npm install
npm run build                 # outputs to frontend-react/dist
cd ../backend
npm start                     # now serves the built React app directly
```
Open `http://localhost:5000` — one URL, everything included.

---

## 3. Demo logins
Same as before, password `pass123` for all:
`student@hostel.com`, `rahul@hostel.com`, `priya@hostel.com`, `karan@hostel.com`,
`sneha@hostel.com`, `warden@hostel.com`, `worker@hostel.com`,
`electrician@hostel.com`, `security@hostel.com`, **`admin@hostel.com`** (log
in as admin to see the new dashboard).

---

## 4. What "data-driven instead of hardcoded" actually means here

### Complaint categories
Before: `aiService.js` had a fixed JS array of 8 categories and a hardcoded
`{Electrical: 'electrician', ...}` map. Adding a category meant editing
code and redeploying.

Now: categories live in a `Category` collection (`{name, assigned_role,
keywords}`). The `/api/complaints` route fetches the current list from the
database on every request and passes it into `classifyComplaint()` — which
uses it to build **both** the LLM prompt's allowed-values list **and** the
keyword-matching fallback. An admin adds "Internet Outage → worker" through
the Admin dashboard, and the very next complaint about wifi can be
classified into it — LLM and fallback both, zero code changes.

### Laundry machines & time slots
Before: `const MACHINES = 3` and a hardcoded `SLOTS` array in `laundry.js`.

Now: a `HostelConfig` document holds `machines`, `slots`, and
`weekly_limit_per_student`. The availability endpoint reads it live. An
admin can add a 4th machine or a new 9-10 PM slot from the Admin dashboard
and every student sees it on their next page load — no restart needed.

**Good interview line:** *"I noticed the laundry config and complaint
categories were the two places I'd hardcoded 'business rules' directly
into route handlers. I pulled both into the database with a small admin
UI on top — the difference between a config value and a magic number in
code is whether a non-developer can change it."*

---

## 5. Architecture

```
backend/                     Express + Socket.io + Mongoose
  src/models/
    Category.js               <- NEW: dynamic complaint categories
    HostelConfig.js            <- NEW: dynamic laundry settings
  src/routes/
    config.js                  <- NEW: admin CRUD for categories + laundry config

frontend-react/              Vite + React
  src/
    api/client.js              axios instance with auth interceptor
    api/socket.js               shared socket.io connection
    context/AuthContext.jsx     login/register/logout state
    hooks/useSocketEvent.js     subscribe-with-cleanup hook for realtime events
    components/
      Layout.jsx                sidebar + topbar shell, reused by every dashboard
      Badge.jsx, Tabs.jsx, EmptyState.jsx, ChatAssistant.jsx, ProtectedRoute.jsx
    pages/
      Login.jsx
      StudentDashboard.jsx
      WardenDashboard.jsx
      StaffDashboard.jsx        worker + electrician share this page
      SecurityDashboard.jsx
      AdminDashboard.jsx        <- NEW: overview stats, categories, laundry config
```

### React-specific interview talking points

**"Why Context API instead of Redux?"** The app only needs one piece of
shared client state — who's logged in. Context + `useState` is the right
tool at this scale; reaching for Redux would be adding a dependency to
solve a problem this app doesn't have.

**"How does real-time work with React?"** `useSocketEvent(eventName,
handler)` is a small custom hook that subscribes on mount and unsubscribes
on unmount via `useEffect`'s cleanup function — the same Socket.io events
from the backend (`complaint:update`, `emergency:broadcast`, etc.) just
now flow into React state instead of directly mutating the DOM like the
vanilla JS version did.

**"Why one shared `client.js` instead of `fetch` in every component?"** A
single axios instance with an interceptor attaches the JWT to every
request automatically, and unwraps errors into a consistent `.message` —
every component just does `try { await client.post(...) } catch (e) {
e.message }` instead of repeating auth-header and error-shape logic
everywhere.

**"Why is Layout a shared component instead of copy-pasted per page?"**
Every dashboard needs the same shell (sidebar, logout button, topbar with
user info) — `Layout` takes `navItems`/`activeKey`/`onNavChange` as props
so the *content* differs per role but the *shell* doesn't, which is the
core idea of component composition over duplication.

---

## 6. Known limitations / what I'd improve next
- No optimistic UI updates yet — most actions wait for the API response
  before re-fetching the list, rather than updating state immediately and
  rolling back on error.
- No pagination on complaint/visitor lists — fine at hostel scale, would
  need it at real scale.
- Admin dashboard has no user management screen yet (can't create staff
  accounts from the UI, only via `/api/auth/register` directly) — a
  natural next feature.
