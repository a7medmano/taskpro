/**
 * The utility strings TaskPro repeats across pages, kept in one place so the same
 * button, pill or field is spelled the same way everywhere. These are Tailwind
 * utilities only: no rule here emits CSS of its own.
 */

const btnBase =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-transparent font-body text font-bold leading-none whitespace-nowrap no-underline transition-[transform_.22s_var(--ease),background-color_.2s,border-color_.2s,box-shadow_.2s,color_.2s] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50';

export const ui = {
  // surfaces
  card: 'rounded-lg border border-line bg-card p-4',
  cardLg: 'rounded-lg border border-line bg-card p-5',
  legend: 'mt-4 mb-0 border-t border-line-2 pt-3 text-xs leading-[1.6] text-mut',

  // type
  eyebrow: 'm-0 text-micro font-bold uppercase tracking-[.14em] text-mut',
  pageHead: 'mb-5',
  pageTitle: 'text-h1',
  pageSub: 'mt-[6px] max-w-[62ch] text-sm text-mut',

  // buttons
  btn: btnBase + ' px-[18px] py-[10px]',
  btnSm: btnBase + ' px-[14px] py-[7px] text-xs',
  btnPrimary: 'bg-grad text-white shadow-[0_0_0_rgba(74,99,255,0)] hover:-translate-y-[2px] hover:shadow-glow',
  btnGhost: 'border-acc-line bg-white text-acc-2 hover:-translate-y-px hover:bg-acc-3 hover:text-acc-2',
  btnQuiet: 'border-line bg-transparent text-fg-2 hover:border-acc-line hover:bg-[rgba(74,99,255,.06)] hover:text-acc-2',
  btnDanger: 'border-bad-line bg-bad-bg text-bad hover:bg-bad-bg-2 hover:text-bad-ink',
  link: 'border-b border-transparent font-semibold text-acc-2 no-underline transition-[border-color,color] duration-200 hover:border-acc-line hover:text-fg',

  // form
  field: 'flex flex-col gap-[6px] text-micro font-bold uppercase tracking-[.1em] text-mut',
  fieldLabel: 'block overflow-hidden text-ellipsis whitespace-nowrap leading-[14px]',
  input:
    'w-full rounded-sm border border-line bg-panel px-3 py-[10px] font-body text leading-[normal] text-fg outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-mut-2 hover:border-acc-3-line focus:border-acc focus:bg-panel-2 focus:shadow-[0_0_0_3px_var(--acc-soft)]',
  select:
    'w-full cursor-pointer appearance-none rounded-sm border border-line bg-panel bg-caret bg-[position:right_11px_center] bg-no-repeat px-3 py-[10px] pr-8 font-body text leading-[normal] text-fg outline-none transition-[border-color,box-shadow,background-color] duration-200 hover:border-acc-3-line focus:border-acc focus:bg-panel-2 focus:shadow-[0_0_0_3px_var(--acc-soft)]',

  // bits
  spinner: 'spinner mx-auto my-12 h-7 w-7 rounded-full border-[3px] border-line border-t-acc',
  skel: 'skel mb-[10px] h-[74px] rounded bg-[linear-gradient(90deg,#e6e9fa,#f5f6ff,#e6e9fa)] bg-[length:200%_100%]',
  err: 'flex flex-wrap items-center gap-3 rounded border border-bad-line bg-bad-bg px-4 py-[14px] text-bad-ink',
  empty: 'flex flex-col items-center gap-[10px] px-4 py-8 text-center text-sm text-mut',
  emptyBig: 'font-display text-md font-bold text-fg-2',

  // pills
  pill: 'inline-flex items-center gap-[5px] whitespace-nowrap rounded-full border border-transparent px-[9px] py-[3px] text-micro font-bold tracking-[.04em]',
  pillCount: 'bg-panel-2 text-mut border-line-2 tabular-nums',
  pillTag: 'bg-acc-3 text-acc-2 border-acc-3-line',
  pillDashed: 'border-dashed',

  // avatars
  av: 'inline-grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-white bg-[hsl(var(--h,220)_60%_45%)] text-[11px] font-extrabold tracking-[.02em] text-white',
  avXs: 'inline-grid h-[22px] w-[22px] flex-none place-items-center rounded-full border-2 border-white bg-[hsl(var(--h,220)_60%_45%)] text-[9px] font-extrabold tracking-[.02em] text-white',
  avLg: 'inline-grid h-[52px] w-[52px] flex-none place-items-center rounded-full border-2 border-white bg-[hsl(var(--h,220)_60%_45%)] text-[16px] font-extrabold tracking-[.02em] text-white',
};

/** The tint for a task priority pill. */
export function priorityPill(p: string): string {
  return (
    {
      High: 'bg-hi-bg text-bad border-hi-line',
      Medium: 'bg-med-bg text-warn border-med-line',
      Low: 'bg-low-bg text-ok border-low-line',
    }[p] ?? 'bg-panel-2 text-mut border-line-2'
  );
}
