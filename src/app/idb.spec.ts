import 'fake-indexeddb/auto';
import { idbDelete, idbGet, idbSet } from './idb';

describe('IndexedDB wrapper', () => {
  it('stores and reads back structured data', async () => {
    await idbSet('k', { order: [3, 1, 2], nested: { a: true } });
    expect(await idbGet('k')).toEqual({ order: [3, 1, 2], nested: { a: true } });
  });
  it('returns undefined for a missing key', async () => {
    expect(await idbGet('nope')).toBeUndefined();
  });
  it('overwrites and deletes', async () => {
    await idbSet('x', 1); await idbSet('x', 2);
    expect(await idbGet('x')).toBe(2);
    await idbDelete('x');
    expect(await idbGet('x')).toBeUndefined();
  });
});
