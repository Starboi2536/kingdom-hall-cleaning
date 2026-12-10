# 🏛️ Kingdom Hall Cleaning System

A multi-tenant web application for managing Kingdom Hall cleaning schedules, supplies inventory, and volunteer coordination — built for the Jehovah's Witnesses congregation community in Cape Town, South Africa.

**Live app:** [https://kingdom-hall-cleaning.vercel.app](https://kingdom-hall-cleaning.vercel.app) (accounts are created by each hall's admin; sign-ups are off)

---

## 🔐 Demo

The public demo accounts are closed while real Kingdom Halls pilot the app: the demo shared a database with real halls, so its passwords could no longer be public. A separate demo, with its own database and made-up data, will return later.

---

## 📋 Overview

The Kingdom Hall Cleaning System replaces paper-based cleaning checklists with a real-time digital platform. Multiple congregations (halls) share one deployment — each hall's data is completely isolated from others via Row Level Security.

### The Problem It Solves
- Cleaning coordinators had no visibility into which tasks were completed
- Volunteers had no shared checklist — work was duplicated or missed
- Supply levels were tracked manually on paper
- No way to manage multiple halls from a single system

### The Solution
A progressive web app that volunteers install on their phones, tick off cleaning tasks, and submit — with changes reflected instantly on every other device in the hall.

---

## ✨ Features

### Role-Based Access Control
Four roles with a strict hierarchy:

- **Super Admin** — creates and manages all Kingdom Halls across the system, and can switch to any hall to see and manage it as its members do (**View Hall As**)
- **Admin** — manages tasks, areas, users, and settings for their hall
- **Overseer** — manages supplies and can view all areas
- **Volunteer** — completes cleaning tasks

### Multi-Tenant Architecture
- Complete data isolation between halls using `hall_id` scoping on every table
- Supabase Row Level Security (RLS) policies enforce isolation at the database level
- A single deployment serves unlimited halls with zero data leakage

### Shared Task Checklist
- Every tick is saved immediately: nothing is lost if someone closes the app
- **Mark all done** completes every remaining task in an area in one tap
- Volunteers, Overseers and Admins in a hall all see the same checklist
- Open pages refresh themselves every 30 seconds, and whenever you return to the app
- The checklist resets every Monday at midnight South African time; earlier weeks stay in the database as history

### Supply Management
- Track current stock levels against minimum thresholds
- Low stock alerts on dashboard and supplies page
- Mobile-optimised card layout for easy stock adjustments on phone

### Progressive Web App (PWA)
- Installable on Android and iOS without an App Store
- Launches fullscreen with no browser chrome
- Works offline for cached pages

### Dashboard
- Live task completion count and percentage for the day
- Area-by-area progress bars
- Low stock summary
- Timezone-aware date calculations (SAST UTC+2)

### User Management
- Admins create, delete, and reset passwords for hall members
- All users can change their own password via Settings
- Super Admin accounts are hidden from and protected against admin actions

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15.5.29 (App Router) |
| Runtime | Node.js 24 (set in `package.json` `engines`, so Vercel uses it too) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Live updates | Open pages refresh every 30 seconds while visible (`components/AutoRefresh.tsx`) |
| ORM | Supabase JS Client with RLS |
| Deployment | Vercel; server code runs in Dublin (`dub1`, set in `vercel.json`), next to the Supabase database in Ireland (`eu-west-1`) |
| PWA | next-pwa |
| Icons | Lucide React |

---

## 🗄️ Database Schema

```
halls
  id, name, location, created_at

profiles
  id, full_name, role, hall_id, created_at
  role: VOLUNTEER | OVERSEER | ADMIN | SUPER_ADMIN

areas
  id, name, description, hall_id

tasks
  id, name, area_id, hall_id, sort_order

task_completions
  id, task_id, hall_id, user_email, completed_at

supplies
  id, name, category, current_stock, min_stock, unit, hall_id
```

---

## 🔒 Security Architecture

### Row Level Security
Every table has RLS policies scoped to `hall_id`. Users can only read and write data belonging to their own hall. The one exception is the Super Admin, who can read and change every hall (needed for View Hall As). Nobody can make themselves a Super Admin: roles can't be changed from the browser. A `security definer` function `get_my_hall_id()` looks up the user's hall from their profile, preventing RLS circular dependency issues.

```sql
create policy "select own hall" on tasks
  for select using (hall_id = get_my_hall_id());
```

### Admin Client Pattern
Privileged server-side operations (task completions, user creation) use the Supabase service role key via `createSupabaseAdminClient()`. Authentication is always verified via `getUser()` before any privileged operation — the admin client bypasses RLS safely because the server controls it, not the client.

### Role Hierarchy Enforcement
`requireRole()` uses numeric levels to enforce minimum access:

```typescript
const levels = { VOLUNTEER: 1, OVERSEER: 2, ADMIN: 3, SUPER_ADMIN: 4 }
```

A page requiring `OVERSEER` access automatically grants `ADMIN` and `SUPER_ADMIN` too.

### Middleware Protection
Every route is protected by `middleware.ts` which checks the Supabase session before serving any page. Unauthenticated users are redirected to `/login` instantly, and unauthenticated API calls get a `401` JSON answer.

The check fails **closed**: if the Supabase settings are missing the app answers `500`, and if the session check throws, the visitor is sent to `/login`. Nobody gets in because something broke.

### Security Headers
`next.config.ts` sends these with every response:

| Header | What it stops |
|--------|---------------|
| `Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'` | Other sites framing the app (clickjacking), injected `<base>` tags, forms posting to other sites, plugins |
| `X-Frame-Options: DENY` | Framing, for older browsers |
| `X-Content-Type-Options: nosniff` | The browser guessing a file's type |
| `Referrer-Policy: strict-origin-when-cross-origin` | Full page paths leaking to other sites |
| `Permissions-Policy: camera=(), microphone=(), geolocation=()` | Any use of the camera, microphone or location |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 24
- A Supabase project
- A Vercel account (for deployment)

### Local Development

```bash
# Clone the repository
git clone https://github.com/Starboi2536/kingdom-hall-cleaning.git
cd kingdom-hall-cleaning

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
```

Add your Supabase credentials to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

```bash
# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Checks

Run these before opening a pull request. CI runs the same ones on every pull request.

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint (Next.js core-web-vitals + TypeScript rules)
npm run build       # production build
bash scripts/check-service-worker.sh   # after the build: the phone app's service worker exists
```

**CI** (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`:
- It installs with `npm ci`, then type-checks, lints and builds.
- It checks that the build made `public/sw.js` and its workbox file. Without them the app can't be installed or work offline on phones, yet the build still passes. next-pwa only runs in webpack builds, so this check fails on an upgrade to Next.js 16 (Turbopack) until next-pwa is replaced.
- It runs `npm audit --omit=dev --audit-level=critical`.
- The audit level is `critical` because 4 `high` warnings remain in build-only tools (next-pwa, and the PostCSS inside Next 15). Raise it to `high` once next-pwa is replaced.
- The build uses placeholder Supabase settings, so no real keys are stored in GitHub.

**Dependabot** (`.github/dependabot.yml`):
- Every Monday it opens one grouped pull request with minor and patch package updates.
- Once a month it updates the GitHub Actions versions.
- Major versions are skipped: those are planned upgrades.

### Database Setup

Run the following in your Supabase SQL Editor to set up the schema and RLS policies:

```sql
-- Enable RLS on all tables
alter table halls enable row level security;
alter table profiles enable row level security;
alter table areas enable row level security;
alter table tasks enable row level security;
alter table task_completions enable row level security;
alter table supplies enable row level security;

-- Hall ID lookup function (security definer prevents RLS loops)
create or replace function get_my_hall_id()
returns uuid language sql security definer stable as $$
  select hall_id from profiles where id = auth.uid() limit 1;
$$;
```

### Deployment

```bash
# Push to GitHub
git add .
git commit -m "Initial deployment"
git push

# Deploy on Vercel
# 1. Connect your GitHub repo on vercel.com
# 2. Add the three environment variables
# 3. Deploy
```

After deploying, update your Supabase **Authentication → URL Configuration**:
- Site URL: `https://your-app.vercel.app`
- Redirect URLs: `https://your-app.vercel.app/**`

---

## 🛟 Running It in Production

### Backups (nightly, encrypted, restore-checked)

`.github/workflows/db-backup.yml` backs up the database every night at 01:00 South African time:
- It dumps roles, schema and data, including login accounts, with the Supabase CLI.
- It encrypts the backup with AES-256 and keeps it as a workflow artifact for 30 days. The repository is public, so artifacts can be downloaded by other GitHub users: without the passphrase the file can't be read.
- A second job restores the backup into a fresh, empty Supabase database in Docker and checks that users, halls and profiles came back. A backup that has never been restored is a guess.
- On a pull request that changes the backup scripts (`scripts/db-backup/`), a self-test runs the same steps on a made-up database, never the real one.

**One-time setup** (repository **Settings → Secrets and variables → Actions → New repository secret**):

| Secret | Value |
|--------|-------|
| `SUPABASE_DB_URL` | Supabase dashboard → **Connect** → **Session pooler** connection string, with `[YOUR-PASSWORD]` replaced by the database password. Use the pooler, because GitHub's runners can't reach the direct address. If the password has symbols, write them URL-encoded (`@` → `%40`, `#` → `%23`). |
| `BACKUP_PASSPHRASE` | A long random passphrase (32+ characters), saved in a password manager too. **Without it no backup can ever be opened.** |

Then go to **Actions → Database backup → Run workflow** and check both jobs turn green. GitHub pauses scheduled workflows in a public repository after 60 days with no commits; if that happens, re-enable it on the same page.

**Restoring:**
1. Open the latest **Database backup** run in the Actions tab and download its artifact. Unzip it to get `kh-cleaning-db-<date>.tar.gz.gpg`.
2. Decrypt it (Git Bash has `gpg`): `BACKUP_PASSPHRASE='…' bash scripts/db-backup/decrypt.sh kh-cleaning-db-<date>.tar.gz.gpg ./restore`
3. Restore into a new Supabase project, the way Supabase's restore guide does it:
   ```bash
   psql --single-transaction --variable ON_ERROR_STOP=1 \
     --file restore/roles.sql --file restore/schema.sql \
     --command 'SET session_replication_role = replica' \
     --file restore/data.sql --dbname "<new project's connection string>"
   ```
4. Point the Vercel environment variables at the new project and redeploy.

### Error tracking (Sentry)

Off until `NEXT_PUBLIC_SENTRY_DSN` is set; while off, Sentry isn't even loaded. To turn it on:
1. Create a free account on sentry.io and pick the **EU** data region.
2. Create a **Next.js** project and copy its DSN. The DSN is meant to be public, not a secret.
3. In **Vercel → Settings → Environment Variables**, add `NEXT_PUBLIC_SENTRY_DSN` for Production and Preview, then redeploy.

What it sends:
- It reports errors from the browser, pages, server actions and API routes. It doesn't watch middleware, to keep the login check small.
- It never sends IP addresses, cookies or form data, and there's no session replay or performance tracing (`lib/sentry-options.ts`).
- Its code loads only when tracking is on, and after the page.

### Uptime alert

Create a free monitor with UptimeRobot or Better Stack. Have it check `https://kingdom-hall-cleaning.vercel.app/login` every 5 minutes and email you if it doesn't answer `200`. No code is involved.

### Feedback link

The menu shows **Send feedback** once `NEXT_PUBLIC_FEEDBACK_URL` is set to an `https://` address, for example a Google Form's share link. Set it in Vercel's environment variables, then redeploy. Set the form to **not** collect email addresses unless you need them.

---

## 📁 Project Structure

```
kh-cleaning/
├── .github/                   # CI (checks every PR), nightly database backup, Dependabot config
├── app/
│   ├── layout.tsx            # Root layout (no sidebar)
│   ├── global-error.tsx      # Last-resort error page; reports the crash to Sentry
│   ├── (app)/                # Route group: every logged-in page (no "/app" in the URL)
│   │   ├── layout.tsx        # Loads the user once, adds the sidebar
│   │   ├── page.tsx          # Dashboard
│   │   ├── areas/page.tsx    # Cleaning areas + task lists
│   │   ├── supplies/page.tsx # Supply management
│   │   ├── users/page.tsx    # User management (Admin+)
│   │   ├── settings/page.tsx # Task editor + password change
│   │   └── super-admin/       # Hall management + View Hall As (Super Admin only; its sidebar link shows for the Super Admin alone)
│   ├── login/page.tsx        # Authentication (outside the group, so no sidebar)
│   └── api/complete/         # Task completion API route
├── components/
│   ├── TaskList.tsx           # Shared checklist; saves every tick immediately
│   ├── AutoRefresh.tsx        # Refreshes page data every 30s and on return
│   ├── StockAdjuster.tsx      # Supply stock +/- controls
│   ├── Sidebar.tsx            # Navigation with role-based links
│   ├── TaskEditor.tsx         # Inline task editing
│   ├── AddTaskForm.tsx        # Add tasks to areas
│   ├── AddSupplyForm.tsx      # Add new supplies
│   ├── CreateHallForm.tsx     # Super Admin hall creation
│   ├── HallSwitcher.tsx       # View Hall As buttons on the Super Admin page
│   ├── ViewingHallBanner.tsx  # "Viewing <hall>" banner + Back to my hall
│   └── ChangePasswordForm.tsx # Password update form
├── lib/
│   ├── checklist.ts           # When the checklist resets + this week's completed tasks
│   ├── demo.ts                # Demo accounts (locked) and what they can't do
│   ├── get-user.ts            # Server-side user + role resolution (once per page load)
│   ├── password-rules.ts      # The one password rule every form and server action uses
│   ├── require-role.ts        # Role checks for pages and server actions
│   ├── sentry-options.ts      # Sentry settings (off until NEXT_PUBLIC_SENTRY_DSN is set)
│   ├── supabase-server.ts     # Server + admin Supabase clients
│   └── supabase-browser.ts    # Browser Supabase client (login and logout)
├── middleware.ts              # Auth guard for all routes
├── instrumentation.ts         # Starts Sentry on the server (when turned on)
├── instrumentation-client.ts  # Starts Sentry in the browser (when turned on)
├── scripts/db-backup/         # Backup, encrypt, decrypt and restore-check scripts
├── next.config.ts             # Next.js + PWA configuration, security headers
├── vercel.json                # Vercel: run server code in Dublin, next to the database
├── eslint.config.mjs          # Lint rules
├── .env.example               # The settings the app needs (copy to .env.local)
└── public/
    ├── manifest.json          # PWA manifest
    ├── icon-192.png           # PWA icons
    └── icon-512.png
```

---

## 🏗️ Architecture Decisions

### Shared Checklist Model
Tasks completed by any volunteer are visible to all users in the hall. `user_email` is stored for audit trail but not used for display filtering. This enables true team collaboration.


### Save Every Tick Immediately
The first version only saved ticks when someone pressed **Mark Area Complete**, so ticks were lost if a volunteer left the page first. Now each tick is saved as it happens: the screen updates straight away, and if the save fails it is undone and an error is shown. **Mark all done** still sends a whole area in one request.

### Weekly Checklist, Defined in One Place
Cleaning happens after meetings, not every day, so the checklist resets once a week (Monday at midnight, South African time). A daily reset made Sunday's cleaning look undone on Monday.

The code that saves completions and the code that shows them must agree on when the checklist last reset. Both use `checklistPeriodStart()` in `lib/checklist.ts`, so changing the rule (for example, to a manual "Start new round" button) is a one-function change.

### Refresh Instead of Live Updates (for now)
Pages fetch fresh data every 30 seconds and whenever the app comes back into view. That's simple and reliable for a few people per hall. Supabase Realtime (live push updates) is a possible next step.

### View Hall As (Super Admin)
The Super Admin page lists every hall as a button. Picking one saves the hall in a `super_admin_hall_override` cookie (lasts 24 hours). `getUser()` reads it and returns that hall as `hallId`, so every page and server action works on the chosen hall without any code of its own. A banner on every page shows which hall you're viewing, with a **Back to my hall** button.

The cookie is only trusted for a Super Admin, and only if the hall exists; for anyone else it's ignored. The database rules (`supabase/migrations/*_super_admin_all_halls.sql`) let the Super Admin, and nobody else, read and change any hall.

A hall that a Super Admin belongs to can't be deleted, because deleting a hall deletes every account in it.

---

## 👨‍💻 Author

**Jonathan Malunga**
Full-Stack Developer · Cape Town, South Africa

- GitHub: [@Starboi2536](https://github.com/Starboi2536)
- LinkedIn: [jonathan-malunga](https://www.linkedin.com/in/jonathan-malunga-27b411230/)
- Email: malungaj94@gmail.com

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
