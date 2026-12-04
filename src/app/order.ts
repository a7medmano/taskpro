/**
 * Pure helpers for board ordering, kept apart from the store so they are easy to test.
 */
export interface Orderable { id: number; status: string }

/**
 * Move one item to a new column and position.
 * `index` is the position inside the visible target column, with the moved item removed.
 * The item goes before the visible item that currently sits at that index, or after the
 * last visible item of the column when the index is past the end.
 */
export function placeInColumn<T extends Orderable>(all: T[], visible: T[], id: number, status: string, index: number): T[] {
  const item = all.find(t => t.id === id);
  if (!item) return all;
  const moved = { ...item, status } as T;
  const rest = all.filter(t => t.id !== id);
  const col = visible.filter(t => t.id !== id);
  const ref = col[index];
  if (ref) {
    const at = rest.findIndex(t => t.id === ref.id);
    return [...rest.slice(0, at), moved, ...rest.slice(at)];
  }
  const last = col[col.length - 1];
  if (last) {
    const at = rest.findIndex(t => t.id === last.id);
    return [...rest.slice(0, at + 1), moved, ...rest.slice(at + 1)];
  }
  return [moved, ...rest];
}

/** Sort `items` by a saved list of ids. Unknown ids keep their relative order, after the known ones. */
export function applyOrder<T extends { id: number }>(items: T[], order: number[] | undefined): T[] {
  if (!order?.length) return items;
  const pos = new Map(order.map((id, i) => [id, i] as const));
  return [...items].sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9));
}
