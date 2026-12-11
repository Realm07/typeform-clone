# Build progress

A running record of what was built, why, and how it was verified. This is not a
copy of the README; it is the project log.

**Status: feature-complete locally and live on Vercel at
[typeform.shees.dev](https://typeform.shees.dev/).**

## At a glance

| Area | State |
| --- | --- |
| Backend API + SQLite/Postgres schema | Done |
| Seed data | Done |
| Dashboard / form CRUD | Done |
| Builder + drag reorder + live preview | Done |
| Public one-question-at-a-time flow | Done |
| Logic jumps | Done |
| Themes + dark mode | 30 presets |
| Results summary + response detail | Done |
| Partial responses + completion rate | Done |
| CSV export | Done |
| File uploads (database-backed) | Done |
| Respondent motion + transitions | Done |
| Random typeform generator + templates | Done |
| Backend tests | 26 passing |
| Frontend production build | Passing |
| Mobile layout verification | Done at 390/820/1440 px |
| README / architecture / API docs | Done |
| Public GitHub repository | Published |
| Vercel Services config + binding | Done |
| Hosted demo | Live at typeform.shees.dev |

## Milestones

### 1. Requirements and architecture — done

- Read the brief and listed every must-have and bonus.
- Chose Next.js App Router + FastAPI + SQLite to match the required stack while
  keeping setup to two commands.
- Chose one seeded creator (`Maya Chen`, id `1`) and no auth, as allowed by the
  brief.
- Sketched the six-table schema and the partial-response lifecycle before
  writing code.
- Decided on `/f/{slug}` as the public frontend route; FastAPI serves only the
  API and uploaded files, so the public link is a real frontend experience.

### 2. Backend — done

- SQLAlchemy models: `creators`, `forms`, `questions`, `logic_jumps`,
  `responses`, `answers`, with cascades and uniqueness constraints.
- SQLite foreign keys enabled on every connection.
- Pydantic schemas for forms, questions, jumps, answers, and uploads.
- Routers:
  - `creator` — default profile.
  - `forms` — CRUD, duplicate, publish, unpublish, counts.
  - `questions` — add, edit, reorder, delete, replace jumps.
  - `public` — published form, start, autosave, complete.
  - `responses` — summary, list, detail, CSV export.
  - `uploads` — 4 MB, extension whitelist, sanitized names.
- Validation split into reusable functions for all nine question types.
- Completion validates the **reachable path**, so a required question skipped by
  a logic jump does not block the response.
- Seed data: two published forms (one with a real jump and six responses, four
  completed + two partial) and one draft form with a distinct theme.
- 16 pytest tests, including skipped-required logic, jump persistence, partial
  autosave, publish restrictions, summary numbers, and CSV.

### 3. Frontend foundation — done

- Next.js 16 + React 19 + TypeScript, no extra runtime dependencies.
- Plain CSS split into `dashboard.css`, `builder.css`, `filler.css`,
  `results.css`, all imported once in the root layout.
- Shared components: inline SVG icon set, logo, toast provider, modal, confirm
  dialog, theme toggle, status badge, local-time renderer.
- Typed API client and shared types.
- Dark mode applied before hydration, saved in `localStorage` under `tf-theme`,
  falling back to the OS preference.
- Dashboard with search, status filter, create/rename/duplicate/delete, publish,
  and a share dialog with link, copy, and iframe embed code.
- Coming-soon pages for templates, integrations, and settings placeholders.

### 4. Builder — done

- Three-column Typeform-style layout: outline, editor, live preview/theme/logic.
- Drag-and-drop reordering with an accessible fallback (move up/down buttons in
  the outline menu).
- Add menu for all nine question types.
- Question editor: title, description, required switch, options, rating scale.
- Theme panel: a compact current-theme row opens a 30-preset theme picker, plus
  accent color, background gradient, font, and thank-you copy.
- Logic panel: destinations per choice, including "End form".
- Preview simulator with desktop/mobile frame, keyboard advance, and no API
  writes.
- Debounced autosave with pending-save flush before navigation and a
  saving/saved/failed indicator.
- Question order saved immediately after drop.
- New forms start with "What's your name?" to match Typeform.

### 5. Public respondent flow — done

- Welcome screen with form title, description, question count, and estimated time.
- One question per screen, slide/fade transitions respecting reduced motion.
- Progress bar and "question x of y" label.
- Keyboard: Enter advances, Shift+Enter adds a newline in long text, arrows
  navigate, Escape goes back.
- Client validation mirrors the server for all nine types.
- Partial response started on Start; each advance autosaves current answers.
- Back navigation follows a history stack, so it returns to the previous **seen**
  question after a jump instead of the raw previous index.
- Final answer is included in the completion payload.
- Thank-you screen uses the form's custom title/message; restart works.
- Unpublished/missing forms show a friendly unavailable page instead of a crash.
- File upload question uploads immediately, shows progress, and stores the URL.

### 6. Results — done

- Summary tab: started, completed, partial, completion rate ring, average time,
  and a per-question breakdown.
- Choice/yes-no/rating bars with counts and percentages; rating average.
- Recent text answers and file download links.
- Responses tab: search, status filter, table, click-through.
- Response detail page with every question in order and unanswered markers.
- CSV export from both tabs.
- Share and edit actions; responsive layout on mobile.

### 7. Polish and verification — done

- Server pages wrapped with `React.cache()` so metadata and page bodies share
  one API request.
- Fixed double-start on the welcome screen when Enter was pressed while the Start
  button had focus (start lock + target guard).
- Navigation history and final-answer snapshot fixed in the respondent flow.
- Removed a redundant footer keyboard hint that overlapped small screens.
- Added labels to icon-only builder/results actions and the required switch.
- Escaped the share embed code's URL and title.
- Verified dark mode, mobile dashboard/builder/filler/results/responses, response
  detail, and the full respondent walkthrough through a logic jump.

### 8. Vercel Services deployment configuration — done

- Added root `vercel.json` with two services: `backend` (FastAPI) and
  `frontend` (Next.js).
- Public paths: `/api/*` and `/uploads/*` go to the backend; every other path
  goes to the frontend. The backend has no public route of its own.
- Added a frontend service binding to `backend` with
  `env: "BACKEND_URL"`. Server-side Next.js fetches read the injected URL; the
  browser uses same-origin relative paths.
- Changed the API client to separate the public base URL (browser, CSV, file
  links) from the bound server base URL.
- Added an explicit Vercel entrypoint, `app.main:app`, so the service loads the
  existing FastAPI package without a shim file.
- Replaced the `StaticFiles` upload mount with a normal FastAPI file route so
  runtime uploads reach the function instead of Vercel's build-time CDN.
- Made the data folder writable on Vercel (`/tmp/formstudio`), while local
  development keeps `backend/data`.
- Verified a production build with no `NEXT_PUBLIC_API_URL`: server-rendered
  pages loaded through `BACKEND_URL` and the client bundle used relative URLs.
- The project owner confirmed the final topology on 2026-12-09: service names,
  roots, `/api` + `/uploads` public paths, the frontend → backend
  `BACKEND_URL` binding, and temporary SQLite in `/tmp` for the hosted demo.
  The Vercel project will be imported from the dashboard.

### 9. Respondent motion and transitions — done

- Added a real outgoing/incoming question transition: forward answers leave
  upward and enter from below; Back reverses the motion.
- Staggered the question heading, answer field, controls, and each choice or
  rating button so the screen assembles instead of appearing all at once.
- Animated the welcome and ending screens in sequence, added a drawn checkmark
  and a single ripple on the completion screen, and added drifting background
  light that respects each theme's colors.
- Smoothed the progress bar, added hover/press feedback and a light sweep to the
  primary button, animated selected checks, uploads, dropzone hover, and error
  messages.
- Kept the transition timer short (210 ms) and disabled the OK/Back controls
  while a question is leaving. The global
  `prefers-reduced-motion: reduce` rule collapses every animation and the JS
  timer to zero.
- Fixed a partial-answer/completion race found during browser testing. The final
  submit no longer fires a background partial PATCH, and the PATCH endpoint
  retries once after a concurrent insert, then returns `409` if the response is
  already completed.
- Verified TypeScript and the production build after the motion pass.

### 10. Lost-session completion and interaction polish — done

- Found the live submission error: Vercel Functions use a per-instance
  `/tmp/formstudio/app.db`, so a response started on one instance could land on
  another instance at completion and return `Response session not found`.
- Added `POST /api/public/forms/{slug}/responses/complete`, which records the
  full answer set without requiring the original response row. The browser
  retries this endpoint only when the normal completion returns `404`.
- Treat `409 already submitted` as a successful completion, so retrying a
  finished response does not show an error.
- Pressing Back from the first question no longer abandons the started response;
  pressing Start again resumes the same session instead of creating a new
  partial.
- Added focus trapping and focus restoration to modals, the dashboard card menu,
  and the mobile navigation drawer. Card and add-question menus now support
  Escape and arrow keys.
- Results tab state is reflected in `?tab=responses`, so refresh and shared links
  open the intended tab.
- Added a before-unload guard while builder edits are queued or unsaved and fixed
  file-upload errors not resetting the file input.
- Verified 18 browser behaviors covering session reuse, completion, results URL
  state, keyboard menus, modal/nav focus traps, mobile controls, and console
  errors.
- Verified the fallback on the live deployment by forcing the normal completion
  request to an unknown session id: the browser received the 404, retried by
  slug, and showed the thank-you screen. Temporary verification forms and
  responses were deleted afterward.

### 11. Shared storage for forms and uploads — done

- Reproduced the live `Form not found` error: a created form existed only on
  the Vercel instance that handled the POST, while the builder page and save
  requests landed on other instances with separate `/tmp` SQLite files.
- Added Postgres support through `DATABASE_URL`, with Vercel Postgres'
  `POSTGRES_URL` as a fallback. Provider URLs are normalized to the psycopg 3
  driver; SQLite remains the zero-setup local default.
- Made schema creation and demo seeding safe when two cold instances start
  against the same empty database at once.
- Moved uploaded file bytes into a `stored_files` table, so `/uploads/{name}`
  resolves on any instance. The 4 MB limit and extension checks are unchanged.
- Added `/api/health` database reporting and a Postgres DDL compilation test.
- Verified locally: form create/edit saves, upload-and-serve, and uploaded files
  surviving a backend restart.
- Verified with two backend processes sharing one Postgres database: a form
  created on one instance was read and edited on the other, and an upload from
  one instance was served by the other.
- The hosted deployment needs one environment step: connect a Postgres database
  in Vercel or set `DATABASE_URL`, then redeploy.

### 12. Random typeform generator — done

- Added a **Randomise** button to the builder top bar. It creates a brand-new
  draft and opens it, so the form currently being edited is never overwritten.
- Added `POST /api/forms/randomise`: no request body, returns a complete draft
  with four to six questions, mixed types, options, required flags, rating
  scales, a random theme/font, and thank-you copy.
- Content comes from a curated library of **40 form concepts** and **24 themes**,
  so every run reads like a real form instead of random placeholder text. The
  library covers feedback, RSVPs, applications, surveys, bookings, signups,
  community groups, and more.
- The Design panel now shows all **24 random themes** as named, selectable
  presets alongside the six original presets, for **30 themes** in total. The
  active palette is highlighted and scrolled into view, and the swatch grid
  scrolls inside the panel so the color and font controls stay within reach.
- Optional bundled questions are dropped between runs, and some generated forms
  include a `No` logic jump that ends the form early.
- Added a second action, **Replace this form**, behind a split-button menu. It
  asks for confirmation because it clears the current questions and responses,
  then keeps the form id, slug, and public link.
- Added **Randomise** to the dashboard as well, so a creator can start from a
  random form without opening the builder first.
- Navigation is now save-aware: randomise, replace, publish, share-publish, back,
  and results wait for queued edits. A failed save is retried on the next
  attempt and blocks navigation with a clear message instead of silently
  abandoning changes.
- Added generator-invariant tests across 80 seeded runs, a library-variety test,
  an API create/read/edit/delete test, and an in-place replace test that verifies
  old responses are cleared.
- Browser audits: **21/21** checks for the original randomise flow and **18/18**
  checks for the dashboard action, split-button menu, replace confirmation,
  failed-save gate, retry, and mobile menu placement.
- Refreshed the dashboard and builder screenshots to show the new controls.

## Decisions log

| Decision | Why |
| --- | --- |
| No auth, creator id `1` | Explicitly allowed; keeps the review focused on forms |
| Public response UUID | Prevents enumerating or editing other people's drafts |
| Partial row created on Start | Gives real completion-rate data and a stable autosave handle |
| Answers as strings | One table handles every question type; type rules validate values |
| JSON `options` / `settings` | Simple SQLite schema, flexible per-type settings |
| `target_question_id = NULL` means end | Avoids a separate jump-type column and keeps rules readable |
| Server follows jumps for required checks | Otherwise a hidden required question could permanently block submission |
| Backend-owned validation | Client validation is convenience only; crafted requests cannot cheat |
| No client data library | Fewer dependencies, smaller bundle, explicit code |
| Per-form theme stored on `forms` | One theme per form is all the brief needs |
| Uploads stored in the database | No object-storage credentials; links work across serverless instances at the 4 MB cap |
| `force-dynamic` data pages | Data changes with every save; caching would show stale forms |
| `React.cache()` rather than HTTP cache | Deduplicates within one request without stale cross-request data |
| Vercel service binding for server calls | Keeps the backend internal and avoids hardcoded hostnames |
| Same-origin `/api` for browser calls | No CORS or public backend URL; matches the Vercel rewrites |
| `/tmp` data folder on Vercel | The deployment filesystem is read-only; this keeps the demo bootable |
| Postgres via `DATABASE_URL` | Serverless instances must share one durable database for forms and edits to exist everywhere |
| Stateless completion fallback | Still protects the SQLite `/tmp` fallback when a submission lands on an instance that never saw the start request |
| Randomise creates a new draft | Generating should never overwrite the form or responses the creator is already working on |
| Replace is explicit and confirmed | Overwriting a form in place is useful, but clearing its questions and responses must never happen on a stray click |
| Navigation waits for saves | Leaving the builder before queued edits land silently loses work when the network fails |
| Curated random templates | Forty concepts keep randomness useful: every generated form still reads like a real request |

## Verification log

### Backend

```text
cd backend
.\.venv\Scripts\python -m pytest -q
26 passed, 1 warning in 2.42s
```

Covered by tests:

- creator and form listing shapes
- form creation with starter question, rename, duplicate, delete
- random library variety and generator invariants across 80 seeded runs
- randomise endpoint creation/edit flow and in-place replace with response cleanup
- publish/unpublish and public visibility
- question add/edit/reorder/delete and validation
- option cleaning and defaults
- public start, autosave, completion
- required validation on completion
- required question skipped by a jump is not required
- invalid email/number/choice/rating rejection
- duplicate submission conflict
- stateless completion by slug after the original session is lost
- summary counts, completion rate, choice counts, rating average
- response detail and CSV export
- upload rejection, database storage, and serving
- Postgres URL normalization and DDL compilation

Test database: `backend/tests/test_app.db` via `DATABASE_URL`; the demo database
is never touched.

### Frontend

```text
cd frontend
npm.cmd run build
✓ Compiled successfully
✓ Finished TypeScript
✓ Generating static pages (3/3)
```

Routes are all dynamic except `/_not-found` and `/icon.svg`; the build does not
require the API to be running.

### Vercel-mode check

- Temporarily hid `frontend/.env.local` and rebuilt the frontend.
- Started production with only `BACKEND_URL=http://127.0.0.1:8000` set.
- `/`, `/f/customer-feedback`, `/forms/1`, and `/forms/1/results` returned 200.
- The server bundle read `process.env.BACKEND_URL`; the browser bundle used
  same-origin `/api` paths and contained no localhost API URL.
- Restored `.env.local` and rebuilt for normal local development.

### Manual browser checks

Screenshots captured with headless Chrome DevTools device emulation:

| Screen | Widths | Result |
| --- | --- | --- |
| Dashboard | 1440, 390 | No horizontal overflow; cards and nav adapt |
| Builder | 1440, 820, 390 | Panels stack; preview opens as an overlay |
| Public form | 1440, 390 | Welcome and question screens fit, no overflow |
| Results summary | 1440, 390 | Stats and breakdowns stack |
| Responses table | 1440, 390 | Filters wrap, table scrolls inside its card |
| Response detail | 1440, 390 | Answers readable in order; no overflow |
| Dark mode | 1440 | Dashboard and results contrast correct |

Interaction audit with headless Chrome (`18/18` checks):

```text
Back + Start reuses the response session
Full respondent flow completes and stores one response
Results tab writes and restores ?tab=responses
Card menu opens, closes on Escape, and restores focus
Modal traps Tab focus and restores focus on close
Mobile navigation traps Tab focus and closes on Escape
Mobile builder keeps Add question visible; no horizontal overflow
No console or page errors
```

Randomise audit with headless Chrome (`21/21` checks):

```text
Button is visible with tooltip; takes keyboard focus
Enter activates a disabled "Randomising" loading state
Navigation opens a new draft with 4–6 questions and several types
Builder title and outline match the generated form
Toast confirms creation; preview and tablet/mobile layouts render
Mobile Randomise creates a separate new draft
No horizontal overflow at 1440, 1024, or 390 px
No console or page errors
```

Extended randomise audit with headless Chrome (`18/18` checks):

```text
Dashboard Randomise opens a new draft
Menu opens from the keyboard, focuses, arrows, and restores focus on Escape
Replace asks for confirmation; Cancel leaves the form untouched
Replace keeps the same id and public link and installs a new question set
Failed save blocks navigation and shows "Not saved"
Retry saves the queued edit before navigating
Mobile split control and menu stay inside a 390 px viewport
No unexpected console or page errors
```

Theme picker audit with headless Chrome (`18/18` checks):

```text
Design panel shows the current theme in one compact row, not a 30-swatch grid
The row opens a wide picker dialog listing all 30 themes, including the 24 random themes
Choosing a theme saves its palette and moves the single active highlight
Escape and Done close the picker and return focus to the theme row
Mobile picker uses two columns, scrolls inside the dialog, and keeps Done visible
Desktop and 390 px layouts have no horizontal overflow
No unexpected console or page errors
```

Respondent walkthrough (seeded Customer Feedback):

```text
start                                     1 / 6  rating
after rating                              2 / 6  long text
after long text                           3 / 6  multiple choice
after choice                              4 / 6  yes/no
after yes/no (jump applied)               6 / 6  "What could we do better?"
submit                                    ending "Thanks for your feedback!"
```

This confirms the seeded jump skips the email question, the progress label
reflects the actual question index, and the completion succeeds with the final
answer included.

Smoke-tested routes while both servers ran:

- `/`
- `/f/customer-feedback`
- `/f/launch-waitlist`
- `/f/event-registration` (draft → unavailable state)
- `/forms/1`
- `/forms/1/results`
- `/forms/1/results/1`
- `/settings`, `/templates`, `/integrations`
- `/api/health` → `{"status":"ok","database":"sqlite"}`

## Repository history

Commits are intentionally small and reviewable:

```text
chore: initialize repository
feat(backend): add FastAPI API, SQLite schema, seed data, and tests
fix(backend): validate only questions reachable through logic jumps
Add Next.js frontend foundation and dashboard
Add public conversational form flow
Add drag-and-drop form builder with logic and themes
Add results summary, response list, detail, and CSV export
Add Escape keyboard shortcut to respondent flow
Add README, architecture diagrams, API reference, and build log
Cancel pending question saves when deleting a question
Update build log with final commits
Simplify logic diagram label for Mermaid compatibility
Add public repository link
Add Vercel multi-service configuration
Use Vercel service binding and writable data paths
Document Vercel Services deployment and storage limits
Record Vercel-mode verification in the build log
Confirm final Vercel topology in the build log
Add motion and transitions to the respondent flow
Prevent partial-answer saves from racing completion
Make response completion resilient to lost sessions
Improve keyboard access and interaction polish
Polish mobile builder navigation and filter semantics
Use a shared database and database-backed uploads
Add random typeform generator to the builder
Correct random logic frequency in docs
Expand random templates and add replace flow
Add dashboard randomise and guard unsaved navigation
Refresh screenshots and simplify the README
Expose the full theme library in the builder
Move theme presets into a picker dialog
```

## Known limitations

- **Vercel needs a shared database.** Set `DATABASE_URL` (or connect Vercel
  Postgres so `POSTGRES_URL` is injected) before testing form edits on the
  hosted demo. Without it, the SQLite fallback stays in per-instance `/tmp` and
  forms can return `Form not found` when a later request hits another instance.
- **No auth or team accounts.** Anyone with the app URL reaches the creator
  dashboard (single creator). Public forms still need no login.
- **Uploads are unscanned database rows.** Extension + size checks only; use
  object storage if the app grows beyond the 4 MB demo cap.
- **Jumps use one rule per answer value.** No compound conditions, AND/OR groups,
  or question piping.
- **Partial responses save on advance**, not on every keystroke, to avoid write
  spam.
- **The seeded response count includes partials** in "started", so completion
  rate is 67% rather than 100%.

## If I continued

1. Connect Postgres to the Vercel project, redeploy, and confirm
   `/api/health` reports `"database":"postgresql"`, then retest create/edit
   across several requests.
2. Move uploads to object storage if files larger than 4 MB are needed.
3. Add screenshots of dark mode and the logic panel to the README.
4. Add authentication and true multi-creator ownership.
5. Add compound logic rules and hidden fields.
6. Move the browser audits into the repository as an npm script.
