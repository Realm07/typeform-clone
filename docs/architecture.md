# Architecture

This document describes how the clone is put together, why the pieces are split
the way they are, and the flows that matter most: building a form, publishing it,
and completing a response through a logic jump.

## 1. Goals and constraints

- Recreate the Typeform experience: focused builder, live preview, and a
  full-screen one-question-at-a-time respondent flow.
- Keep the stack simple: Next.js + TypeScript, FastAPI + Python, SQLite for
  local development, and Postgres when a shared database is configured.
- Separate presentation, API, validation, and persistence so each file stays
  small enough to read and explain.
- Persist everything, including partially completed responses.
- Stay fast on first load: server-render data pages, no heavy client libraries,
  system font stack for the UI, and plain CSS split by screen area.

## 2. System context

```mermaid
flowchart LR
    subgraph Browser
        Creator[Creator]
        Respondent[Respondent]
    end

    subgraph Frontend["Next.js 16 (App Router)"]
        Server[Server Components<br/>data loading + SEO]
        Client[Client Components<br/>editor, filler, results]
    end

    subgraph Backend["FastAPI"]
        Routers[API routers]
        Validation[Validation + logic path]
        Stats[Summary builder]
    end

    DB[(SQLite locally<br/>Postgres on Vercel)]
    Files[(stored_files<br/>upload bytes)]

    Creator --> Server
    Creator --> Client
    Respondent --> Server
    Respondent --> Client
    Server -->|fetch| Routers
    Client -->|JSON / multipart| Routers
    Routers --> Validation
    Routers --> Stats
    Validation --> DB
    Stats --> DB
    Routers --> DB
    Routers --> Files
```

There are two distinct clients in one Next.js app:

1. **Creator app** (`/`, `/forms/[id]`, `/forms/[id]/results`). Server components
   read initial data; client components mutate through the API and update local
   state optimistically where it helps.
2. **Public form** (`/f/[slug]`). Server-rendered for a fast first paint and a
   correct page title, then fully interactive in the browser. It calls only the
   `/api/public/*` endpoints.

## 3. Request flow: dashboard, builder, results

```mermaid
sequenceDiagram
    actor C as Creator
    participant N as Next.js server
    participant B as Browser (React)
    participant A as FastAPI
    participant D as Database

    C->>N: GET /forms/1
    N->>A: GET /api/forms/1
    A->>D: form + questions + jumps
    D-->>A: rows
    A-->>N: JSON form
    N-->>B: HTML + hydrated BuilderClient
    C->>B: edits title / question / theme
    B->>B: debounce autosave
    B->>A: PATCH /api/forms/1 or /questions/4
    A->>D: UPDATE
    A-->>B: saved representation
    B-->>C: "Saved" status / toast
```

All creator routes are dynamic (`force-dynamic`) because data changes on every
save. `React.cache()` wraps page loaders so `generateMetadata` and the page body
share one API call per request.

## 4. Respondent flow

```mermaid
sequenceDiagram
    actor R as Respondent
    participant P as /f/[slug] page
    participant F as FormFiller
    participant A as FastAPI
    participant D as Database

    R->>P: open public link
    P->>A: GET /api/public/forms/{slug}
    A->>D: published form + questions + jumps
    A-->>P: form JSON
    P-->>F: render welcome screen
    R->>F: Start
    F->>A: POST /api/public/forms/{slug}/responses
    A->>D: INSERT response (status=partial)
    A-->>F: public_id
    R->>F: answer question
    F->>F: client validation
    F->>A: PATCH /api/public/responses/{public_id}/answers
    A->>D: upsert answers (required not enforced yet)
    R->>F: advance (Enter / arrow / OK)
    F->>F: apply logic jump, push history
    Note over F: repeat until the path ends
    R->>F: submit final answer
    F->>A: POST /api/public/responses/{public_id}/complete
    A->>A: validate each value + required on reachable path
    A->>D: replace answers, status=completed, submitted_at=now
    A-->>F: thank_you_title / message
    F-->>R: ending screen
```

### Why partial responses are server-side

The response row is created before the first answer. That gives every session a
stable UUID (`public_id`) and a real `started_at` timestamp. Autosave uses that
UUID instead of the numeric response id, so a respondent cannot enumerate other
people's responses. Abandoned sessions remain `partial` and feed the completion
rate.

With Postgres configured, every instance sees the same response row and this
fallback is not needed. It still protects deployments that run on the SQLite
`/tmp` fallback, where function instances do not share data. When the normal
completion returns `404`, the frontend retries
`POST /api/public/forms/{slug}/responses/complete` with the full answer set. The
server validates it and records the completed response on whichever instance
receives the retry. That fallback favors a successful submission over perfect
deduplication; a retry after a network timeout can create a second response.

### Logic path and required validation

The client and server both follow jumps, but only the server is authoritative.
The server walks the form from the first question, applying each jump based on the
submitted values, and validates required questions encountered along that path.

```mermaid
flowchart TD
    Start([questions sorted by position]) --> Init[index = 0, values = answers map]
    Init --> Check{more questions?}
    Check -- no --> Done([path complete])
    Check -- yes --> Q[current question]
    Q --> Value{value present?}
    Value -- yes --> Validate[validate type / format / options]
    Value -- no --> Required{required?}
    Required -- yes --> Fail([422 with question id + message])
    Required -- no --> Jump{jump for this value?}
    Validate --> Valid{valid?}
    Valid -- no --> Fail
    Valid -- yes --> Jump
    Jump -- target question --> Seek[find target position]
    Seek --> Check
    Jump -- end form --> Done
    Jump -- no rule --> Next[index + 1]
    Next --> Check
```

Notes:

- Jumps are stored per question value and are unique per `(question_id, value)`.
- `target_question_id = NULL` means "end the form now".
- A jump to a question that no longer exists falls back to the next question, so
  deleting a question cannot strand a respondent.
- Partial saves validate format but deliberately skip the required rule; required
  is enforced once on completion for questions on the reachable path.
- The browser mirrors this logic for instant feedback and transitions, then the
  server re-checks everything. A crafted request cannot skip a required question
  that is actually reachable.

## 5. Domain model (UML class diagram)

```mermaid
classDiagram
    class Creator {
        +int id
        +string name
        +string email
        +datetime created_at
        +forms List~Form~
    }

    class Form {
        +int id
        +int creator_id
        +string title
        +string description
        +string slug
        +string status
        +string theme_color
        +string background_color
        +string background_color_2
        +string font_family
        +string thank_you_title
        +string thank_you_message
        +datetime created_at
        +datetime updated_at
        +datetime published_at
        +questions List~Question~
        +responses List~Response~
    }

    class Question {
        +int id
        +int form_id
        +string type
        +string title
        +string description
        +bool required
        +int position
        +List~string~ options
        +json settings
        +jumps List~LogicJump~
        +answers List~Answer~
    }

    class LogicJump {
        +int id
        +int question_id
        +string value
        +int target_question_id
    }

    class Response {
        +int id
        +int form_id
        +string public_id
        +string status
        +datetime started_at
        +datetime submitted_at
        +answers List~Answer~
    }

    class Answer {
        +int id
        +int response_id
        +int question_id
        +string value
        +datetime updated_at
    }

    Creator "1" --> "many" Form : owns
    Form "1" --> "many" Question : contains
    Form "1" --> "many" Response : collects
    Question "1" --> "many" LogicJump : branches
    Question "1" --> "many" Answer : answered by
    Response "1" --> "many" Answer : includes
```

### Physical schema

```mermaid
erDiagram
    CREATORS ||--o{ FORMS : creates
    FORMS ||--o{ QUESTIONS : has
    FORMS ||--o{ RESPONSES : receives
    QUESTIONS ||--o{ LOGIC_JUMPS : declares
    QUESTIONS ||--o{ ANSWERS : stores
    RESPONSES ||--o{ ANSWERS : groups

    CREATORS {
        int id PK
        string name
        string email UK
        datetime created_at
    }
    FORMS {
        int id PK
        int creator_id FK
        string title
        string description
        string slug UK
        string status
        string theme_color
        string background_color
        string background_color_2
        string font_family
        string thank_you_title
        string thank_you_message
        datetime created_at
        datetime updated_at
        datetime published_at
    }
    QUESTIONS {
        int id PK
        int form_id FK
        string type
        text title
        text description
        bool required
        int position
        json options
        json settings
        datetime created_at
    }
    LOGIC_JUMPS {
        int id PK
        int question_id FK
        string value
        int target_question_id FK
    }
    RESPONSES {
        int id PK
        int form_id FK
        string public_id UK
        string status
        datetime started_at
        datetime submitted_at
    }
    ANSWERS {
        int id PK
        int response_id FK
        int question_id FK
        text value
        datetime updated_at
    }
    STORED_FILES {
        int id PK
        string name UK
        string original_name
        string content_type
        int size
        blob data
        datetime created_at
    }
```

Constraints that matter:

| Constraint | Reason |
| --- | --- |
| `creators.email` unique | One creator identity, ready for real auth later |
| `forms.slug` unique + indexed | Public URL lookup |
| `responses.public_id` UUID unique | Unguessable respondent handle |
| `(question_id, value)` unique on jumps | One destination per answer value |
| `(response_id, question_id)` unique on answers | Upsert autosave without duplicates |
| `ON DELETE CASCADE` on form children | Deleting a form cleans up completely |
| `ON DELETE SET NULL` on jump target | Deleting a target degrades to "next question" |
| SQLite `PRAGMA foreign_keys=ON` | SQLite does not enforce FKs by default |

`options` and `settings` are JSON columns. `options` is a string list for choice
questions; `settings` holds type-specific options such as `{"scale": 5}` for
ratings and the stored filename/size for uploads.

## 6. State machines

### Form lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft: create form
    Draft --> Published: publish
    Published --> Draft: unpublish
    Draft --> [*]: delete
    Published --> [*]: delete
```

- Only `published` forms are returned by the public API.
- Unpublishing keeps responses and the slug; the public link shows a friendly
  "not accepting responses" state.
- Publishing an already published form is idempotent and keeps the original
  `published_at`.

### Response lifecycle

```mermaid
stateDiagram-v2
    [*] --> Partial: POST start
    Partial --> Partial: PATCH answers (autosave)
    Partial --> Completed: POST complete (valid)
    Partial --> Partial: POST complete (invalid, 422)
    Partial --> [*]: abandoned
    Completed --> [*]
```

- Completed responses are immutable through the public API: another save or
  completion attempt returns `409`.
- Completion replaces all partial answers with the final validated set, so
  clearing an answer before submitting is reflected in the results.
- A response cannot be completed after the form is unpublished (`409`).

## 7. Frontend structure (component UML)

```mermaid
classDiagram
    class AppShell {
        +creator
        +children
        -mobile nav state
    }
    class DashboardClient {
        +initialForms
        -search, filter, modals
        +create, randomise, rename, duplicate, delete
        +publish, share
    }
    class FormCard
    class ShareDialog
    class BuilderClient {
        +initialForm
        -form state, save state
        +autosave form / question
        +randomise, replace, publish
        +reorder, add, delete
        +save-gated navigation
    }
    class BuilderOutline
    class QuestionEditor
    class ThemePanel
    class LogicPanel
    class BuilderPreview
    class FormFiller {
        +form
        -stage, index, answers, history
        +start, next, back, complete
    }
    class QuestionField
    class ResultsClient {
        +summary, responses
        -tab, share dialog
    }
    class SummaryPanel
    class ResponsesPanel

    AppShell --> DashboardClient
    DashboardClient --> FormCard
    DashboardClient --> ShareDialog
    BuilderClient --> BuilderOutline
    BuilderClient --> QuestionEditor
    BuilderClient --> ThemePanel
    BuilderClient --> LogicPanel
    BuilderClient --> BuilderPreview
    BuilderPreview --> QuestionField
    FormFiller --> QuestionField
    ResultsClient --> SummaryPanel
    ResultsClient --> ResponsesPanel
    ResultsClient --> ShareDialog
```

Reusable UI lives in `components/shared` (`Icon`, `Logo`, `Modal`,
`ConfirmDialog`, `ToastProvider`, `ThemeToggle`, `StatusBadge`, `LocalTime`).
State stays local to the screen that owns it; there is no global store. The API
client in `lib/api.ts` and shared types in `lib/types.ts` keep all HTTP and shape
knowledge in one place.

### Client autosave behavior

| Screen | What is saved | Trigger |
| --- | --- | --- |
| Builder | Form title, description, theme, thank-you text | Debounced patch |
| Builder | Question type, title, description, required, options, scale | Debounced patch |
| Builder | Question order | Immediately after drop |
| Filler | Partial answers | On advance, best effort |
| Filler | Final response | On submit; server validates the whole path |

Saves are serialized so an older response cannot overwrite a newer edit. The
builder flushes pending edits before navigation (back to dashboard, results) and
shows a saving/saved/error indicator.

## 8. Backend structure

| Module | Responsibility |
| --- | --- |
| `main.py` | App setup, lifespan (create tables + seed), CORS, upload serving, health |
| `database.py` | Engine, SQLite/Postgres URL selection, session factory, dependency |
| `models.py` | Seven SQLAlchemy tables and relationships |
| `schemas.py` | Pydantic request validation, enums, field limits |
| `serializers.py` | JSON output, consistent timestamps, summaries |
| `helpers.py` | Ownership checks, slug generation, answer normalization, jump cleanup |
| `validation.py` | Type/format validation, option cleaning, reachable-path logic |
| `random_forms.py` | Forty form concepts, thirty selectable theme presets (including the 24 random themes), and the random draft builder |
| `stats.py` | Completion rate, average time, per-question summaries |
| `seed.py` | Idempotent demo data |
| `routers/creator.py` | Default creator profile |
| `routers/forms.py` | CRUD, randomise, duplicate, publish/unpublish |
| `routers/questions.py` | Add, edit, reorder, delete, jump persistence |
| `routers/public.py` | Published form, start/save/complete response |
| `routers/responses.py` | Summary, response list/detail, CSV |
| `routers/uploads.py` | 4 MB whitelisted file uploads |

Design rules:

- Pydantic validates transport shapes; domain rules live in `validation.py`.
- Routers stay thin and call shared helpers instead of duplicating ownership or
  serialization logic.
- All output is explicitly serialized so SQLAlchemy internals never leak and
  timestamps stay consistent.
- The UI is never trusted: every public write re-checks form status, question
  membership, value validity, and (on completion) the reachable required path.

## 9. API design conventions

- REST-ish resource paths under `/api`; JSON bodies and responses.
- Public respondent endpoints live under `/api/public` and need no auth.
- Creator endpoints operate on the seeded creator (`id=1`).
- Validation failures use `422` with
  `{"detail": {"message": "...", "question_id": 123}}` where a question is
  involved, so the UI can focus the right field.
- Missing resources use `404`; conflicts (already submitted, form unpublished)
  use `409`; invalid create/update payloads use FastAPI/Pydantic `422`.
- Timestamps are ISO 8601 UTC strings.
- Interactive docs are mounted at `/api/docs` (instead of FastAPI's default
  `/docs`); the OpenAPI schema is at `/api/openapi.json`.

Full endpoint examples: [api.md](api.md).

## 10. Performance, accessibility, and UX

- Server components load initial data; no client-side fetch waterfall on first
  paint.
- `React.cache()` deduplicates loader calls between metadata and page bodies.
- No icon fonts or image-heavy assets; the logo and icons are inline SVG.
- Fonts use the system stack for creator UI; form themes support sans, serif,
  and mono families without downloads.
- CSS is split by area and scoped with screen prefixes. All stylesheets are
  imported once in the root layout (one bundled stylesheet), but keeping the
  source split makes each screen easy to review.
- Dark mode is applied before hydration from `localStorage`/OS preference to
  avoid a flash.
- Focus states, labels, `aria-label`s on icon-only buttons, role `switch` on the
  required toggle, keyboard handling in the filler and preview, escape-to-close
  modals, and reduced reliance on hover-only actions.
- The filler uses transform transitions and respects reduced-motion preferences
  where animations are decorative.
- True mobile emulation at 390 px showed no horizontal overflow on dashboard,
  builder, filler, or results.

## 11. Deployment topology

```mermaid
flowchart LR
    U[Users] -->|HTTPS| V[Vercel project<br/>public /, /api, /uploads]
    V -->|rewrite /api and /uploads| B[backend service<br/>FastAPI]
    V -->|rewrite other paths| F[frontend service<br/>Next.js]
    F -->|BACKEND_URL binding<br/>server-side fetch| B
    B --> S[(Postgres<br/>shared by instances)]
    B --> FILES[(stored_files<br/>upload bytes)]
```

- `vercel.json` declares two services and three ordered rewrites. The backend is
  internal; only `/api/*` and `/uploads/*` reach it publicly.
- The frontend declares the binding
  `{ type: "service", service: "backend", format: "url", env: "BACKEND_URL" }`.
  Next.js server functions read `BACKEND_URL`; browser code uses same-origin
  paths.
- Locally the frontend uses `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000` and the
  backend uses `backend/data/app.db`.
- Set `DATABASE_URL` to a Postgres URL (or connect Vercel Postgres so
  `POSTGRES_URL` is injected). `database.py` normalizes provider URLs to the
  psycopg 3 driver and uses `pool_pre_ping` so frozen serverless connections are
  replaced.
- Uploaded file bytes live in `stored_files`, so `/uploads/{name}` works on any
  instance. The 4 MB limit is enforced before the row is written.
- Without a database URL, Vercel falls back to `/tmp/formstudio/app.db`. That
  keeps the deployment bootable, but form creation and editing can 404 across
  instances; it is a local-development fallback, not a durable deployment.

## 12. Tradeoffs and possible extensions

| Decision | Tradeoff |
| --- | --- |
| SQLite/Postgres switch | Zero setup locally; production needs one `DATABASE_URL` to share data |
| No auth | Matches the brief's simplification; creator routes are not protected |
| Value-based jumps | Simple, explainable rules; no compound conditions or AND/OR groups |
| Uploads in the database | No object-storage credentials required; fine at 4 MB, not for large media |
| Plain CSS | Fast and dependency-free; no design system package |
| Numeric response ids in creator URLs | Fine behind a single creator, but should become slugs/UUIDs with real auth |
| `React.cache` request memoization | Removes duplicate loads per request; it is not a cross-request cache |

Natural next steps: real authentication and ownership, object storage for large
uploads, more logic operators, question piping, hidden fields, webhooks, and a
proper CSV import/export round trip.
