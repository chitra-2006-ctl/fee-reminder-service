# Fee Reminder Service (PRJ-057)

Reminds students and parents about dues, deadlines, and receipts —
a full-stack backend-focused project built with **FastAPI + PostgreSQL/Supabase (or SQLite)
+ React**.

This package is a complete, runnable first version scoped exactly to the brief:
**3 core modules, one admin role, one dashboard.**

| Module | What it covers |
|---|---|
| **1. Students & Fee Records** | Student directory, fee records with due dates and status (pending / paid / overdue) |
| **2. Schedule Engine & Templates** | Editable notification templates, automatic reminder scheduling based on due dates |
| **3. Delivery Log & Admin Trigger Panel** | Full send history, admin-only manual "send now" trigger, role-based access |

Plus a **Dashboard** report page with live stats and a collections chart.

---

## 1. Project structure

```
fee-reminder-service/
├── backend/            FastAPI application
│   ├── app/
│   │   ├── main.py             FastAPI entrypoint, CORS, startup seed + scheduler
│   │   ├── database.py         SQLAlchemy engine/session (SQLite by default)
│   │   ├── models.py           ORM models: Student, FeeRecord, Template,
│   │   │                       ReminderSchedule, DeliveryLog, User
│   │   ├── schemas.py          Pydantic request/response schemas
│   │   ├── security.py         Password hashing + JWT auth + admin guard
│   │   ├── notifier.py         Mock email/SMS sender (swap for a real provider later)
│   │   ├── scheduler_engine.py Core logic: generate schedules, send due reminders
│   │   ├── scheduler.py        APScheduler background job wiring
│   │   ├── seed_data.py        Demo admin/staff users + sample students & fees
│   │   └── routers/            One router per module (auth, students, fee_records,
│   │                           templates, reminders, logs, dashboard)
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/            React (Vite) admin console
│   └── src/
│       ├── pages/               Dashboard, Students, FeeRecords, Templates,
│       │                        Reminders, Logs, Login
│       ├── components/          AppLayout (sidebar), StatCard, StatusBadge, Modal…
│       ├── context/              AuthContext (JWT + role), ToastContext
│       ├── api.js                Axios client with auth header + 401 handling
│       └── styles/index.css      Design system (see "Design notes" below)
│
└── docs/
    └── project-plan.md   Week-by-week plan mapped to the marks scheme
```

---

## 2. Quick start

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # defaults to local SQLite, no setup needed
uvicorn app.main:app --reload --port 8000
```

The API is now live at `http://localhost:8000` (interactive docs at `/docs`).
On first run it automatically:
- creates all tables,
- seeds a demo **admin** (`admin` / `admin123`) and **staff** (`staff` / `staff123`) account,
- seeds 8 sample students with pending, overdue, and paid fee records,
- seeds 4 ready-to-use notification templates,
- starts a background scheduler that checks for due reminders every 5 minutes.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` and sign in with `admin / admin123`. The dev server
proxies `/api` calls to `http://localhost:8000` (see `vite.config.js`).

### Switching to PostgreSQL / Supabase

Edit `backend/.env` and set `DATABASE_URL` to your Postgres or Supabase connection
string (see the commented examples in `.env.example`). No code changes required —
SQLAlchemy handles both engines identically.

---

## 3. How the reminder engine works

1. **Templates** define *when* a reminder fires (`before_due`, `on_due`, `overdue`,
   or `receipt`) and *what* it says, using placeholders like `{{student_name}}`,
   `{{amount}}`, and `{{due_date}}`.
2. **"Generate schedules"** (Dashboard or Reminder Schedule page) reads every
   active template and every unpaid fee record, and creates a `ReminderSchedule`
   row for each combination that doesn't already exist.
3. Every few minutes, the background scheduler (or an admin's **manual trigger**)
   finds schedules whose date has arrived, renders the template, "sends" it
   through the mock notifier, and writes a row to the **Delivery Log** —
   success or failure, so nothing is silent.
4. Marking a fee record **Paid** automatically fires the *receipt* template,
   if one is active.

The notifier (`app/notifier.py`) is intentionally a mock so the project runs
with zero paid credentials. Swapping in real SMTP or an SMS gateway later is a
one-file change — nothing else in the app needs to know.

---

## 4. Roles

- **admin** — everything staff can do, plus: manually trigger the reminder run,
  create/edit/delete templates, delete students and fee records.
- **staff** — manage students and fee records, view schedules and logs, cannot
  trigger sends manually or touch templates.

---

## 5. Design notes

The UI uses a small, deliberate design system rather than a generic admin
template:

- **Palette** — paper-blue background (`#F4F6FA`), deep ink-navy text/sidebar,
  amber for "due/pending", green for "paid", clay-red reserved for overdue only.
- **Type** — Fraunces (display serif) for headings, Inter for UI text,
  JetBrains Mono for anything numeric or log-like (amounts, dates, IDs).
- **Signature element** — the *fee-slip* card: a perforated, receipt-shaped
  card used for dashboard stats and the login screen, tying the interface
  back to the domain it serves.

---

## 6. Official resources

- FastAPI tutorial: https://fastapi.tiangolo.com/tutorial/
- React docs: https://react.dev/learn
- Supabase getting started: https://supabase.com/docs/guides/getting-started
- PostgreSQL docs: https://www.postgresql.org/docs/
