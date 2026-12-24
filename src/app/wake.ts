import { Observable, retry, timeout, timer } from 'rxjs';

/**
 * How the app waits for the API, and why the first load waits longer than the rest.
 *
 * The API runs on a free instance that sleeps after a quiet spell. Its first request after
 * that takes about fifty seconds to answer, so a fifteen-second budget turns a working API
 * into an error page for exactly the visitor who arrives from a link. The first load therefore
 * gets a cold-start budget; every later call keeps the short one, so a real outage still shows
 * up quickly.
 */

/** One request against a warm API answers in well under this. */
export const WARM_WAIT_MS = 15_000;

/** How long a sleeping free instance takes to answer its first request, from the deployment. */
export const COLD_START_MS = 50_000;

/** The budget one cold attempt gets. Comfortably above {@link COLD_START_MS}. */
export const COLD_WAIT_MS = 60_000;

/** Attempts for the first load. Two covers one full wake plus one unlucky attempt. */
export const COLD_ATTEMPTS = 2;

/** How long a load runs before the page says the API is waking, rather than showing a bare spinner. */
export const WAKE_HINT_MS = 4_000;

/** Pause before the first retry; it doubles per attempt. */
const RETRY_BASE_MS = 800;

/** How many attempts a load gets and how long each may take. */
export interface WaitPolicy {
  /** Milliseconds one attempt may run before it counts as too slow. */
  perAttemptMs: number;
  /** Total attempts, including the first. */
  attempts: number;
}

/** The policy the first load uses while the API may still be asleep. */
export const coldWait: WaitPolicy = { perAttemptMs: COLD_WAIT_MS, attempts: COLD_ATTEMPTS };

/**
 * The total time a policy allows, retries and their pauses included.
 *
 * This is the number that has to clear {@link COLD_START_MS}: a budget below it means a
 * sleeping API is reported as broken.
 */
export function budgetMs(policy: WaitPolicy = coldWait): number {
  let pauses = 0;
  for (let n = 1; n < policy.attempts; n++) pauses += RETRY_BASE_MS * 2 ** n;
  return policy.perAttemptMs * policy.attempts + pauses;
}

/**
 * Wraps a load in a per-attempt timeout and a retry.
 *
 * Only for the first load, which is a set of reads. Writes are never retried here: a retried
 * POST is a second task, not a second chance.
 */
export function firstLoad<T>(source: Observable<T>, policy: WaitPolicy = coldWait): Observable<T> {
  return source.pipe(
    timeout(policy.perAttemptMs),
    retry({ count: policy.attempts - 1, delay: (_error, attempt) => timer(RETRY_BASE_MS * 2 ** attempt) })
  );
}
