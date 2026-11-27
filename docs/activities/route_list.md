```bash

  GET|HEAD  sanctum/csrf-cookie ............................................................................................................... sanctum.csrf-cookie › Laravel\Sanctum › CsrfCookieController@show
  GET|HEAD  storage/{path} ........................................................................................................................................................................ storage.local
  GET|HEAD  up ...................................................................................................................................................................... generated::FMikAHfssygC1Qrs
  GET|HEAD  v1/attachments .................................................................................................................................................................... attachments:index
  POST      v1/attachments ...................................................................................................................................... attachments:store › Attachments\StoreController
  POST      v1/auth/login .......................................................................................................................................................... auth: › Auth\LoginController
  GET|HEAD  v1/checklist-items ............................................................................................................................................................ checklist_items:index
  POST      v1/checklist-items ........................................................................................................................... checklist_items:store › ChecklistItems\StoreController
  PUT       v1/checklist-items/{checklist_item} ........................................................................................................ checklist_items:update › ChecklistItems\UpdateController
  GET|HEAD  v1/checklist-items/{checklist_item} ............................................................................................................ checklist_items:show › ChecklistItems\ShowController
  DELETE    v1/checklist-items/{checklist_item} ........................................................................................................ checklist_items:delete › ChecklistItems\DeleteController
  GET|HEAD  v1/comments .......................................................................................................................................................................... comments:index
  POST      v1/comments ............................................................................................................................................... comments:store › Comments\StoreController
  GET|HEAD  v1/comments/projects/{project} ...................................................................................................................................... comments:project-comments.index
  GET|HEAD  v1/comments/tasks/{task} ............................................................................................................................................... comments:task-comments.index
  GET|HEAD  v1/comments/{comment} ....................................................................................................................................... comments:show › Comments\ShowController
  PUT       v1/comments/{comment} ................................................................................................................................... comments:update › Comments\UpdateController
  DELETE    v1/comments/{comment} ................................................................................................................................... comments:delete › Comments\DeleteController
  GET|HEAD  v1/milestones ...................................................................................................................................................................... milestones:index
  POST      v1/milestones ......................................................................................................................................... milestones:store › Milestones\StoreController
  GET|HEAD  v1/milestones/projects/{project} ................................................................................................................................ milestones:project-milestones.index
  GET|HEAD  v1/milestones/{milestone} ............................................................................................................................... milestones:show › Milestones\ShowController
  PUT       v1/milestones/{milestone} ........................................................................................................................... milestones:update › Milestones\UpdateController
  DELETE    v1/milestones/{milestone} ........................................................................................................................... milestones:delete › Milestones\DeleteController
  GET|HEAD  v1/projects .......................................................................................................................................................................... projects:index
  POST      v1/projects ............................................................................................................................................... projects:store › Projects\StoreController
  PUT       v1/projects/{project} ................................................................................................................................... projects:update › Projects\UpdateController
  GET|HEAD  v1/projects/{project} ....................................................................................................................................... projects:show › Projects\ShowController
  DELETE    v1/projects/{project} ................................................................................................................................... projects:delete › Projects\DeleteController
  GET|HEAD  v1/tags .................................................................................................................................................................................. tags:index
  POST      v1/tags ........................................................................................................................................................... tags:store › Tags\StoreController
  GET|HEAD  v1/tasks ................................................................................................................................................................................ tasks:index
  POST      v1/tasks ........................................................................................................................................................ tasks:store › Tasks\StoreController
  GET|HEAD  v1/tasks/projects/{project} ............................................................................................................................................... tasks:project-tasks.index
  PUT       v1/tasks/{task} ............................................................................................................................................... tasks:update › Tasks\UpdateController
  GET|HEAD  v1/tasks/{task} ................................................................................................................................................... tasks:show › Tasks\ShowController
  DELETE    v1/tasks/{task} ............................................................................................................................................... tasks:delete › Tasks\DeleteController
  GET|HEAD  v1/time-logs ........................................................................................................................................................................ time_logs:index
  POST      v1/time-logs ............................................................................................................................................. time_logs:store › TimeLogs\StoreController
  GET|HEAD  v1/users ..................................................................................................................................................................................... users:
```

### Personal Notes & AT3 Architecture Strategy

- **Resource Route Mapping:** The `v1/*` endpoints map directly to dedicated App Router workspaces: `/projects`, `/tasks`, `/checklist-items`, `/milestones`, `/tags`, `/attachments`, `/comments`, and `/users`. Reusing the same card-grid + `EditModal` + `ConfirmModal` + `pollForSync` pattern across each route will keep the codebase consistent and easier to maintain.
- **Handling Relational & Polymorphic Endpoints:**
  - **Tasks & Tags (`v1/tasks`, `v1/tags`):** Tasks require `project_id`, `assigned_to`, `due_date`, and valid status values (`todo`, `in_progress`, `done`). Since `v1/tags` has a seeded color palette, I should constrain tag creation to valid color options and build a `ForeignKeyMultiSelect` component (portaled to `document.body` so it doesn't clip inside `EditModal`) to sync tags onto tasks.
  - **Polymorphic Targets (`v1/comments`, `v1/attachments`):** The route list shows nested project and task endpoints (`v1/comments/projects/{project}`, `v1/comments/tasks/{task}`). In the create/edit forms, I can let the user choose `commentable_type` / `attachmentable_type` (`project` vs. `task`) and dynamically switch the target `ForeignKeySelect` relation between `/projects` and `/tasks`.
  - **Milestones & Checklist Items (`v1/milestones`, `v1/checklist-items`):** Milestones require a `project_id` and `workspace_id`, while checklist items link to `task_id` with a boolean `completed` toggle.
- **Navigation Shell, Dashboard & Guest Access:**
  - With 8+ resource routes plus `/dashboard`, a horizontal top navbar will wrap awkwardly on smaller viewports. I should replace it with a responsive `SidebarLayout` (fixed sidebar on `lg+` screens, slide-over hamburger drawer on mobile, and a flex-column pinned footer).
  - Unauthenticated guests should only see a public landing page (`/`) and `/about`, with any direct navigation to workspace routes redirecting to `/login`, and a Sign Out button in the sidebar calling `POST /v1/auth/logout`.
  - Finally, I can build `/dashboard` to aggregate counts and completion metrics from `/projects`, `/tasks`, `/milestones`, and `/checklist-items` with quick-navigation cards to each route, leaving `v1/time-logs` as an optional stretch feature once all core CRUD modules pass linting.
