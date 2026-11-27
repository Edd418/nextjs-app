# Activity 2 – Full CRUD for Projects

**Goal:** Implement Create, Read, Update, and Delete for projects.

## Recap of our implementation

- Built `/app/projects/page.js` with a stacked Tailwind form that handles create/update, validation, and cancel states.
- Rendered projects as responsive cards with edit/delete controls, project-title links, and a post-delete redirect/refresh to keep the list in sync.
- Added `/app/projects/[id]/page.js` plus `generateStaticParams()` to support static exports while still fetching live project data.

## Steps

1. Open `/app/projects/page.js`.
2. Use `api.get("/projects")` to fetch projects.
3. Add a stacked Tailwind form to create (`POST`) and edit (`PUT`) projects.
4. Add delete (`DELETE`) buttons and link each card to `/projects/[id]`.
5. Create `/app/projects/[id]/page.js` (with `generateStaticParams`) to show individual project details and satisfy static builds.
6. Test every action in DevTools → Network and the browser console.
7. Commit:
   ```bash
   git commit -m "feat(projects): completed CRUD for projects route"
   ```

### Personal Notes & AT3 Implementation Plan

- **Separating Create Forms from Edit/Delete Modals:** While a single inline form works initially, toggling one form between "Create" and "Edit" can become cluttered as fields grow. For AT3, I can keep the left-hand card strictly for creating new records (`POST /projects`) and extract reusable `EditModal` and `ConfirmModal` components so editing and deleting happen cleanly in focused overlays without losing scroll position.
- **Handling Asynchronous Queue Processing (`202 Accepted`):** Because the MyJamJar Laravel backend processes write operations asynchronously on a queue, immediately calling `GET /projects` after `POST`, `PUT`, or `DELETE` can return stale records before the worker finishes. To prevent users from having to manually refresh the page, I can apply immediate optimistic updates to local React state and run a `pollForSync()` helper in `lib/api.js` that polls the endpoint briefly until the database state reflects the change.
- **Standardizing `[id]` Detail Views:** Using `/app/projects/[id]/page.js` as a blueprint, I can replicate the same detail-page layout—complete with `404` handling (`notFound()`), formatted timestamps, and a back-to-workspace link—across all remaining resource routes.
