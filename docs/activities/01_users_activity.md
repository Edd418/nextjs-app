# Activity 1 – Connecting to the Users API (GET only)

**Goal:** Learn to fetch data from the Laravel API using Axios in Next.js.

## Recap of our implementation

- Wired `/app/users/page.js` to the shared Axios client and rendered responses in a Tailwind table with loading/error states.
- Normalized nested `email` objects, added verified pills, surfaced `created.human` timestamps, and highlighted verification badges.
- Added lightweight client-side pagination (5 per page) plus navigation controls to keep long user lists readable.

## Steps

1. Open `/app/users/page.js`.
2. Import `api` from `/lib/api.js`.
3. Use `useEffect` to fetch all users with `GET /users`.
4. Display them in a Tailwind table (IDs, names, email badges, created time).
5. Add loading, error, and pagination UI states.
6. Observe the headers sent in DevTools → Network.
7. Commit:
   ```bash
   git commit -m "feat(users): implemented GET users route"
   ```

### Personal Notes & AT3 Implementation Plan

- **Dynamic Session Authentication:** Rather than copying a static Bearer token from Postman into `.env.local` for every session, I can build a dedicated `/login` page that posts to `v1/auth/login` and saves the returned token in `sessionStorage`. Updating `lib/api.js` with an Axios request interceptor will automatically attach `Authorization: Bearer <token>` and `Workspaces-Identifier` to every request, while a `401` response interceptor can clear expired sessions and redirect guests back to `/login`.
- **Payload Normalization & ESLint Compliance:** Since Laravel wraps paginated collections inside `res.data.data` and formats user emails as nested objects (`email.address`), I should create a shared `responseItems(res)` helper in `lib/api.js` and safely normalize email fields in the UI. To satisfy `npm run lint` (`react-hooks/set-state-in-effect`), I will keep `setState` inside the async `.then()/.catch()` callbacks of `useEffect` using an `active` cleanup flag rather than calling a state-mutating function synchronously inside the effect body.
- **Reusing `/users` Across Other Forms:** Beyond displaying the read-only directory on `/app/users/page.js`, I can reuse `GET /users` inside a searchable, paginated `ForeignKeySelect` component so users can be selected by name when assigning tasks (`assigned_to`) or attributing file uploads (`uploaded_by`).
