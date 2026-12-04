# TaskPro

Built: 2026

A project board built in Angular. It shows task records from the public JSONPlaceholder API as a kanban board (To Do, In Progress, Done), with a task detail page, projects, team and calendar views. It is a portfolio demo, not a production product.

## Live URL

The final URL is set by whoever deploys this repo. Preview builds on surge.sh (manual uploads, not linked to this repo):

- https://taskpro-v3-ahmed.surge.sh (current design)
- https://taskpro-ng-ahmed.surge.sh (older design)

## Stack

- Angular 22.3 (standalone components, signals, lazy routes), `@angular/build` application builder
- TypeScript 6.0, RxJS 7.8, SCSS
- Node 20+ and npm 10 (built and tested on Node 22)
- No UI library. Icons are inline SVG. Fonts (Bricolage Grotesque, Archivo) load from Google Fonts.

## Run locally

```bash
npm ci
npm start
```

Serves on http://localhost:4200.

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
    store.ts          data loading, filters, local persistence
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
| Browser only: moves, edits, deletions, new tasks | Stored in `localStorage`. The app also sends the write to the API, which accepts it and discards it. Nothing persists outside that browser. |

The UI labels generated and sample values, and Settings has a "What comes from where" panel. Settings also exports local changes as JSON and resets them.

## Limits

- No sign-in. The "signed in" user is the first demo team member.
- No trend or history figures, since the API has no history.
- Drag and drop works on desktop. On touch devices use the column menu on each card.
