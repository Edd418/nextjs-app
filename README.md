# MyJamJar Project Management Workspace

A multi-tenant project management frontend built with **Next.js (App Router)** and **Tailwind CSS**, integrated with the **MyJamJar REST API**. The application provides session-based authentication, protected workspace routing, live completion metrics, and full CRUD management across projects, tasks, checklists, milestones, tags, attachments, and comments.

---

## CSS Framework & Styling Architecture

This project uses **Tailwind CSS** configured via `app/globals.css`:

- **Utility-First Layout & Responsiveness:** Responsive grids, spacing, typography, and breakpoints (`sm:`, `md:`, `lg:`) handle mobile-to-desktop adaptation—including a sticky mobile header with a slide-over navigation drawer (`< lg`) and a fixed `16rem` (`lg:w-64`) sidebar on desktop viewports.
- **Reusable Design Tokens & Component Classes (`app/globals.css`):**
  - `.page-shell` & `.section-stack` — Constrain content width and enforce consistent vertical rhythm across views.
  - `.surface-card` — Standardized translucent white card containers with subtle borders and elevation.
  - `.eyebrow` — Uppercase tracked section labels for visual hierarchy.
  - `.button-primary` & `.button-secondary` — Consistent interactive button states, hover transitions, and accessible focus rings.
- **Portaled Overlays:** Modals (`EditModal`, `ConfirmModal`) and floating relational dropdowns (`RelationSelects`) render via React portals (`z-50` / `z-[60]`) with viewport-aware positioning so dropdown menus never clip inside scrollable modal containers.

---

## Project Structure

```text
├── app/
│   ├── about/
│   │   ├── error.js              # Route-level error boundary
│   │   ├── layout.js             # About section layout wrapper
│   │   ├── loading.js            # Loading fallback state
│   │   ├── not-found.js          # 404 fallback state
│   │   └── page.js               # Public platform & API overview page
│   ├── attachments/
│   │   ├── [id]/page.js          # Single attachment detail view
│   │   └── page.js               # Attachments CRUD workspace (polymorphic task/project links)
│   ├── checklist-items/
│   │   ├── [id]/page.js          # Single checklist item detail view
│   │   └── page.js               # Checklist items CRUD workspace
│   ├── comments/
│   │   ├── [id]/page.js          # Single comment detail view
│   │   └── page.js               # Comments CRUD workspace (polymorphic project/task threads)
│   ├── components/
│   │   ├── ConfirmModal.js       # Reusable confirmation dialog for destructive actions
│   │   ├── EditModal.js          # Reusable modal form wrapper for updating records
│   │   ├── RelationSelects.js    # Portaled searchable/paginated ForeignKeySelect & MultiSelect
│   │   └── SidebarLayout.js      # Responsive sidebar, mobile drawer, auth guard & pinned footer
│   ├── dashboard/
│   │   ├── DashboardClient.js    # Live completion stats, task status breakdown & resource links
│   │   └── page.js               # Protected workspace overview entry point
│   ├── login/
│   │   └── page.js               # Session authentication form (/auth/login)
│   ├── milestones/
│   │   ├── [id]/page.js          # Single milestone detail view
│   │   └── page.js               # Milestones CRUD workspace
│   ├── projects/
│   │   ├── [id]/page.js          # Single project detail view
│   │   └── page.js               # Projects CRUD workspace
│   ├── tags/
│   │   ├── [id]/page.js          # Single tag detail view
│   │   └── page.js               # Tags CRUD workspace with API-validated color swatches
│   ├── tasks/
│   │   ├── [id]/page.js          # Single task detail view
│   │   └── page.js               # Tasks CRUD workspace with /tasks/{id}/tags syncing
│   ├── users/
│   │   └── ...                   # Workspace member directory & details
│   ├── global-error.js           # Root application error boundary
│   ├── globals.css               # Tailwind CSS imports and custom component utility classes
│   ├── layout.js                 # Root HTML shell, metadata, and SidebarLayout wrapper
│   └── page.js                   # Public landing page for guest and authenticated users
└── lib/
    └── api.js                    # Axios client, auth/401 interceptors, error parser & queue polling
```

---

## Application Routes

Unauthenticated visitors can access public routes (`/`, `/about`, `/login`). Navigating to any protected workspace route without an active session redirects automatically to `/login`.

| Route                   | Access    | Description                                                                                                                                                   |
| :---------------------- | :-------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`                     | Public    | Product landing page highlighting workspace modules, workflow steps, and session-aware CTAs.                                                                  |
| `/about`                | Public    | Overview of the Next.js App Router architecture, MyJamJar API integration, and supported collections.                                                         |
| `/login`                | Public    | Authenticates credentials via `POST /auth/login` and stores the Bearer token in `sessionStorage`.                                                             |
| `/dashboard`            | Protected | Displays task completion rate, overdue tasks, milestone/checklist progress, status counts (`todo`, `in_progress`, `done`), and quick-navigation cards.        |
| `/users`                | Protected | Lists workspace users available for task assignments and attachment uploads.                                                                                  |
| `/projects`             | Protected | Create, view, edit (via `EditModal`), and delete (via `ConfirmModal`) workspace projects.                                                                     |
| `/projects/[id]`        | Protected | Detailed view of an individual project record.                                                                                                                |
| `/tasks`                | Protected | Manage tasks with relational pickers for projects, assignees, and multi-select tags (`PUT /tasks/{id}/tags`).                                                 |
| `/tasks/[id]`           | Protected | Detailed view of an individual task record.                                                                                                                   |
| `/checklist-items`      | Protected | Manage sub-task checklist items and completion checkboxes linked to parent tasks.                                                                             |
| `/checklist-items/[id]` | Protected | Detailed view of an individual checklist item.                                                                                                                |
| `/milestones`           | Protected | Manage project milestones, target due dates, and completion timestamps.                                                                                       |
| `/milestones/[id]`      | Protected | Detailed view of an individual milestone record.                                                                                                              |
| `/tags`                 | Protected | Create and manage tags restricted to the API's seeded color palette (`red`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `gray`, `black`, `white`). |
| `/tags/[id]`            | Protected | Detailed view of an individual tag record.                                                                                                                    |
| `/attachments`          | Protected | Link file paths to either a `task` or `project` with uploader attribution.                                                                                    |
| `/attachments/[id]`     | Protected | Detailed view of an individual attachment record.                                                                                                             |
| `/comments`             | Protected | Post, edit, and delete comments attached polymorphically to a `project` or `task`.                                                                            |
| `/comments/[id]`        | Protected | Detailed view of an individual comment thread entry.                                                                                                          |

---

## API Integration & State Patterns (`lib/api.js`)

- **Dynamic Bearer Authentication:** Axios request interceptors attach `Authorization: Bearer <token>` from `sessionStorage` alongside `Workspaces-Identifier` and `X-Integration-Name` headers. A response interceptor clears expired sessions and redirects to `/login` on `401 Unauthenticated` responses, while the sidebar sign-out button calls `POST /auth/logout`.
- **Asynchronous Queue Synchronization (`pollForSync`):** Because MyJamJar write endpoints (`POST`, `PUT`, `DELETE`) process asynchronously and return `202 Accepted`, CRUD pages apply immediate optimistic state updates and poll the collection endpoint until the persisted record state settles.
- **Client-Side Cross-Page Search (`RelationSelects.js`):** Relational dropdowns paginate 10 items per page when browsing and fetch across pages when filtering by name or ID.

---

## Getting Started

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables in `.env.local`:**

   ```env
   NEXT_PUBLIC_API_URL=[https://myjamjar.com.au/v1](https://myjamjar.com.au/v1)
   NEXT_PUBLIC_WORKSPACE_ID=your-workspace-identifier
   NEXT_PUBLIC_INTEGRATION_NAME=myjamjar-next
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

3. **Run the development server and linter:**
   ```bash
   npm run dev
   npm run lint
   ```
