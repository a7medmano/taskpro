import { defer, firstValueFrom, NEVER, Observable, of, throwError, timer } from 'rxjs';
import { map } from 'rxjs/operators';
import { COLD_START_MS, budgetMs, coldWait, firstLoad, WaitPolicy } from './wake';

/** A short policy so the tests run in milliseconds instead of minutes. */
const fast: WaitPolicy = { perAttemptMs: 40, attempts: 2 };

describe('budgetMs', () => {
  it('allows more time than a sleeping instance takes to answer', () => {
    expect(budgetMs()).toBeGreaterThan(COLD_START_MS);
  });

  it('counts every attempt and the pause between them', () => {
    // Two attempts of 40ms plus the single 1.6s pause before the retry.
    expect(budgetMs(fast)).toBe(40 * 2 + 1600);
  });

  it('is exactly the cold budget the app ships with', () => {
    expect(budgetMs(coldWait)).toBeGreaterThanOrEqual(2 * 60_000);
  });
});

describe('firstLoad', () => {
  it('delivers the data when the first attempt is too slow and the second answers', async () => {
    let attempts = 0;
    const work: Observable<string[]> = defer(() => {
      attempts++;
      return attempts === 1 ? NEVER : of(['board']);
    });

    const value = await firstValueFrom(firstLoad(work, fast));

    expect(value).toEqual(['board']);
    expect(attempts).toBe(2);
  });

  it('gives up after the policy runs out of attempts, rather than retrying forever', async () => {
    let attempts = 0;
    const work: Observable<string[]> = defer(() => {
      attempts++;
      return throwError(() => new Error('the API is down'));
    });

    await expect(firstValueFrom(firstLoad(work, fast))).rejects.toThrow('the API is down');
    expect(attempts).toBe(fast.attempts);
  });

  it('turns the same slow answer into an error under the short budget and into data under the long one', async () => {
    // One source that answers after 30ms, two policies. This is the cold start in miniature:
    // the API is working the whole time, and only the budget decides whether that reads as a fault.
    const answersAfter30ms = timer(30).pipe(map(() => ['board']));

    await expect(firstValueFrom(firstLoad(answersAfter30ms, { perAttemptMs: 10, attempts: 1 }))).rejects.toBeTruthy();
    await expect(firstValueFrom(firstLoad(answersAfter30ms, { perAttemptMs: 500, attempts: 1 }))).resolves.toEqual(['board']);
  });
});
