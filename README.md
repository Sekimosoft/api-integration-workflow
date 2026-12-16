# API Integration Workflow

## V2 · API Integration Workflow

Map lead fields, preview the output, then run the workflow. Choose a timeout to practice retrying a failed delivery. No external requests are sent by the mapping engine. Use fictional records only. This workspace runs in the browser and persists in localStorage across normal restarts. Tabs must reload after a conflicting edit. Clearing site data removes local records. No account, cross-device sync or shared storage. Export before restoring samples. All rates and timings are calculated from local operations. The separate API walkthrough retains the existing backend and Japanese interface.

### English walkthrough

[Open the sample](https://api-integration-workflow-web.onrender.com/) · Mock CRM and notifications · No external delivery.

1. Load a fresh sample.
2. Execute the workflow and inspect each step.
3. Execute again to see a duplicate. Load a new sample for a new run.

Use fictional data only. On a cold start, wait for the service to wake up and retry once. No sign-up required. For retry-demo and BLOCKED, load a fresh sample for each case. Both the demo key and synthetic email change on load.

**Connect systems safely — validate, transform, integrate, and audit every qualified lead handoff.**

A portfolio demo by [Sekimosoft](https://sekimosoft.com) from the BizDXAI platform.

**Status:** v1.0.1 — Live demo active, mock APIs only  
**Repository:** https://github.com/Sekimosoft/api-integration-workflow  
**Languages:** EN / JP toggle (default EN) — No real API keys required

Copyright © Sekimosoft. No license is granted for reuse.

---

## 1. What it does

Submit a qualified lead and run an integration workflow that:

| Step | Action |
|---|---|
| **Validate** | Email format, required fields, score 0–100 |
| **Transform → CRM** | Map lead fields to CRM contact payload |
| **Send → CRM** | POST to mock CRM API (returns `contactId`) |
| **Transform → Notification** | Build sales notification from CRM result |
| **Send → Notification** | POST to mock notification API |

Every run returns a structured audit log with `executionId`, `correlationId`, step timeline, and status (`success` / `retryable_failure` / `permanent_failure`).

**Demo scenarios:**

- **Success** — default sample lead
- **Retry** — add `retry-demo` in notes (first notification call returns 503, then succeeds)
- **Permanent failure** — set company to `BLOCKED`
- **Duplicate** — re-run with the same idempotency key

---

## 2. Business problem

When a lead is qualified, sales teams must push data into a CRM and notify the right people — often across multiple systems with different payload shapes.

Manual copy-paste is error-prone. Blind automation sends bad data downstream. Teams need **validation before send**, **predictable transforms**, **safe retries**, and an **audit trail** for every handoff.

This demo shows a focused integration workflow: validate → transform → call destination APIs → return full execution history.

---

## 3. Live demo

**URL:** https://api-integration-workflow-web.onrender.com  
**API:** https://api-integration-workflow-api.onrender.com (health check only — not for client materials)

Mock external APIs only — no real CRM or notification credentials.

**Try these scenarios on the live demo:**

| Scenario | How to trigger | Expected outcome |
|---|---|---|
| Success | Load sample → Execute workflow | `success`, full step timeline, CRM + notification IDs |
| Retry | Add `retry-demo` in notes | `send_notification` completes after retry (`attemptCount` ≥ 2) |
| Permanent failure | Set company to `BLOCKED` | `permanent_failure`, CRM step fails with blocked message |
| Idempotency | Run twice with the same idempotency key | Second response: `duplicate: true`, same `executionId` |

Network errors show a friendly message — raw `Failed to fetch` is never shown in the UI.

**Run locally:**

```bash
cp .env.example .env
# Terminal 1 — backend
cd backend && pip install -r requirements.txt && uvicorn app.main:app --port 8000
# Terminal 2 — frontend
cd frontend && npm install && npm run dev
```

Open http://localhost:3000

---

## 4. Screenshots

Sample data only — no real customer information. Toggle **EN / JP** in the header.

| English success | Japanese success | Duplicate / idempotency |
|---|---|---|
| ![EN workflow](./docs/screenshots/screenshot-en.png) | ![JP workflow](./docs/screenshots/screenshot-ja.png) | ![Duplicate result](./docs/screenshots/screenshot-en-duplicate.png) |

Regenerate from the live demo:

```bash
npm install -D playwright
npx playwright install chromium
node scripts/capture-screenshots.mjs
```

---

## 5. How it works

1. User fills the lead handoff form (or loads sample data).
2. Frontend validates required fields locally, then POSTs to `/api/v1/workflows/lead-handoff`.
3. Backend checks the in-memory idempotency store for a prior result.
4. Deterministic validation runs on the lead payload.
5. Lead is transformed to CRM format and sent via **httpx** to `/mock/v1/crm/contacts`.
6. CRM response is transformed to notification format and sent to `/mock/v1/notifications/send`.
7. Retryable 503 responses are retried (max 2 retries) by the HTTP client — demo via `retry-demo` in notes.
8. Structured response with step audit log is returned to the UI.
9. Duplicate idempotency keys return the cached result without re-running downstream calls.

Errors are sanitized — no stack traces reach the client.

---

## 6. Architecture

```mermaid
flowchart LR
  User[User Browser] --> FE[Next.js Frontend]
  FE -->|POST /api/v1/workflows/lead-handoff| API[FastAPI Backend]
  API --> Val[Input Validation]
  Val --> Transform[Payload Transform]
  Transform -->|httpx POST| MockCRM[Mock CRM API]
  MockCRM --> Transform2[Notification Transform]
  Transform2 -->|httpx POST| MockNotif[Mock Notification API]
  MockNotif --> Audit[Audit Response]
  Audit --> FE
  API --> Idem[In-Memory Idempotency Store]
```

**Stack**

- **Frontend:** Next.js 15, TypeScript, React 19
- **Backend:** FastAPI, Python 3.12, Pydantic v2, httpx
- **Integration:** REST calls to mock endpoints in the same FastAPI app
- **Persistence:** None in V1 — in-memory idempotency only

---

## 7. Design principles

- **Validate before integrate** — bad payloads never reach destination APIs.
- **Transform at the boundary** — each system gets its own payload shape.
- **Explicit workflow states** — success, retryable failure, permanent failure.
- **Idempotency for safe retries** — duplicate keys return cached results.
- **Audit everything** — execution ID, correlation ID, and step timeline on every run.
- **Mock external APIs only** — no OAuth, no real SaaS keys, no unnecessary infrastructure.

---

## 8. Key design decisions

| Decision | Rationale |
|---|---|
| Mock CRM + notification in same app | Proves httpx integration without external dependencies |
| In-memory idempotency store | Duplicate prevention without a database |
| httpx retry on 503 only | Clear retryable vs permanent failure semantics |
| Structured response for all outcomes | UI can show step timeline even on failure |
| EN / JP UI toggle | Portfolio sales value without a full i18n platform |
| Separate frontend and backend | Clear API contract; independent deploy and test |
| No queue or microservices | Keeps V1 focused on integration workflow fundamentals |

---

## 9. How to run

### Prerequisites

- Python 3.12+
- Node.js 22+
- (Optional) Docker and Docker Compose

### Quick start — local development

**1. Clone and configure**

```bash
cp .env.example .env
```

**2. Backend**

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

**3. Frontend** (separate terminal)

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:3000

### Docker Compose

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8000

---

## 10. Testing

**Backend**

```bash
cd backend
pip install -r requirements.txt
pytest -v
```

**Frontend**

```bash
cd frontend
npm install
npm test
npm run lint
npm run build
```

**CI:** GitHub Actions runs backend pytest, frontend vitest, lint, and production build on push/PR.

| Suite | Coverage |
|---|---|
| Backend pytest | Health, sample payload, success path, validation failure, BLOCKED company, retry-demo, idempotency, CRM duplicate |
| Frontend vitest | i18n EN/JP, sample payloads, email validation helper |
| ESLint + build | Next.js production build |

---

## 11. Security and privacy

- **Demo only** — use fictional lead data; do not submit real PII.
- **No real API keys** — all destination APIs are mocks inside this app.
- **Sanitized errors** — internal exceptions are not exposed to clients.
- **In-memory only** — idempotency and mock state reset on restart.
- **CORS** — restrict `CORS_ORIGINS` in production to your frontend domain.

---

## API reference (V1)

### `GET /api/v1/health`

Returns `{ "status": "ok" }`.

### `GET /api/v1/sample-payload`

Returns a demo lead payload for the UI.

### `POST /api/v1/workflows/lead-handoff`

**Request**

```json
{
  "idempotencyKey": "demo-handoff-001",
  "fullName": "Alex Morgan",
  "email": "alex.morgan@northwind-demo.local",
  "company": "Northwind Analytics",
  "qualificationScore": 82,
  "notes": "Requested demo and pricing for 80 seats.",
  "locale": "en"
}
```

**Response (success)**

```json
{
  "executionId": "uuid",
  "correlationId": "uuid",
  "status": "success",
  "duplicate": false,
  "steps": [
    { "name": "validate", "status": "success", "durationMs": 1, "detail": "Input validated.", "attemptCount": 1 },
    { "name": "transform_crm", "status": "success", "durationMs": 1, "detail": "Lead transformed to CRM format.", "attemptCount": 1 },
    { "name": "send_crm", "status": "success", "durationMs": 12, "detail": "CRM contact created: crm-abc12345.", "attemptCount": 1 },
    { "name": "transform_notification", "status": "success", "durationMs": 1, "detail": "CRM result transformed to notification.", "attemptCount": 1 },
    { "name": "send_notification", "status": "success", "durationMs": 15, "detail": "Notification sent: notif-def67890.", "attemptCount": 1 }
  ],
  "crmContactId": "crm-abc12345",
  "notificationId": "notif-def67890"
}
```

### Mock endpoints (internal)

- `POST /mock/v1/crm/contacts` — creates CRM contact; 409 on duplicate external ref without matching idempotency key; 400 for `BLOCKED` company
- `POST /mock/v1/notifications/send` — sends notification; 503 on first attempt when message contains `retry-demo`; 400 for `BLOCKED` company

---

## Deploy (Render)

1. Render Dashboard → **New** → **Blueprint** → connect this repository
2. Wait for first deploy; **copy actual issued URLs** from the dashboard (do not guess)
3. Set backend `CORS_ORIGINS` to the frontend URL (e.g. `https://api-integration-workflow-web.onrender.com`)
4. Set backend `INTERNAL_API_BASE_URL` to the backend’s own URL (confirmed live) or `http://127.0.0.1:8000` for same-container mock calls
5. Set frontend `NEXT_PUBLIC_API_URL` to the backend URL, then **redeploy frontend** (build-time variable)
6. Smoke test: sample lead → success; retry (`retry-demo`); `BLOCKED`; duplicate idempotency key

Full checklist: [docs/handover/project-03-render-deploy.md](../docs/handover/project-03-render-deploy.md) (portfolio workspace)

---

## License

Copyright © Sekimosoft. No license is granted for reuse.

---

## About

Built by **Sekimosoft** as portfolio work on the **BizDXAI** platform.  
Repository name intentionally avoids product branding — the focus is the business outcome, not the platform label.
