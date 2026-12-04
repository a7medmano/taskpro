/**
 * TaskPro demo content.
 *
 * JSONPlaceholder only returns Latin filler, so the app maps its records to this
 * demo set by id. Nothing here is a client name. The API still supplies the
 * records themselves and the done flag; everything else is labelled as demo data
 * in the UI.
 */

export interface Member { id: number; name: string; role: string; hue: number }
export interface Project { id: number; name: string; brief: string }

export const TEAM: Member[] = [
  { id: 1, name: 'Maya Hassan', role: 'Product designer', hue: 268 },
  { id: 2, name: 'Omar Khaled', role: 'Frontend engineer', hue: 232 },
  { id: 3, name: 'Salma Farouk', role: 'Backend engineer', hue: 300 },
  { id: 4, name: 'Youssef Amin', role: 'QA engineer', hue: 190 },
  { id: 5, name: 'Nour El-Sayed', role: 'Product manager', hue: 330 },
  { id: 6, name: 'Karim Adel', role: 'DevOps engineer', hue: 152 }
];

export const PROJECTS: Project[] = [
  { id: 1, name: 'Onboarding flow', brief: 'Signup, email verification and the first-run checklist for a new workspace.' },
  { id: 2, name: 'Billing dashboard', brief: 'Plans, invoices and usage for workspace admins.' },
  { id: 3, name: 'Design system', brief: 'Shared components, tokens and the Figma library behind the product.' },
  { id: 4, name: 'Mobile app', brief: 'The iOS and Android app, in beta with the design partners.' },
  { id: 5, name: 'API v2', brief: 'Versioned endpoints, pagination and the deprecation path for v1.' },
  { id: 6, name: 'Analytics', brief: 'Charts for board throughput and cycle time.' },
  { id: 7, name: 'Notifications', brief: 'Email digests, in-app activity and per-project preferences.' },
  { id: 8, name: 'Search', brief: 'Cross-project search over tasks, comments and people.' }
];

export const TITLES: string[] = [
  'Wire the signup form to the API',
  'Fix the avatar upload on Safari',
  'Add empty states to the activity feed',
  'Make the sidebar collapse on tablet',
  'Replace the date picker with a native input',
  'Cut the first-load bundle in half',
  'Fix the focus ring on icon buttons',
  'Add skeleton loaders to the board',
  'Handle expired sessions without a reload',
  'Move the toast queue into a service',
  'Fix the layout shift on the settings page',
  'Add keyboard navigation to the task list',
  'Write unit tests for the filter pipe',
  'Fix the drag preview offset on Firefox',
  'Add a confirm dialog before deleting a board',
  'Debounce the search input',
  'Support deep links to a single card',
  'Fix the double request on route change',
  'Add RTL support to the task cards',
  'Tighten the spacing on the login screen',
  'Make the table header sticky',
  'Replace the custom dropdown with a select',
  'Fix the overflow on long project names',
  'Add a 404 page for unknown routes',
  'Lazy load the calendar route',
  'Add pagination to the tasks endpoint',
  'Fix the duplicate rows in the export',
  'Rate limit the login endpoint',
  'Add an index on the created_at column',
  'Return 409 on duplicate emails',
  'Move the email job to the queue',
  'Validate the payload before insert',
  'Fix the timezone drift on due dates',
  'Add a health check endpoint',
  'Cache the team list for five minutes',
  'Soft delete tasks instead of hard delete',
  'Log the request id on every error',
  'Fix the N+1 query on the board',
  'Add a retry to the webhook sender',
  'Split the settings model into its own table',
  'Redraw the empty state illustrations',
  'Define the spacing scale in Figma',
  'Audit contrast on the secondary buttons',
  'Add a dark theme to the component library',
  'Fix the icon stroke weights',
  'Design the mobile filter sheet',
  'Rework the onboarding checklist',
  'Add error states to the form components',
  'Tighten the type scale on headings',
  'Design the notification preferences screen',
  'Write the regression checklist for billing',
  'Test the board on iOS 17',
  'Reproduce the crash on large boards',
  'Check keyboard access on every dialog',
  'Add test data for the empty account',
  'Verify the export matches the API',
  'Run an accessibility pass on the board',
  'Check the layout at 320px wide',
  'Test the offline banner behaviour',
  'Confirm the timezone fix on a Cairo account',
  'Add the preview deploy to the pipeline',
  'Move the secrets into the vault',
  'Set up error tracking for production',
  'Reduce the Docker image size',
  'Add a staging environment',
  'Fix the failing build on Node 22',
  'Rotate the API keys',
  'Add uptime checks on the API',
  'Automate the database backups',
  'Document the release process',
  'Write the release notes for v2.4',
  'Split the billing epic into tickets',
  'Interview three customers about search',
  'Update the pricing copy',
  'Review the sprint scope with the team',
  'Prepare the demo for Thursday',
  'Triage the feedback from support',
  'Write acceptance criteria for invites',
  'Plan the migration to the new API',
  'Draft the changelog for the mobile app',
  'Add a loading state to the invite form',
  'Fix the broken link in the footer',
  'Add sorting to the project list',
  'Persist the board filters in the URL',
  'Fix the avatar initials for single names',
  'Add a tooltip to the priority pill',
  'Collapse long comments by default',
  'Add a copy link action to each task',
  'Show the assignee count on the column header',
  'Fix the jump when switching columns',
  'Add a keyboard shortcut for a new task',
  'Trim whitespace in the title field',
  'Fix the empty search results message',
  'Add a badge for overdue tasks',
  'Make the calendar start on Monday',
  'Fix the toast stacking order',
  'Add a mark all read action',
  'Improve the error message on network loss',
  'Check the app with a screen reader'
];

export const COMMENTS: { by: number; text: string }[] = [
  { by: 2, text: 'Picked this up. First pass should be on the branch by tomorrow.' },
  { by: 5, text: 'Blocked on the API change for now, moving it back to To Do.' },
  { by: 1, text: 'Reviewed the spacing with Maya, the new values are in the library.' },
  { by: 5, text: 'Can we split this one? It is too big to finish in a single sprint.' },
  { by: 4, text: 'Tested on iOS and Android, looks right on both now.' },
  { by: 3, text: 'Left a note on the PR about the error handling.' },
  { by: 6, text: 'Deploy went out this morning, this one is done.' },
  { by: 4, text: 'The same issue shows up on the settings page, worth a look.' },
  { by: 2, text: 'Moved the copy into the translation file so it stops drifting.' },
  { by: 4, text: 'Could not reproduce on Chrome, trying Firefox next.' },
  { by: 3, text: 'Adding a test for this before we close it.' },
  { by: 5, text: 'Nice, that cut the load time by about half.' }
];

/**
 * Owners follow the work: design titles go to the designer, test titles to QA,
 * infrastructure to DevOps, data and endpoints to backend, planning to the PM,
 * everything else to the frontend engineer.
 */
const RULES: [RegExp, number][] = [
  [/\b(design|figma|illustration|contrast|icon|type scale|spacing|illustration|mobile filter sheet|notification preferences|onboarding checklist)\b/i, 1],
  [/\b(test|tests|regression|qa|reproduce|verify|accessibility|screen reader|320px|keyboard access|check the|confirm the)\b/i, 4],
  [/\b(deploy|pipeline|docker|secret|build|backup|uptime|staging|environment|api key|release process|error tracking)/i, 6],
  [/\b(endpoint|query|index|column|cache|own table|payload|webhook|rate limit|pagination|health check|soft delete|409|queue|job|n\+1|export|timezone|log )/i, 3],
  [/\b(sprint|epic|pricing|release notes|interview|triage|plan|migration|acceptance criteria|changelog|scope|demo for thursday|feedback)/i, 5]
];
export const assigneeFor = (title: string, recordId: number) => {
  for (const [re, id] of RULES) if (re.test(title)) return TEAM.find(m => m.id === id)!;
  // Generic titles spread evenly across the team instead of piling onto one person.
  // Weighted cycle: the frontend engineer takes most generic work.
  return TEAM[[1, 0, 1, 2, 1, 3][recordId % 6]];
};

export const memberFor = (id: number) => TEAM[(id - 1) % TEAM.length];
export const projectFor = (id: number) => PROJECTS[(id - 1) % PROJECTS.length];
export const titleFor = (id: number) => TITLES[(id - 1) % TITLES.length];
/** Three deterministic comments for a task, authored by people other than its assignee. */
export const commentsFor = (id: number) =>
  [0, 1, 2].map(k => {
    const c = COMMENTS[(id * 3 + k) % COMMENTS.length];
    return { id: id * 10 + k, text: c.text, by: memberFor(c.by) };
  });
