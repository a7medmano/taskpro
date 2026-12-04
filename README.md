# TaskPro

Built: 2026

A project board built in Angular. It shows task records from the public JSONPlaceholder API as a kanban board (To Do, In Progress, Done), with a task detail page, projects, team and calendar views. It is a portfolio demo, not a production product.

## Live URL

https://taskpro-ng.vercel.app/

## Screenshots

Live demo: https://taskpro-ng.vercel.app/

<p>
  <img src="docs/screenshots/desktop.webp" alt="taskpro on desktop" width="68%" />
  <img src="docs/screenshots/mobile.webp" alt="taskpro on a phone" width="22%" />
</p>

## Stack

- Angular 22.3 (standalone components, signals, lazy routes), `@angular/build` application builder
- Angular CDK Drag and Drop for the board
- Signals for state, RxJS 7.8 for loading, debounced search, retry with backoff and queued writes
- IndexedDB for local persistence (small wrapper in `src/app/idb.ts`, no library)
- A simulated WebSocket service for live updates (no server, see below)
- Enter and leave animations with Angular's `animate.enter` and `animate.leave`
- TypeScript 6.0, SCSS. Tests: Vitest through `ng test`
- Node 20+ and npm 10 (built and tested on Node 22)
- No UI library. Icons are inline SVG. Fonts (Bricolage Grotesque, Archivo) load from Google Fonts.

## Technical highlights

- **Drag and drop (CDK):** cards move between columns and reorder inside a column. Touch devices keep the per-card move menu, and a card needs a short press before it drags so the page still scrolls.
- **Signals:** the store holds tasks, filters and live status as signals, with `computed` for the filtered columns and `toSignal` for the debounced search.
- **RxJS:** one pipeline loads `/todos` and the saved state together (`forkJoin`), cancels a stale load (`switchMap`), retries twice with exponential delay, queues API writes one at a time (`concatMap`), and batches saves (`debounceTime`).
- **IndexedDB:** your moves, edits, deleted and new tasks, and card order survive a reload. Older `localStorage` data is imported once.
- **Simulated WebSocket:** `src/app/live.ts` has a socket-shaped class (`onopen`, `onmessage`, `onclose`, `send`, `close`) and a service that reconnects with backoff. A timer plays teammates moving cards, and sometimes drops the connection. This is simulated and labelled so in the UI. Moves you make are also sent to your other open tabs through `BroadcastChannel`, which is real.
- **Animations:** cards and popovers animate in and out, and a card flashes when a live event moves it. Reduced-motion is respected.

## Run locally

```bash
npm ci
npm start
```

Serves on http://localhost:4200.

## Tests

```bash
npm test -- --watch=false
```

14 unit tests (Vitest, jsdom): card ordering logic, the IndexedDB wrapper (fake-indexeddb), the simulated socket and reconnect backoff. The drag and drop, persistence and live flow was also checked end to end in headless Chrome with real mouse events.

## Build

```bash
npm run build -- --base-href ./
```

Output: `dist/taskpro/browser` (index.html, hashed JS and CSS, favicon). The app uses hash routing (`/#/tasks`), so it needs no server rewrite rules. With `--base-href ./` it also works from a subpath.

## Deploy

It is a static site. Upload the contents of `dist/taskpro/browser` to any static host so that `index.html` is at the served root.

On Vercel: framework preset "Other", build command `npm run build -- --base-href ./`, output directory `dist/taskpro/browser`. No environment variables or API keys are needed.

## Folder structure

```
src/
  index.html          document shell, fonts, meta
  styles.scss         design tokens, type scale, buttons, form fields
  app/
    app.ts|html|scss  shell: sidebar, top bar, mobile tab bar, popovers
    app.routes.ts     lazy routes
    store.ts          data loading, filters, saving, live events
    idb.ts            IndexedDB key-value wrapper
    live.ts           simulated socket and live service
    order.ts          pure card-ordering helpers
    *.spec.ts         unit tests
    demo.ts           demo content and the id-to-content mapping
    board.ts          kanban board, filters, new-task form
    ui/icon.ts        inline SVG icons
    pages/            dashboard, tasks, detail, projects, team, calendar, settings
public/               favicon
```

## What is real vs demo

The app makes one network request: `GET https://jsonplaceholder.typicode.com/todos`. Everything else is sample content, generated values, or state that only exists in the browser.

| Part | Where it comes from |
| --- | --- |
| Real: 200 task records and each one's completed flag | The live API call. This is the only real data in the app. |
| Sample: task titles, the 6 team members and their roles, the 8 projects and their briefs, task comments | Written for this demo in `src/app/demo.ts` and matched to records by id, because the API only returns Latin filler text. Names are fictional. |
| Generated: priority, tag, the To Do / In Progress split, project membership, assignee, calendar due dates | Computed from the record id. Not API data. |
| Simulated: live updates | A timer in the browser acts as teammates moving cards. No server, nothing is sent. Labelled "simulated" in the UI. |
| Browser only: moves, card order, edits, deletions, new tasks | Stored in IndexedDB. The app also sends the write to the API, which accepts it and discards it. Nothing persists outside that browser. |

The UI labels generated and sample values, and Settings has a "What comes from where" panel. Settings also exports local changes as JSON and resets them.

## Limits

- No sign-in. The "signed in" user is the first demo team member.
- No trend or history figures, since the API has no history.
- No real-time server. Live updates are simulated in the browser.
- Drag and drop works with mouse and touch (long press). The column menu on each card is the keyboard-friendly alternative.
