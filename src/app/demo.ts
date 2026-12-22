/**
 * Demo comments.
 *
 * The board, its people and its tasks come from the TaskPro API. The comment threads
 * on a task detail page are still written sample content, and the UI labels them so.
 */
export interface Comment { id: number; text: string; byId: number }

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

/** Three deterministic comments for a task, written for the demo. */
export const commentsFor = (id: number): Comment[] =>
  [0, 1, 2].map(k => {
    const c = COMMENTS[(id * 3 + k) % COMMENTS.length];
    return { id: id * 10 + k, text: c.text, byId: c.by };
  });
