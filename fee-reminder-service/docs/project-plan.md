# Project Plan -- PRJ-057 Fee Reminder Service

| Field | Value |
|---|---|
| Project Code | PRJ-057 |
| Category | Reminder and Notification Services |
| Domain | Education |
| Focus | Backend |
| Stack | FastAPI + PostgreSQL/Supabase (SQLite for local dev) + React |
| Total Marks | 45 |

## Scope for this version (per the 3-week tip)

- **3 core modules only:**
  1. Students & Fee Records
  2. Schedule Engine & Notification Templates
  3. Delivery Log & Admin Trigger Panel
- **One admin role** (plus a limited "staff" role for realism), enforced with
  JWT auth and a `require_admin` dependency on sensitive routes.
- **One dashboard/report page** with live stats and a collections chart.

## Week 1 -- Foundations (15 marks)

**Implementation (10 marks) -- delivered:**
- Database schema: `Student`, `FeeRecord`, `Template`, `ReminderSchedule`,
  `DeliveryLog`, `User` (`backend/app/models.py`).
- Sample data: 8 students, 24 fee records across pending/paid/overdue,
  4 notification templates, 2 demo users (`backend/app/seed_data.py`,
  runs automatically on first start).
- Main FastAPI routes: full CRUD for students, fee records, templates;
  auth login/me; dashboard stats (`backend/app/routers/`).
- One working UI page: **Students** (search, add, edit, remove) plus the
  **Login** screen, both fully wired to the live API.

**Testing (5 marks) -- how to verify:**
- Open `http://localhost:8000/docs` and exercise the CRUD endpoints for
  `/api/students` and `/api/fee-records` directly (create, list, update, delete).
- Try invalid input (e.g. negative fee amount, missing student) and confirm
  FastAPI/Pydantic returns a `422` with a clear validation message.
- Confirm new rows appear in `fee_reminder.db` (or your Postgres table) after
  each insert.

## Week 2 -- Core logic (15 marks)

**Implementation (10 marks) -- delivered:**
- Core project logic: the schedule engine (`backend/app/scheduler_engine.py`)
  that turns (fee record x active template) pairs into `ReminderSchedule` rows,
  and sends due ones through a mock notifier with full logging.
- Filters: fee records by status, reminders by status, logs by status/channel/
  recipient search, students by name/class/admission number.
- Analytics page: the **Dashboard**, with six live stat cards and a paid-vs-
  outstanding pie chart.
- One smart helper feature: the **"Generate schedules"** action, which
  automatically derives the full reminder queue from templates + due dates
  instead of requiring manual scheduling per student.

**Testing (5 marks) -- how to verify:**
- Call `POST /api/reminders/generate` twice in a row and confirm the second
  call reports `created: 0` (idempotent -- no duplicate schedules).
- Call `POST /api/reminders/trigger` as a non-admin user and confirm a `403`
  is returned; repeat as `admin` and confirm reminders move from `pending`
  to `sent`/`failed` with a matching `DeliveryLog` row for each.
- Mark a fee record `paid` via `PUT /api/fee-records/{id}` and confirm a
  receipt log entry is created automatically.

## Week 3 -- Polish & delivery (15 marks)

**Implementation (10 marks) -- delivered:**
- Full UI polish across all 6 pages (Dashboard, Students, Fee Records,
  Templates, Reminder Schedule, Delivery Log) with a consistent design system.
- Reports/export surface: the Dashboard's collections snapshot and recent
  activity table (CSV/PDF export is a natural next step, noted below).
- Role checks: admin-only actions (delete student/fee record, manage
  templates, manual trigger) are enforced both in the API (`require_admin`)
  and hidden/disabled in the UI for staff accounts.
- Documentation: this file plus `README.md` (setup, architecture, how the
  engine works).
- Demo data: seeded automatically on first run -- no manual setup needed for
  a demo.

**Testing (5 marks) -- how to verify:**
- End-to-end: log in as `staff`, add a student and a fee record, confirm the
  admin-only buttons are hidden; log in as `admin`, generate schedules,
  trigger sends, and confirm the Delivery Log and Dashboard update.
- Fix-as-you-go: use the browser console + `/docs` Swagger UI side by side
  to catch and resolve any request/response mismatches.
- Rehearse the demo path: Login -> Dashboard -> Students -> Fee Records
  (mark one paid) -> Templates -> Reminder Schedule (generate + trigger) ->
  Delivery Log (show the resulting entries).

## Suggested next iteration (beyond the 3-week MVP)

- Real email/SMS provider behind `app/notifier.py` (SMTP, SendGrid, Twilio, MSG91).
- CSV/PDF export of fee records and delivery logs.
- Per-class or per-parent bulk reminder view.
- Password reset flow and multiple admin accounts with an invite system.
