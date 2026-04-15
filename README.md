# TaskFlow — Frontend Submission

> **Role:** Frontend Engineer
> **Stack:** React 18 · TypeScript · Vite · Tailwind CSS · React Router v6

---

## 1. Overview

TaskFlow is a task management SPA built for the frontend-only track. Users can register, log in, create projects, and manage tasks with full CRUD — including status, priority, assignee, due date, and description.

Since there is no real backend, the app uses a **localStorage-backed mock API** that mirrors the Appendix A REST contract (same endpoint signatures, simulated network latency, structured error shapes). All data persists in the browser across page refreshes.

**Implemented features:**

| Feature | Detail |
|---|---|
| Auth | Register + login with hashed passwords (mock SHA), JWT-like token stored in localStorage |
| Projects | Create, list, navigate |
| Tasks | Full CRUD — title, description, status, priority, assignee, due date |
| Filters | Filter by status and assignee, 5-per-page pagination |
| Dark mode | Toggle via nav; choice persists in localStorage |
| Drag-and-drop | Kanban board with cross-column status change and within-column reorder (`@dnd-kit`) |
| Real-time | WebSocket (falls back to `BroadcastChannel`) — open the same project in two tabs and changes sync instantly |
| Tests | Vitest unit tests for pure utility functions (`paginate`, `computeProjectStats`) |

---

## 2. Architecture Decisions

**Folder structure:**

```
src/
├── api/
│   └── mock.ts                 # localStorage mock — same interface as Appendix A
├── components/
│   ├── AppShell.tsx            # sticky nav + <Outlet> layout
│   ├── Badge.tsx               # status / priority chip
│   ├── KanbanBoard.tsx         # drag-and-drop multi-column board (@dnd-kit)
│   ├── ProtectedRoute.tsx      # auth guard → redirects to /login
│   └── Toast.tsx               # global toast notification container
├── context/
│   ├── AuthContext.tsx         # type + context + AuthProvider + useAuth hook
│   ├── ThemeContext.tsx        # light/dark toggle, persists to localStorage
│   └── ToastContext.tsx        # addToast / auto-dismiss after 4 s
├── hooks/
│   └── useRealtime.ts          # WebSocket → BroadcastChannel fallback hook
├── pages/
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   ├── ProjectsPage.tsx
│   └── ProjectDetailPage.tsx   # list view + board view, filters, pagination
├── utils/
│   ├── taskflow-utils.ts       # pure helpers: paginate, computeProjectStats
│   └── taskflow-utils.test.ts  # vitest unit tests (10 cases)
├── types.ts                    # shared data model types
├── App.tsx                     # thin entry point: providers + router
└── AppRoutes.tsx               # route definitions
```

**Key design decisions:**

| Decision | Rationale |
|---|---|
| Tailwind CSS (no component library) | Full design control, zero runtime overhead, easy dark-mode via `class` strategy |
| Three lean contexts (Auth, Theme, Toast) | Avoids Redux for this scope; `useMemo` keeps referential stability |
| `localStorage` mock API | Zero external dependency; mirrors Appendix A contract so swapping in a real backend is a one-file change |
| `@dnd-kit` for DnD | Headless, accessible, works with pointer + keyboard, no CSS-in-JS runtime |
| `BroadcastChannel` as WebSocket fallback | Cross-tab sync without a server; the hook tries WebSocket first with a 3-second timeout |
| Optimistic UI | Status changes and deletes apply instantly, revert on failure — no stale spinners |
| Inline task modal in `ProjectDetailPage` | Avoids threading complex edit state through multiple component layers |

---

## 3. Running Locally

**Docker (recommended — matches how it will be reviewed):**

```bash
git clone https://github.com/Athilakshmi07/taskflow-athilakshmi.git
cd frontend
cp .env.example .env
docker compose up --build
```

App: `http://localhost:3000`

**Without Docker:**

```bash
npm install
npm run dev
```

Dev server: `http://localhost:5173`

**Run tests:**

```bash
npm test
```

---

## 4. Running Migrations

Not applicable — frontend-only submission. The `localStorage` mock auto-seeds on first load:

- 1 user (`jane@example.com`)
- 2 projects
- 6 tasks with varied statuses

**To reset:** DevTools → Application → Local Storage → delete all `tf_*` keys, then reload.

---

## 5. Test Credentials

```
Email:    jane@example.com
Password: password123
```

You can also register a new account from the Register page.

---

## 6. API Reference

All endpoints are implemented in `src/api/mock.ts` with the same signatures as Appendix A:

| Method | Endpoint | Status |
|---|---|---|
| POST | `/auth/register` | ✅ |
| POST | `/auth/login` | ✅ |
| GET | `/projects` | ✅ |
| POST | `/projects` | ✅ |
| GET | `/projects/:id` | ✅ (returns project + sorted tasks) |
| POST | `/projects/:id/tasks` | ✅ |
| PATCH | `/tasks/:id` | ✅ |
| DELETE | `/tasks/:id` | ✅ |

**Task create/update payload:**
```json
{
  "title": "Design homepage",
  "description": "Optional detail",
  "status": "todo",
  "priority": "high",
  "assignee_id": "uuid-or-null",
  "due_date": "2026-04-15"
}
```

**Error shape (mirrors Appendix A):**
```json
{ "error": "validation failed", "fields": { "email": "is required" } }
```

---

## 7. What I'd Do With More Time

**Tests:**
- Component tests with React Testing Library for auth flow, project creation, and task CRUD
- Mock `localStorage` in tests so API logic can be tested in isolation
- E2E test with Playwright covering the full user journey

**Architecture:**
- Replace manual `loading/error/data` state in each page with React Query — free cache invalidation, retry logic, and background refetching
- Move `initDb()` out of `AuthProvider` into a top-level app-init step (side-effects don't belong inside a component)
- Error boundary per route so a broken page can't crash the entire shell

**UX polish:**
- Keyboard-accessible modals with a proper focus trap (`@radix-ui/react-dialog`)
- Inline field validation (not just toast-on-submit)
- Searchable assignee picker instead of a raw `<select>`
- Persist the chosen List/Board view mode in `localStorage`
- PWA manifest + service worker for offline task viewing

**Real backend integration:**
- Replace `src/api/mock.ts` imports with real `fetch`/axios calls — the function signatures match the Appendix A contract so no component changes are needed
- Add a 401 interceptor to refresh the token or redirect to `/login`

---

## 8. Docker & Environment

- **Multi-stage Dockerfile:** Node 20 Alpine (build) → Nginx 1.27 Alpine (runtime)
- **SPA routing:** `nginx.conf` uses `try_files $uri /index.html` — deep links work after page refresh
- **`VITE_API_BASE_URL`** is the only env variable (build-time; mock API ignores it — set it when wiring up a real backend)
- **`.env.example`** included — `.env` is git-ignored
