# TaskPro

A project board built in Angular, backed by an ASP.NET Core API and Postgres. The board view, task detail page, projects, team and calendar screens all read and write through that API.

## Live

App: https://taskpro-ng.vercel.app

The app is a static Angular build on Vercel. Its `/api/*` requests are rewritten to the service that hosts the data (see `vercel.json`), so the browser talks to a single origin and no CORS setup is needed. That service runs on a free instance, so the first request after a quiet spell takes about 50 seconds while it wakes up. Its Postgres database is shared with another project, and TaskPro keeps every table in its own `taskpro` schema.

<p>
  <img src="docs/screenshots/desktop.webp" alt="taskpro on desktop" width="68%" />
  <img src="docs/screenshots/mobile.webp" alt="taskpro on a phone" width="22%" />
</p>

## Stack

**Frontend** (`/src`)

- Angular 22.3: standalone components, signals, lazy routes, `@angular/build`
- `HttpClient` + RxJS for every call to the API: `forkJoin` to load the workspace, `switchMap` to cancel a stale load, `retry` with backoff, `debounceTime` for the search box, `catchError` for the error states
- Angular CDK drag and drop for the board
- Tailwind CSS utilities over a Sass token layer, TypeScript 6.0. Tests: Vitest through `ng test`
- No UI library. Icons are inline SVG. Fonts (Bricolage Grotesque, Archivo) load from Google Fonts

**API** (`/api`)

- ASP.NET Core (net11.0) with controllers, EF Core 11 and Npgsql
- Postgres, with EF Core migrations and a seeded sample workspace (8 boards, 24 columns, 86 tasks, 6 people, 6 labels)
- RFC 9457 problem responses for every error

## Run it locally

You need Node 22+, the .NET 11 SDK and a Postgres database.

```bash
# 1. database (any Postgres 14+ works; this is the local default)
createdb taskpro

# 2. API, on http://localhost:5080
cd api/TaskPro.Api
dotnet run
# applies migrations and seeds the sample workspace on first start

# 3. app, on http://localhost:4200
cd ../..
npm ci
npm start
```

The dev server proxies `/api` to `http://127.0.0.1:5080` (see `proxy.conf.json`), so the app talks to a relative `/api` path in development and in production alike.

Connection string: `ConnectionStrings:Default` in `api/TaskPro.Api/appsettings.json`, or the `DATABASE_URL` environment variable (a `postgres://` URL, the form Render and most hosts hand out). `PORT` is honoured too, so the API runs unchanged on a PaaS.

### Single process

The API serves the built app from `wwwroot`, so one process can host both:

```bash
npm run build -- --base-href ./
mkdir -p api/TaskPro.Api/wwwroot
cp -r dist/taskpro/browser/. api/TaskPro.Api/wwwroot/
cd api/TaskPro.Api && dotnet run
# app and API both on http://localhost:5080
```

If you host the app somewhere else, set `window.__TASKPRO_API_BASE__` in `src/index.html` to the address the data is served from.

## Data

Boards own columns; every task sits in one column of one board, with a position inside that column, an optional assignee, a priority and any number of labels. Members and labels stand alone.

The board view reads a task's status from its column's slug (`todo`, `progress`, `done`), so a board created against the service lines up with the three columns the UI draws. `api/TaskPro.Api/TaskPro.Api.http` holds ready-made requests for the whole surface.

### Data model

`Member` and `Label` stand alone. A `Board` has `BoardColumn`s, and every `TaskItem` sits in one column of one board, with a position inside that column, an optional assignee, a priority and any number of labels through `TaskLabel`.

The board view reads a task's status from its column's `slug` (`todo`, `progress`, `done`), so a board created through the API lines up with the three columns the UI draws.

## Styling

Tailwind utilities in the templates, one Sass token layer underneath.

- `src/styles/_tokens.scss` holds the palette, radii, spacing, type scale, shadows and breakpoints as Sass maps, and emits them once as CSS custom properties on `:root`. `tailwind.config.js` reads those properties, so a colour or a radius is defined in exactly one place. The breakpoints (760 / 900 / 1080px) are the one exception: a media query cannot read a custom property, so they are repeated in the config.
- The navy sidebar and the mobile tab bar carry the `.surface-dark` class, which re-points the same tokens at light-on-dark values; every utility inside them follows without a second palette.
- Component styling lives in the templates as utilities. Nothing paints a component from a stylesheet.
- Three small layers remain in Sass because a utility cannot express them: `_base.scss` (bare element defaults: body, headings, focus ring, scrollbars, reduced motion), `_vendor.scss` (the class names Angular CDK's drag and drop adds: `.cdk-drag-preview`, `.cdk-drag-placeholder`, `.cdk-drag-animating`), and `_animations.scss` (keyframes plus the classes `animate.enter` / `animate.leave` name in the templates).

## How the app talks to the API

`src/app/api.ts` is the only place that knows about HTTP: one method per endpoint, a per-request budget, and `describeError()` which turns a failed response into a line a person can read (the API's `detail` when it sends one).

`src/app/store.ts` holds the state as signals and keeps the API the source of truth:

- **Load:** `forkJoin` fetches members, boards, columns, labels and tasks together, and cancels the previous load if you refresh again. The first load gets the cold-start budget described below, and a retry
- **Writes:** a move, reorder, edit, create or delete updates the board immediately, sends the request, then re-reads the tasks so the order matches what the server stored. If the request fails, the previous list comes back and the reason shows in the toast
- **Filters and search** stay local and instant (`computed` signals), with the search box debounced
- **Drag and drop** sends the column and the position inside that column; the API renumbers the rest

## Waiting for a sleeping API

The API runs on a free instance that sleeps after about fifteen minutes of quiet. Its first request after that takes roughly fifty seconds to answer. The app used to give every request fifteen seconds, so a visitor who arrived after a quiet spell - the one who clicked a link, which is the only visitor that matters - saw "The API took too long to answer" while the service was waking up and working.

`src/app/wake.ts` holds the numbers and the reason for each:

| Number | Value | Why |
| --- | --- | --- |
| `WARM_WAIT_MS` | 15 s | One request against a warm API answers in well under a second; fifteen seconds of silence means something is wrong |
| `COLD_START_MS` | 50 s | What the free instance takes to answer its first request, measured on the deployment |
| `COLD_WAIT_MS` | 60 s | The budget one attempt gets while the API may be asleep |
| `COLD_ATTEMPTS` | 2 | One full wake, plus one attempt for a bad connection |
| `WAKE_HINT_MS` | 4 s | After this the page says the API is waking, so the wait is explained instead of looking like a hang |

The first load runs under that budget; every later request goes back to fifteen seconds, so a real outage still shows up quickly. `wake.spec.ts` holds the invariant that matters: the total budget has to clear the cold start, and the same slow answer is an error under the short budget and data under the long one.

Only the first load is retried. Writes never are: a retried `POST /tasks` is a second task, not a second chance.

## Tests

```bash
npm test -- --watch=false
```

9 unit tests (Vitest, jsdom): card ordering helpers and the simulated live socket with its reconnect backoff.

The full flow was also checked in headless Chrome against a running API: dragging a card to another column and confirming the new column in Postgres, creating a task from the form, changing its priority on the detail page, deleting it, and the board's error state when the API is unreachable (with "Try again" recovering).

## Build

```bash
npm run build -- --base-href ./
```

Output: `dist/taskpro/browser`. The app uses hash routing (`/#/tasks`), so it needs no rewrite rules.

## Deploy

The API is deployed on Render as the web service `taskpro` (Oregon, free plan), built from `Dockerfile`. The app is deployed on Vercel as the project `taskpro-ahmed`, served on `taskpro-ng.vercel.app`. The database is the workspace's existing free Postgres instance; the API creates and uses the `taskpro` schema, and its `search_path` is pinned to that schema so nothing it does can touch the `public` tables another project keeps there.

The repository carries the pieces for a fresh deploy too. The Dockerfile has not been built in the environment that wrote this, because there is no Docker there; the commands inside it are the same ones that were run by hand locally.

- `Dockerfile` builds the Angular app, publishes the API and serves both from one image
- `render.yaml` describes the Render web service; it asks for `DATABASE_URL` when you create it

The API keeps every table in a `taskpro` schema, so it can share a Postgres instance with another project instead of needing its own. A free Render workspace allows one free Postgres database, and a free database expires 30 days after it is created.

```bash
docker build -t taskpro .
docker run -p 8080:8080 -e DATABASE_URL=postgres://user:pass@host:5432/taskpro taskpro
```

The API applies migrations and seeds the sample workspace on first start, so the first request after a deploy already has data.

## Folder structure

```
api/
  TaskPro.Api/
    Controllers/      boards, columns, tasks, labels, members
    Models/           entities
    Contracts/        request and response types, problem helpers
    Data/             DbContext, migrations, seeder, startup bootstrap
    Program.cs        DI, CORS, static files, /health
    TaskPro.Api.http  sample requests
src/
  app/
    api.ts            the only HTTP layer
    store.ts          signals, loading, writes, error handling
    board.ts          kanban board, filters, new-task form
    live.ts           simulated teammate moves, mirrored to other tabs
    order.ts          pure card-ordering helpers
    pages/            dashboard, tasks, detail, projects, team, calendar, settings
    ui/icon.ts        inline SVG icons
    ui/classes.ts     the utility strings the pages share (buttons, pills, fields)
  styles/             Sass token, base, vendor and animation layers
tailwind.config.js    Tailwind theme, read from the Sass tokens
proxy.conf.json       dev server proxy to the API
vercel.json           static build settings and the /api rewrite to Render
Dockerfile            Angular + API in one image
render.yaml           Render blueprint (web service + Postgres)
```

## What is real and what is sample

| Part | Where it comes from |
| --- | --- |
| Real: boards, columns, tasks, people, labels | The Postgres database behind the API |
| Real: moves, reorders, edits, new tasks, deletes | Written to the API and stored in Postgres |
| Seeded: the eight boards, six people, 86 tasks and their labels | `api/TaskPro.Api/Data/DbSeeder.cs`, inserted on first start |
| Sample: the comments on a task detail page | Written for the demo in `src/app/demo.ts`, and labelled as sample in the UI |
| Derived: calendar dates | Computed in the browser from the task id, because the API stores no due dates yet |
| Simulated: live updates | A timer in the browser plays a teammate moving cards. Signed in, those moves are saved like yours; reading without an account they stay on the screen and are not saved, because an anonymous write comes back 401 and the app answers that by sending you to sign in |

## Limits

- No sign-in. The "signed in" user is the first member the API returns, and nothing is authorised per person
- No due dates on the server, so the calendar derives them
- Live updates are simulated in the browser, not pushed from the server
- The board view draws three fixed columns (To Do, In Progress, Done). A board with other columns stores them, but the board view shows only tasks whose column slug is one of those three
