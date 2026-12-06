# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Implement React routes and a shared API client in `octofit-tracker/frontend/src`. Render loading, empty, success, and accessible error states for all four capabilities, and use relative `/api` URLs with Vite proxying for local development.
- Logic tier decision: Implement explicit Express routes and service functions under `octofit-tracker/backend/src`. Validate request values before database operations and return deliberate 4xx responses rather than allowing Mongoose cast errors to become 500 responses.
- Data tier decision: Keep required fields and reference validation in Mongoose schemas under `octofit-tracker/backend/src/models`. Use stable seed upserts and preserve unrelated records while reconciling demo-user team membership.
- Activity tracking approach: Validate `userId` and `teamId` as existing ObjectIds, default or calculate positive activity points, set `occurredAt`, and keep the submitted `type` and `minutes`.
- Team management approach: Require a name and mascot, default members to an empty array, and preserve submitted names, mascots, and member ObjectIds when creating or listing teams.
- Leaderboard approach: Aggregate activity `points` by team, sort teams from highest to lowest total, add a 1-based rank, and return `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach: Decode and match the requested email to a seeded user, derive the recommendation focus from the user's goal or recent activity, and return an existing workout with an explanatory reason; return a 4xx for unknown users.

## Test plan

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Failures indicate missing Mongoose required fields, defaults, references, or seed behavior. Baseline: 4 failed and 1 passed.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Failures indicate incomplete route/service behavior for activities, teams, leaderboard aggregation, or workout matching and may also expose invalid 5xx responses. Baseline: 4 failed.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Failures indicate missing API calls or incomplete route rendering, loading, empty, and accessible error states. Baseline: 15 failed.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Failures indicate TypeScript or service/route type issues.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Failures indicate TypeScript or Vite bundling problems in the presentation tier.
