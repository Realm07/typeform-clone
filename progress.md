# Build progress

A running record of what was built, why, and how it was verified. This is not a
copy of the README; it is the project log.

**Status: feature-complete locally. Remaining deliverable: deploy and replace the
hosted-demo placeholder in the README.**

## At a glance

| Area | State |
| --- | --- |
| Backend API + SQLite schema | Done |
| Seed data | Done |
| Dashboard / form CRUD | Done |
| Builder + drag reorder + live preview | Done |
| Public one-question-at-a-time flow | Done |
| Logic jumps | Done |
| Themes + dark mode | Done |
| Results summary + response detail | Done |
| Partial responses + completion rate | Done |
| CSV export | Done |
| File uploads | Done |
| Backend tests | 16 passing |
| Frontend production build | Passing |
| Mobile layout verification | Done at 390/820/1440 px |
| README / architecture / API docs | Done |
| Public GitHub repository | Published |
| Hosted demo | Not deployed (needs cloud account) |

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
  - `uploads` — 5 MB, extension whitelist, sanitized names.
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
- Theme panel: presets, accent color, background gradient, font, and thank-you
  copy.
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
| Local file storage | Avoids cloud credentials and keeps demo self-contained |
| `force-dynamic` data pages | Data changes with every save; caching would show stale forms |
| `React.cache()` rather than HTTP cache | Deduplicates within one request without stale cross-request data |

## Verification log

### Backend

```text
cd backend
.\.venv\Scripts\python -m pytest -q
16 passed, 1 warning in 1.18s
```

Covered by tests:

- creator and form listing shapes
- form creation with starter question, rename, duplicate, delete
- publish/unpublish and public visibility
- question add/edit/reorder/delete and validation
- option cleaning and defaults
- public start, autosave, completion
- required validation on completion
- required question skipped by a jump is not required
- invalid email/number/choice/rating rejection
- duplicate submission conflict
- summary counts, completion rate, choice counts, rating average
- response detail and CSV export
- upload rejection and acceptance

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

### Manual browser checks

Screenshots captured with headless Chrome DevTools device emulation:

| Screen | Widths | Result |
| --- | --- | --- |
| Dashboard | 1440, 390 | No horizontal overflow; cards and nav adapt |
| Builder | 1440, 820, 390 | Panels stack; preview opens as an overlay |
| Public form | 1440, 390 | Welcome and question screens fit, no overflow |
| Results summary | 1440, 390 | Stats and breakdowns stack |
| Responses table | 1440, 390 | Filters wrap, table scrolls inside its card |
| Response detail | 1440 | Answers readable in order |
| Dark mode | 1440 | Dashboard and results contrast correct |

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
- `/api/health` → `{"status":"ok"}`

## Repository history

Commits are intentionally small and reviewable:

```text
38d495d chore: initialize repository
2102890 feat(backend): add FastAPI API, SQLite schema, seed data, and tests
f890126 fix(backend): validate only questions reachable through logic jumps
cd7d0da Add Next.js frontend foundation and dashboard
b6c2a97 Add public conversational form flow
3647f77 Add drag-and-drop form builder with logic and themes
5a68401 Add results summary, response list, detail, and CSV export
b7626a3 Add Escape keyboard shortcut to respondent flow
0cdd0bd Add README, architecture diagrams, API reference, and build log
15efaf8 Cancel pending question saves when deleting a question
```

## Known limitations

- **No hosted demo yet.** The build environment had no Vercel/Render/EC2
  credentials. Deployment steps are in the README; add the URL at the top of the
  README once live.
- **SQLite storage.** Fine for a demo on one instance; a persistent disk is
  required on hosts with ephemeral filesystems.
- **No auth or team accounts.** Anyone with the app URL reaches the creator
  dashboard (single creator). Public forms still need no login.
- **Uploads are unscanned local files.** Extension + size checks only.
- **Jumps use one rule per answer value.** No compound conditions, AND/OR groups,
  or question piping.
- **Partial responses save on advance**, not on every keystroke, to avoid write
  spam.
- **The seeded response count includes partials** in "started", so completion
  rate is 67% rather than 100%.

## If I continued

1. Deploy the backend (persistent disk) and frontend, add the demo URL, verify
   CORS and uploads in production.
2. Add screenshots of dark mode and the logic panel to the README.
3. Add authentication and true multi-creator ownership.
4. Add Postgres/object storage for multi-instance deployment.
5. Add compound logic rules and hidden fields.
6. Add browser-level end-to-end tests for the builder and filler.
