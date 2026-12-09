# typeform clone

A full-stack, Typeform-inspired form builder. Create a form, drag questions into
order, pick colors and fonts, publish a shareable link, and collect answers in the
signature one-question-at-a-time respondent flow. Results include summary charts,
individual responses, partial-response tracking, and CSV export.

> **Repository:** [github.com/Realm07/typeform-clone](https://github.com/Realm07/typeform-clone)
>
> **Hosted demo:** add your deployed URL here after following
> [Deployment](#deployment). No cloud credentials were available while building
> this repository, so it ships as a locally runnable, deployment-ready project
> instead of a live link.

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
- CSV export
- Partial-response tracking and completion rate
- File-upload questions (5 MB limit, image/PDF/Office/plain-text whitelist)
- Dark mode for the creator app

Placeholders are included for templates, integrations/webhooks, team
collaboration, and payments, as allowed by the brief.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript 5.9 |
| Styling | Plain CSS split by area (no UI framework), inline SVG icons |
| Backend | Python 3.11+, FastAPI 0.115, SQLAlchemy 2.0 |
| Database | SQLite (file at `backend/data/app.db`) |
| Tests | pytest + FastAPI TestClient |
| HTTP | Browser and Next.js server both call the FastAPI API |

No extra state-management or chart libraries: the app uses React state, plain
fetch calls, CSS, and small reusable components to stay fast and readable.

## Repository layout

```text
.
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app, CORS, static uploads
│   │   ├── database.py        # SQLite engine and session helpers
│   │   ├── models.py          # SQLAlchemy tables
│   │   ├── schemas.py         # Pydantic request models
│   │   ├── serializers.py     # API output shaping
│   │   ├── validation.py      # question validation + logic path
│   │   ├── stats.py           # results summary
│   │   ├── seed.py            # demo creator, forms, responses
│   │   └── routers/           # creator, forms, questions, public, responses, uploads
│   ├── tests/                 # API tests (isolated test database)
│   └── requirements.txt
├── frontend/
│   ├── app/                   # routes: dashboard, builder, /f/[slug], results
│   ├── components/            # dashboard, builder, filler, results, shared
│   ├── lib/                   # API client, types, theme, validation helpers
│   └── app/styles/            # CSS split by area
├── docs/
│   ├── architecture.md        # diagrams and design decisions
│   ├── api.md                 # endpoint reference
│   └── screenshots/
├── progress.md                # build log, verification, decisions
└── task.md.txt                # original brief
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

`NEXT_PUBLIC_API_URL` is used both by the browser and by Next.js server-side
loaders, so it must be reachable from both places.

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
| `NEXT_PUBLIC_API_URL` | `frontend/.env.local` | `http://127.0.0.1:8000` | FastAPI base URL used by the browser and server components |
| `DATABASE_URL` | backend shell | `sqlite:///backend/data/app.db` | Override the SQLite location (tests use a separate file) |
| `CORS_ORIGINS` | backend shell | `*` | Comma-separated allowed browser origins |

## Architecture overview

```mermaid
flowchart LR
    Creator[Creator browser] -->|React UI| Next[Next.js app]
    Respondent[Respondent browser] -->|public link| Next
    Next -->|server-side fetch| API[FastAPI]
    Creator -->|client fetch| API
    Respondent -->|client fetch| API
    API --> DB[(SQLite app.db)]
    API --> Files[(data/uploads)]
```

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

Six tables, with foreign keys enforced via SQLite `PRAGMA foreign_keys=ON`:

| Table | Key fields | Relationships |
| --- | --- | --- |
| `creators` | `id`, `name`, `email` | 1 → many forms |
| `forms` | `id`, `creator_id`, `title`, `slug`, `status`, theme columns, thank-you fields, timestamps | belongs to creator; 1 → many questions/responses |
| `questions` | `id`, `form_id`, `type`, `title`, `description`, `required`, `position`, `options` JSON, `settings` JSON | belongs to form; 1 → many jumps/answers |
| `logic_jumps` | `id`, `question_id`, `value`, `target_question_id` | belongs to question; `target_question_id = NULL` means end form |
| `responses` | `id`, `form_id`, `public_id` UUID, `status`, `started_at`, `submitted_at` | belongs to form; 1 → many answers |
| `answers` | `id`, `response_id`, `question_id`, `value`, `updated_at` | unique per response + question |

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

16 tests cover form CRUD, question validation, publishing, public responses,
partial responses, logic-aware required validation, stats, CSV output, and
uploads. Tests use `backend/tests/test_app.db` and never touch the demo database.

Frontend checks:

```bash
cd frontend
npm run build     # TypeScript + production build
```

## Deployment

The app is deployment-ready; these are the steps that still require your cloud
account.

1. **Backend** — deploy `backend/` to Render, Railway, Fly.io, or an EC2
   instance. Start command:

   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port $PORT
   ```

   Use a persistent disk mounted at `backend/data` so SQLite, uploaded files,
   and seeded data survive restarts. Set `CORS_ORIGINS` to your frontend origin.
2. **Frontend** — deploy `frontend/` to Vercel. Set
   `NEXT_PUBLIC_API_URL=https://your-backend.example.com` in the project
   environment variables, then redeploy so the value is inlined.
3. **Verify** — open `/`, `/f/customer-feedback`, and
   `/forms/1/results` on the deployed frontend. If the public form page reports
   the API is unreachable, check the backend URL and CORS setting.

For a demo with no cold starts, run both processes on one small VM behind a
reverse proxy (frontend on 3000, backend on 8000) and use a domain.

## Assumptions and limitations

- **Single creator, no auth.** The brief allows simplified authentication; all
  creator routes use creator `1`. Public respondent routes require no account.
- **Slugs are cosmetic.** Public uniqueness comes from the form slug; anyone with
  the link can fill a published form. Re-publishing keeps the same slug.
- **SQLite is intentional.** It keeps the project zero-setup and easy to review.
  A production multi-instance deployment would move to Postgres and object
  storage.
- **Logic jumps are value-based.** They support multiple-choice, dropdown, and
  yes/no values; rules target a question or the end of the form. The backend
  follows the reachable path for required validation.
- **Partial responses are real rows.** They start when the respondent presses
  Start and count toward the completion rate, which is why seeded starting
  counts include abandoned sessions.
- **File uploads** are stored on local disk and served from `/uploads`; they are
  not scanned or CDN-backed.
- **Placeholders** for templates, integrations, team collaboration, and payments
  are intentionally UI-only.
- Typeform is a trademark of Typeform S.L. This project is an educational clone
  and is not affiliated with Typeform.

## Documentation

- [Architecture and diagrams](docs/architecture.md)
- [API reference](docs/api.md)
- [Build log and verification](progress.md)
