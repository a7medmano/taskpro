import { applyOrder, placeInColumn } from './order';

const t = (id: number, status: string) => ({ id, status });

describe('placeInColumn', () => {
  const all = [t(1, 'todo'), t(2, 'todo'), t(3, 'progress'), t(4, 'todo'), t(5, 'done')];
  const col = (s: string) => all.filter(x => x.status === s);

  it('reorders inside a column', () => {
    const r = placeInColumn(all, col('todo'), 4, 'todo', 0);
    expect(r.filter(x => x.status === 'todo').map(x => x.id)).toEqual([4, 1, 2]);
  });
  it('moves to another column at a given position', () => {
    const r = placeInColumn(all, col('done'), 1, 'done', 0);
    expect(r.find(x => x.id === 1)!.status).toBe('done');
    expect(r.filter(x => x.status === 'done').map(x => x.id)).toEqual([1, 5]);
  });
  it('appends after the last card when the index is past the end', () => {
    const r = placeInColumn(all, col('progress'), 2, 'progress', 5);
    expect(r.filter(x => x.status === 'progress').map(x => x.id)).toEqual([3, 2]);
  });
  it('drops into an empty column', () => {
    const r = placeInColumn([t(1, 'todo')], [], 1, 'done', 0);
    expect(r).toEqual([t(1, 'done')]);
  });
  it('ignores an unknown id and does not mutate the input', () => {
    expect(placeInColumn(all, col('todo'), 99, 'todo', 0)).toBe(all);
    expect(all.map(x => x.id)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('applyOrder', () => {
  it('sorts by the saved ids and keeps unknown ids last', () => {
    expect(applyOrder([t(1, ''), t(2, ''), t(3, '')], [3, 1]).map(x => x.id)).toEqual([3, 1, 2]);
  });
  it('returns the list unchanged without a saved order', () => {
    const l = [t(2, ''), t(1, '')];
    expect(applyOrder(l, undefined)).toBe(l);
  });
});
