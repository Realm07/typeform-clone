# API reference

Base URL: `http://127.0.0.1:8000`

- All endpoints are JSON unless noted.
- Creator endpoints assume the seeded creator (`id = 1`); there is no auth token.
- Public respondent endpoints are anonymous and only work for published forms.
- Timestamps are ISO 8601 UTC strings, for example `2026-12-09T10:15:30Z`.
- Interactive docs: `GET /api/docs` · OpenAPI schema: `GET /api/openapi.json`
- Health: `GET /api/health` → `{"status": "ok", "database": "sqlite"}` (or
  `"postgresql"` when a shared database is configured)

## Errors

| Status | Meaning | Typical body |
| --- | --- | --- |
| `400` | Invalid business request (empty title, unsupported file, no questions to publish) | `{"detail": "..."}` |
| `404` | Form/question/response not found, or public form not published | `{"detail": "..."}` |
| `409` | Response already submitted, or form no longer accepting responses | `{"detail": "..."}` |
| `413` | Upload larger than 4 MB | `{"detail": "Files must be 4 MB or smaller."}` |
| `422` | Pydantic shape error or answer validation error | `{"detail": {"message": "...", "question_id": 4}}` |

The frontend's `getErrorMessage()` understands both string details and
`{message, question_id}` details.

## Creator

### `GET /api/creator`

Returns the default creator.

```json
{
  "id": 1,
  "name": "Maya Chen",
  "email": "maya@formstudio.co",
  "created_at": "2026-10-10T09:00:00Z"
}
```

## Forms

### `GET /api/forms`

Dashboard list, newest updated first. Includes counts and the first two question
titles for card previews.

```json
[
  {
    "id": 1,
    "title": "Customer Feedback",
    "description": "Tell us how we did.",
    "slug": "customer-feedback",
    "status": "published",
    "theme_color": "#191919",
    "background_color": "#fff8f1",
    "background_color_2": "#ffe9d6",
    "font_family": "sans",
    "question_count": 6,
    "response_count": 4,
    "partial_count": 2,
    "preview_questions": [
      "How would you rate your experience with us?",
      "What did you like most about your visit?"
    ],
    "created_at": "2026-11-02T08:00:00Z",
    "updated_at": "2026-12-08T17:20:00Z"
  }
]
```

| Field | Notes |
| --- | --- |
| `response_count` | Completed responses only |
| `partial_count` | Started but not submitted |
| `preview_questions` | Up to the first two question titles |

### `POST /api/forms`

Creates a draft form and a starter short-text question, "What's your name?".

```json
{ "title": "Q1 Customer Survey", "description": "Optional description" }
```

`201 Created` → full form document (same shape as `GET /api/forms/{id}`).

### `POST /api/forms/randomise`

Creates a complete draft from the curated random form library. No request body.

The new form gets a random title, theme, font, thank-you copy, and four to six
questions with mixed types, options, required flags, and rating scales. Some
generated forms also include a `No` logic jump that ends the form early.

`201 Created` → the new full form document.

### `POST /api/forms/{form_id}/randomise`

Replaces an existing form's content with a fresh random typeform. No request
body.

The form keeps its `id`, `slug`, `status`, and public link, but its questions and
any collected responses are deleted first because they describe the old content.
Title, description, theme, thank-you copy, questions, options, and logic jumps are
then replaced.

`200 OK` → the updated full form document.

### `GET /api/forms/{form_id}`

Full form document with ordered questions and jumps.

```json
{
  "id": 1,
  "title": "Customer Feedback",
  "description": "Tell us how we did.",
  "slug": "customer-feedback",
  "status": "published",
  "theme_color": "#191919",
  "background_color": "#fff8f1",
  "background_color_2": "#ffe9d6",
  "font_family": "sans",
  "thank_you_title": "Thanks for your feedback!",
  "thank_you_message": "We read every response.",
  "created_at": "2026-11-02T08:00:00Z",
  "updated_at": "2026-12-08T17:20:00Z",
  "published_at": "2026-11-02T08:05:00Z",
  "questions": [
    {
      "id": 1,
      "form_id": 1,
      "type": "rating",
      "title": "How would you rate your experience with us?",
      "description": "",
      "required": true,
      "position": 0,
      "options": [],
      "settings": { "scale": 5 },
      "jumps": []
    }
  ]
}
```

### `PATCH /api/forms/{form_id}`

Every field is optional. Send only what changed. Bumps `updated_at`.

```json
{
  "title": "Customer Feedback 2026",
  "theme_color": "#1f6feb",
  "background_color": "#ffffff",
  "background_color_2": null,
  "font_family": "serif",
  "thank_you_title": "Thanks!",
  "thank_you_message": "We'll be in touch."
}
```

- Colors must be `#rrggbb`.
- `font_family` is `sans`, `serif`, or `mono`.
- `background_color_2: null` removes the gradient.
- Empty title is rejected with `400`.
- Returns the full form document.

### `DELETE /api/forms/{form_id}`

Deletes the form, its questions, jumps, responses, and answers.
Returns `{"deleted": true}`.

### `POST /api/forms/{form_id}/duplicate`

Copies the form, every question, and every jump. The copy is a draft with a
unique slug and the title suffix ` (copy)`.

`201 Created` → the new full form document. Response data is not copied.

### `POST /api/forms/{form_id}/publish`

Sets `status` to `published` and fills `published_at` if empty. Requires at least
one question (`400` otherwise). Idempotent. Returns the full form document.

The public URL is built by the frontend as `/f/{slug}`; the API does not return a
URL field.

### `POST /api/forms/{form_id}/unpublish`

Sets `status` to `draft`. Existing responses are kept. Returns the full form.

## Questions

All question routes are nested under an owned form. Updating or deleting a
question that does not belong to the form returns `404`.

### `POST /api/forms/{form_id}/questions`

```json
{
  "type": "multiple_choice",
  "title": "How did you hear about us?",
  "description": "Pick the closest match.",
  "required": true,
  "options": ["A friend", "Search", "Social"],
  "settings": {}
}
```

- `type` is required and must be one of the nine supported types.
- A blank title falls back to a friendly default per type.
- Choice types get default options if none are supplied; empty option strings are
  removed.
- Rating settings accept `{"scale": 5 | 7 | 10}`.
- New questions are appended at the end.
- `201 Created` → question document.

### `PATCH /api/forms/{form_id}/questions/{question_id}`

All fields optional: `type`, `title`, `description`, `required`, `options`,
`settings`, `jumps`.

Changing to a choice type ensures options exist. Sending `jumps` replaces all
jump rules for that question in one transaction:

```json
{
  "jumps": [
    { "value": "Yes", "target_question_id": 5 },
    { "value": "No", "target_question_id": null }
  ]
}
```

- `target_question_id: null` means end the form.
- Targets must belong to the same form, otherwise `400`.
- One rule per value is enforced.
- Sending `jumps: []` clears branching.
- Jumps pointing at the edited question are removed automatically.

Returns the updated question document.

### `PUT /api/forms/{form_id}/questions/order`

```json
{ "question_ids": [4, 2, 8, 1] }
```

The list must contain exactly the form's question ids, once each. Returns
`{"reordered": true}`.

### `DELETE /api/forms/{form_id}/questions/{question_id}`

Deletes the question, its jumps, and answers that referenced it. Jumps elsewhere
that targeted it become "next question". Returns `{"deleted": true}`.

## Public respondent flow

### `GET /api/public/forms/{slug}`

Returns the full form document (same shape as the creator `GET`) only when
`status = published`. Otherwise `404` with a friendly message. No auth required.

### `POST /api/public/forms/{slug}/responses`

Starts a partial response. No body.

```json
{
  "public_id": "8f14e45f-ceea-467f-9c0e-5a3f4b2c1d77",
  "started_at": "2026-12-09T10:15:30Z"
}
```

`201 Created`. `public_id` is the only handle used by the respondent for later
writes.

### `PATCH /api/public/responses/{public_id}/answers`

Autosaves answers. Format validation is enforced, but **required is not**, so a
respondent can leave a draft blank while moving around.

```json
{
  "answers": [
    { "question_id": 1, "value": "5" },
    { "question_id": 2, "value": "Great coffee" }
  ]
}
```

- Unknown question ids are ignored.
- Existing answers are updated; new ones are inserted.
- Empty strings are not stored.
- Returns `{"saved": 2}`.
- `409` if the response is already completed or the form is no longer published.
- `422` for invalid values with `detail.question_id`.

### `POST /api/public/responses/{public_id}/complete`

Final submission. The request contains every answer collected on the path:

```json
{
  "answers": [
    { "question_id": 1, "value": "5" },
    { "question_id": 3, "value": "No" }
  ]
}
```

Server checks, in order:

1. Response is not already completed and the form is still published (`409`).
2. Each supplied value is valid for its question type (`422`).
3. Required questions on the reachable logic path are answered (`422`).
4. Partial answers are replaced with the final cleaned set.
5. `status = completed`, `submitted_at = now`.

Success:

```json
{
  "status": "completed",
  "submitted_at": "2026-12-09T10:16:12Z",
  "thank_you_title": "Thanks for your feedback!",
  "thank_you_message": "We read every response."
}
```

### `POST /api/public/forms/{slug}/responses/complete`

Stateless completion fallback for deployments where function instances do not
share a database. With `DATABASE_URL` set, every instance sees the same response
and this route is not needed. It protects the SQLite `/tmp` fallback, where a
submission can land on an instance that never saw the start request and no
longer knows the original `public_id`.

The frontend calls this route only after the normal completion returns `404`. It
sends the same full answer set. The server looks up the published form by slug,
applies the same validation, creates a completed response, and returns the same
payload. Responses created this way have `started_at = submitted_at`, since the
original start time is unavailable.

## Results

These routes are creator-facing; only forms owned by creator `1` are accessible.

### `GET /api/forms/{form_id}/summary`

```json
{
  "started_responses": 6,
  "total_responses": 4,
  "partial_responses": 2,
  "completion_rate": 67,
  "average_seconds": 220,
  "questions": [
    {
      "question_id": 1,
      "title": "How would you rate your experience with us?",
      "description": "",
      "type": "rating",
      "required": true,
      "answered_count": 4,
      "choices": [
        { "label": "1", "count": 0, "percent": 0 },
        { "label": "2", "count": 0, "percent": 0 },
        { "label": "3", "count": 0, "percent": 0 },
        { "label": "4", "count": 1, "percent": 25 },
        { "label": "5", "count": 3, "percent": 75 }
      ],
      "text_answers": [],
      "average": 4.8,
      "scale": 5
    }
  ]
}
```

- Summary uses **completed** responses only.
- Choice counts include every configured option, even when the count is zero.
- Yes/no always shows Yes and No.
- Rating builds `1..scale`, adds `average`, and keeps the scale.
- Text-like types return up to 12 recent non-empty answers.
- `completion_rate` = completed / started, rounded to a whole percent.
- `average_seconds` is the mean completion duration, rounded.

### `GET /api/forms/{form_id}/responses`

All responses, newest `started_at` first.

```json
[
  {
    "id": 12,
    "public_id": "8f14e45f-ceea-467f-9c0e-5a3f4b2c1d77",
    "status": "completed",
    "started_at": "2026-12-09T10:15:30Z",
    "submitted_at": "2026-12-09T10:16:12Z",
    "duration_seconds": 42,
    "answer_count": 5
  }
]
```

`duration_seconds` and `submitted_at` are `null` for partial responses.

### `GET /api/forms/{form_id}/responses/{response_id}`

Full response in form question order. Unanswered questions have `null` values.

```json
{
  "id": 12,
  "form_id": 1,
  "form_title": "Customer Feedback",
  "status": "completed",
  "started_at": "2026-12-09T10:15:30Z",
  "submitted_at": "2026-12-09T10:16:12Z",
  "duration_seconds": 42,
  "answers": [
    {
      "question_id": 1,
      "question_title": "How would you rate your experience with us?",
      "question_type": "rating",
      "position": 0,
      "options": [],
      "value": "5"
    }
  ]
}
```

`404` if the response does not belong to that form.

### `GET /api/forms/{form_id}/responses/export`

Downloads a UTF-8 CSV named `{form-title}-responses.csv`.

Columns: `Response`, `Status`, `Started at`, `Submitted at`,
`Duration (seconds)`, then one `Q{n}. {title}` column per question. Answer cells
are plain values; empty when unanswered. A UTF-8 BOM is included so Excel opens
accented characters correctly.

## Uploads

### `POST /api/public/uploads`

Multipart form upload with a single field named `file`.

- Max size: 4 MB (`413`), chosen to stay under Vercel's request body limit
- Extensions: `.png .jpg .jpeg .gif .webp .pdf .doc .docx .xls .xlsx .csv .txt .zip`
- Stored as bytes in the `stored_files` table with a random prefix and a
  sanitized name, so any backend instance can serve it
- Served by FastAPI from `/uploads/{stored_name}` (a normal route, not a
  build-time static mount) with a long-lived immutable cache header

```json
{
  "url": "/uploads/a1b2c3d4e5-q4-report.pdf",
  "name": "Q4 report.pdf",
  "size": 183402
}
```

The respondent flow stores the returned `url` as the answer value. Files are not
virus-scanned; this is a demo implementation.

## File-upload answers

The value is the URL returned by the upload endpoint. The frontend prefixes
relative URLs with `NEXT_PUBLIC_API_URL`, so results can download files hosted on
a different origin than the Next.js app.

## Quick cURL examples

```bash
# List forms
curl http://127.0.0.1:8000/api/forms

# Create a form
curl -X POST http://127.0.0.1:8000/api/forms \
  -H "Content-Type: application/json" \
  -d '{"title":"New survey"}'

# Add a yes/no question
curl -X POST http://127.0.0.1:8000/api/forms/1/questions \
  -H "Content-Type: application/json" \
  -d '{"type":"yes_no","title":"Are you coming?","required":true}'

# Start a public response
curl -X POST http://127.0.0.1:8000/api/public/forms/customer-feedback/responses

# Export responses
curl -OJ http://127.0.0.1:8000/api/forms/1/responses/export
```
