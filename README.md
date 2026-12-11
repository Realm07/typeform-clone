# typeform clone

A full-stack, Typeform-inspired form builder. Create a form, drag questions into
order, pick colors and fonts, publish a shareable link, and collect answers in the
signature one-question-at-a-time respondent flow. Results include summary charts,
individual responses, partial-response tracking, and CSV export.

> **Repository:** [github.com/Realm07/typeform-clone](https://github.com/Realm07/typeform-clone)
>
> **Hosted demo:** [typeform.shees.dev](https://typeform.shees.dev/)
>
> The backend uses Postgres when `DATABASE_URL` (or Vercel Postgres'
> `POSTGRES_URL`) is set, and falls back to SQLite for zero-setup local work.
> Without a shared database, Vercel keeps SQLite in per-instance `/tmp` and
> forms can appear to vanish between requests.

![Dashboard](docs/screenshots/dashboard.png)

| Builder | Respondent flow |
| --- | --- |
| ![Builder](docs/screenshots/builder.png) | ![Respondent flow](docs/screenshots/respondent.png) |

| Results | Mobile |
| --- | --- |
| ![Results](docs/screenshots/results.png) | ![Mobile](docs/screenshots/mobile.png) |

## Features

**Builder**

- Create forms, rename them, duplicate them, delete them.
- Randomise the builder into a brand-new draft with curated random questions,
  theme, and optional logic.
- Nine question types: short text, long text, multiple choice, dropdown, email,
  number, yes/no, rating, and file upload.
- Drag-and-drop reordering, add, duplicate, and delete questions.
- Per-question required toggle, helper description, options, and rating scale.
- Live desktop/mobile preview inside the builder.
- Autosave for the form title, questions, theme, and logic.

**Form management**

- Dashboard with search, status filter, response counts, and partial counts.
- Draft / published status, publish and unpublish.
- Share dialog with a public link, copy button, and iframe embed snippet.
- Public forms live at `/f/{slug}` and need no login.

**Respondent experience**

- Full-screen welcome, one question at a time, smooth slide transitions.
- Keyboard navigation: Enter advances, Shift+Enter inserts a newline, arrows move
  between questions, Escape goes back.
- Progress indicator, client-side validation, and independent server validation.
- Partial responses are created on start and answers autosave as the respondent
  moves. Abandoned sessions count toward the completion rate.
- Logic jumps: branch to another question or end the form based on an answer.
- Custom thank-you screen; restart support.

**Results**

- Summary tab: completed responses, partial responses, completion rate, average
  completion time, answer breakdowns for every question type, file downloads.
- Responses tab: search, status filter, table of submissions, click through to a
  full response.
- CSV export of all responses with question columns.

**Bonus features implemented**

- Logic jumps / conditional branching
- Per-form themes (accent color, background gradient, font)
- Random typeform generator
- CSV export
- Partial-response tracking and completion rate
- File-upload questions (4 MB limit, image/PDF/Office/plain-text whitelist)
- Dark mode for the creator app

Placeholders are included for templates, integrations/webhooks, team
collaboration, and payments, as allowed by the brief.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript 5.9 |
| Styling | Plain CSS split by area (no UI framework), inline SVG icons |
| Backend | Python 3.11+, FastAPI 0.115, SQLAlchemy 2.0 |
| Database | SQLite locally; Postgres on Vercel via `DATABASE_URL` |
| Tests | pytest + FastAPI TestClient |
| HTTP | Browser and Next.js server both call the FastAPI API |
| Deployment | Vercel Services with a frontend → backend service binding |

No extra state-management or chart libraries: the app uses React state, plain
fetch calls, CSS, and small reusable components to stay fast and readable.

## Repository layout

```text
.
├── vercel.json                 # Two Vercel services, rewrites, and binding
├── backend/
│   ├── app/
│   │   ├── main.py             # FastAPI app, CORS, upload serving, health
│   │   ├── database.py         # Engine, SQLite/Postgres switching, sessions
│   │   ├── models.py           # SQLAlchemy tables
│   │   ├── schemas.py          # Pydantic request models
│   │   ├── serializers.py      # API output shaping
│   │   ├── validation.py       # question validation + logic path
│   │   ├── stats.py            # results summary
│   │   ├── seed.py             # demo creator, forms, responses
│   │   └── routers/            # creator, forms, questions, public, responses, uploads
│   ├── tests/                  # API tests (isolated test database)
│   └── requirements.txt
├── frontend/
│   ├── app/                    # routes: dashboard, builder, /f/[slug], results
│   ├── components/             # dashboard, builder, filler, results, shared
│   ├── lib/                    # API client, types, theme, validation helpers
│   └── app/styles/             # CSS split by area
├── docs/
│   ├── architecture.md         # diagrams and design decisions
│   ├── api.md                  # endpoint reference
│   └── screenshots/
├── progress.md                 # build log, verification, decisions
└── task.md.txt                 # original brief
```

## Getting started

### Prerequisites

- Node.js 20.9 or newer (Node 22 recommended)
- Python 3.11 or newer
- Git

### 1. Backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

```powershell
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
```

```bash
# macOS / Linux
source .venv/bin/activate
```

Install and run:

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API is at `http://127.0.0.1:8000`. Interactive docs are at
`http://127.0.0.1:8000/api/docs`.

On first start the backend creates `backend/data/app.db`, applies the schema,
and seeds the demo data. Delete that file to reset the database, then restart.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:3000`.

If your API runs somewhere else, copy `.env.example` to `.env.local` and update:

```bash
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

`NEXT_PUBLIC_API_URL` is used by the browser and as the Next.js server
fallback during local development. On Vercel leave it unset: the browser uses
same-origin paths and the server uses the `BACKEND_URL` service binding.

### Production build locally

```bash
cd frontend
npm run build
npm run start
```

Build the frontend without the API running: all data pages are dynamic and load
their data at request time.

### Windows notes

PowerShell does not accept `&&`; run commands on separate lines. If script
execution is blocked, use `npm.cmd` instead of `npm`.

## Seeded demo data

The seed runs only when the `creators` table is empty.

| Form | Status | Questions | Responses |
| --- | --- | --- | --- |
| Customer Feedback | Published | 6, mixed types + jump | 4 completed + 2 partial |
| Product Launch Waitlist | Published | 5, lavender/serif theme | 3 completed |
| Event Registration | Draft | 5 | — |

Open these directly:

- `http://127.0.0.1:3000/f/customer-feedback`
- `http://127.0.0.1:3000/f/launch-waitlist`
- `http://127.0.0.1:3000/f/event-registration` (shows the unpublished state)
- `http://127.0.0.1:3000/forms/1/results` (seeded results)

The default creator is **Maya Chen** (`maya@formstudio.co`). There is no login;
all management endpoints operate on creator `1`.

## Environment variables

| Variable | Where | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `frontend/.env.local` | `http://127.0.0.1:8000` in dev | Public FastAPI base URL for local development; leave unset on Vercel |
| `BACKEND_URL` | Vercel frontend service | Injected by binding | Internal backend base URL used only by Next.js server functions |
| `DATABASE_URL` | backend environment | `sqlite:///backend/data/app.db` | Shared Postgres URL for durable, multi-instance data; accepts `postgres://` and `postgresql://` |
| `POSTGRES_URL` | Vercel project | unset | Vercel Postgres' automatic connection variable; used when `DATABASE_URL` is unset |
| `DATA_DIR` | backend shell | `backend/data` (`/tmp/formstudio` on Vercel) | Writable folder for the local SQLite file and legacy uploads |
| `CORS_ORIGINS` | backend shell | `*` | Comma-separated allowed browser origins |

## Architecture overview

```mermaid
flowchart LR
    Creator[Creator browser] -->|React UI| Next[Next.js app]
    Respondent[Respondent browser] -->|public link| Next
    Next -->|server-side fetch via BACKEND_URL| API[FastAPI]
    Creator -->|client fetch to /api| API
    Respondent -->|client fetch to /api| API
    API --> DB[(SQLite locally<br/>Postgres on Vercel)]
    API --> Files[(uploaded file bytes<br/>stored in the database)]
```

On Vercel the browser calls same-origin `/api/*` and `/uploads/*` paths. Vercel
rewrites those paths to the internal backend service; Next.js server functions
reach the same service through the `BACKEND_URL` binding. Locally the frontend
uses `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000` instead.

- Next.js server components load the dashboard, builder, and results pages, then
  hand data to client components for editing.
- The public form page is server-rendered for fast first paint; the respondent
  flow then talks to FastAPI directly.
- FastAPI owns all writes and validation. The browser validates early for UX,
  but the server never trusts it.
- Logic-jump validation follows the path the respondent actually took, so a
  required question skipped by a jump does not block submission.

See [docs/architecture.md](docs/architecture.md) for the ER diagram, sequence
diagrams, component map, and validation algorithm.

## Database schema

Seven tables. SQLite gets `PRAGMA foreign_keys=ON` on every connection; Postgres enforces its foreign keys natively:

| Table | Key fields | Relationships |
| --- | --- | --- |
| `creators` | `id`, `name`, `email` | 1 → many forms |
| `forms` | `id`, `creator_id`, `title`, `slug`, `status`, theme columns, thank-you fields, timestamps | belongs to creator; 1 → many questions/responses |
| `questions` | `id`, `form_id`, `type`, `title`, `description`, `required`, `position`, `options` JSON, `settings` JSON | belongs to form; 1 → many jumps/answers |
| `logic_jumps` | `id`, `question_id`, `value`, `target_question_id` | belongs to question; `target_question_id = NULL` means end form |
| `responses` | `id`, `form_id`, `public_id` UUID, `status`, `started_at`, `submitted_at` | belongs to form; 1 → many answers |
| `answers` | `id`, `response_id`, `question_id`, `value`, `updated_at` | unique per response + question |
| `stored_files` | `id`, `name`, `original_name`, `content_type`, `size`, `data` | uploaded file bytes, shared across instances |

Indexes cover foreign keys, form status, response status, question position, and
the public slug/`public_id`. Deleting a form cascades to its questions,
responses, and answers; deleting a question also removes its answers and jumps.

## API overview

Base URL: `http://127.0.0.1:8000`. Full request/response examples are in
[docs/api.md](docs/api.md); the generated OpenAPI UI is at `/api/docs`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/creator` | Default creator profile |
| GET | `/api/forms` | List creator forms with counts |
| POST | `/api/forms` | Create a draft form + starter question |
| POST | `/api/forms/randomise` | Create a complete random draft |
| GET | `/api/forms/{id}` | Full form with ordered questions and jumps |
| PATCH | `/api/forms/{id}` | Rename or update theme/thank-you settings |
| DELETE | `/api/forms/{id}` | Delete form and all related data |
| POST | `/api/forms/{id}/duplicate` | Copy a form, its questions, and jumps |
| POST | `/api/forms/{id}/publish` | Publish the form |
| POST | `/api/forms/{id}/unpublish` | Return to draft |
| POST | `/api/forms/{id}/questions` | Add a question |
| PUT | `/api/forms/{id}/questions/order` | Persist drag-and-drop order |
| PATCH | `/api/forms/{id}/questions/{qid}` | Edit question, options, settings, jumps |
| DELETE | `/api/forms/{id}/questions/{qid}` | Delete a question |
| GET | `/api/public/forms/{slug}` | Published form for respondents |
| POST | `/api/public/forms/{slug}/responses` | Start a partial response |
| PATCH | `/api/public/responses/{public_id}/answers` | Autosave draft answers |
| POST | `/api/public/responses/{public_id}/complete` | Validate and submit |
| GET | `/api/forms/{id}/summary` | Stats and per-question breakdowns |
| GET | `/api/forms/{id}/responses` | List all responses |
| GET | `/api/forms/{id}/responses/{rid}` | One response with answers |
| GET | `/api/forms/{id}/responses/export` | CSV download |
| POST | `/api/public/uploads` | Upload a file for a file-upload answer |
| GET | `/api/health` | Health check |

## Testing

```bash
cd backend
.\.venv\Scripts\python -m pytest -q
```

24 tests cover form CRUD, the random form generator, question validation,
publishing, public responses, partial responses, logic-aware required validation,
stats, CSV output, and uploads. Tests use `backend/tests/test_app.db` and never
touch the demo database.

Frontend checks:

```bash
cd frontend
npm run build     # TypeScript + production build
```

## Deployment

### Vercel Services (one project)

The repository root includes `vercel.json`, so Vercel imports the repository as
one project with two services and one public domain:

| Service | Root | Public path | Notes |
| --- | --- | --- | --- |
| `backend` | `backend` | `/api/*`, `/uploads/*` | FastAPI; internal by default |
| `frontend` | `frontend` | `/*` | Next.js; calls the backend through a binding |

The frontend service declares a binding to `backend`. Vercel injects the
backend's internal base URL as `BACKEND_URL`; do not create that variable
yourself. The browser never uses the internal URL. It calls same-origin
`/api/*` and `/uploads/*`, and the top-level rewrites send those paths to the
backend service.

1. Push the repository.
2. In Vercel choose **Add New → Project** and import
   `Realm07/typeform-clone`.
3. Set project name `typeform-clone`, root directory `./`, and keep the
   auto-detected **Services** preset. Vercel detects `backend` as FastAPI and
   `frontend` as Next.js.
4. Leave `NEXT_PUBLIC_API_URL` unset. It is only for local development; setting
   it would bypass the same-origin `/api` routing.
5. Add a Postgres database from the project's **Storage** tab (Vercel Postgres,
   Neon, or Supabase all work). Vercel Postgres injects `POSTGRES_URL`
   automatically; for other providers add `DATABASE_URL` to the project
   environment. This is required for forms to survive across function
   instances.
6. Deploy, then check `/`, `/f/customer-feedback`, `/forms/1/results`,
   `/api/health`, and `/api/docs`. `/api/health` should report
   `"database":"postgresql"`. If it still reports `"sqlite"`, add the
   connection string as `DATABASE_URL` manually and redeploy.

The checked-in `vercel.json` is:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "services": {
    "backend": {
      "root": "backend/",
      "framework": "fastapi",
      "entrypoint": "app.main:app"
    },
    "frontend": {
      "root": "frontend/",
      "framework": "nextjs",
      "bindings": [
        {
          "type": "service",
          "service": "backend",
          "format": "url",
          "env": "BACKEND_URL"
        }
      ]
    }
  },
  "rewrites": [
    {
      "source": "/api/(.*)",
      "destination": { "service": "backend" }
    },
    {
      "source": "/uploads/(.*)",
      "destination": { "service": "backend" }
    },
    {
      "source": "/(.*)",
      "destination": { "service": "frontend" }
    }
  ]
}
```

To test the same topology locally, install the Vercel CLI (minimum 48.1.8) and
run `vercel dev` from the repository root. It starts both services and injects
the binding.

### Durable data note

Vercel Functions can only write to `/tmp`, and separate instances do not share
it. Set `DATABASE_URL` (or let Vercel Postgres provide `POSTGRES_URL`) so every
instance reads and writes the same Postgres database. Uploaded files are stored
as bytes in that database too, so download links keep working across instances.

Without a database URL, the backend falls back to `/tmp/formstudio/app.db`. The
app still boots and seeds itself, but forms created on one instance may return
`Form not found` when a later request lands on another instance. This fallback
is intended for local development only.

## Assumptions and limitations

- **Single creator, no auth.** The brief allows simplified authentication; all
  creator routes use creator `1`. Public respondent routes require no account.
- **Slugs are cosmetic.** Public uniqueness comes from the form slug; anyone with
  the link can fill a published form. Re-publishing keeps the same slug.
- **SQLite is the zero-setup default.** Locally it keeps the project easy to
  review. On Vercel, configure Postgres; otherwise the `/tmp` fallback is
  per-instance and temporary.
- **Logic jumps are value-based.** They support multiple-choice, dropdown, and
  yes/no values; rules target a question or the end of the form. The backend
  follows the reachable path for required validation.
- **Partial responses are real rows.** They start when the respondent presses
  Start and count toward the completion rate, which is why seeded starting
  counts include abandoned sessions.
- **File uploads** are capped at 4 MB and stored as bytes in the database, then
  served by FastAPI from `/uploads`; they are not scanned or CDN-backed.
- **Placeholders** for templates, integrations, team collaboration, and payments
  are intentionally UI-only.
- Typeform is a trademark of Typeform S.L. This project is an educational clone
  and is not affiliated with Typeform.

## Documentation

- [Architecture and diagrams](docs/architecture.md)
- [API reference](docs/api.md)
- [Build log and verification](progress.md)
