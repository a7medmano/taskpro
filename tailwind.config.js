/**
 * Tailwind reads every value from the CSS custom properties that src/styles/_tokens.scss
 * emits, so the palette, radii, type scale, shadows and spacing are defined once, in Sass.
 *
 * The three breakpoints cannot be read from a custom property (a media query will not
 * take one), so they are repeated here from the $breakpoints map in the same file.
 */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    screens: { sm: '760px', md: '900px', lg: '1080px' },
    extend: {
      colors: {
        page: 'var(--bg)',
        card: 'var(--card)',
        panel: 'var(--panel)',
        'panel-2': 'var(--panel-2)',
        fg: 'var(--fg)',
        'fg-2': 'var(--fg-2)',
        mut: 'var(--mut)',
        'mut-2': 'var(--mut-2)',
        line: 'var(--line)',
        'line-2': 'var(--line-2)',
        acc: 'var(--acc)',
        'acc-2': 'var(--acc-2)',
        'acc-3': 'var(--acc-3)',
        'acc-3-line': 'var(--acc-3-line)',
        'acc-soft': 'var(--acc-soft)',
        'acc-line': 'var(--acc-line)',
        ok: 'var(--ok)',
        warn: 'var(--warn)',
        bad: 'var(--bad)',
        todo: 'var(--todo)',
        prog: 'var(--prog)',
        done: 'var(--done)',
        'hi-bg': 'var(--hi-bg)',
        'hi-line': 'var(--hi-line)',
        'med-bg': 'var(--med-bg)',
        'med-line': 'var(--med-line)',
        'low-bg': 'var(--low-bg)',
        'low-line': 'var(--low-line)',
        'bad-bg': 'var(--bad-bg)',
        'bad-bg-2': 'var(--bad-bg-2)',
        'bad-line': 'var(--bad-line)',
        'bad-ink': 'var(--bad-ink)',
      },
      backgroundImage: {
        grad: 'var(--grad)',
        caret: 'var(--select-caret)',
      },
      borderRadius: {
        xs: 'var(--r-xs)',
        sm: 'var(--r-sm)',
        DEFAULT: 'var(--r)',
        lg: 'var(--r-lg)',
        xl: 'var(--r-xl)',
        full: 'var(--r-full)',
      },
      boxShadow: {
        1: 'var(--sh-1)',
        2: 'var(--sh-2)',
        glow: 'var(--glow)',
      },
      fontFamily: {
        display: 'var(--font-display)',
        body: 'var(--font-body)',
      },
      fontSize: {
        micro: 'var(--fs-micro)',
        xs: 'var(--fs-xs)',
        sm: 'var(--fs-sm)',
        DEFAULT: 'var(--fs)',
        md: 'var(--fs-md)',
        lg: 'var(--fs-lg)',
        h1: 'var(--fs-h1)',
        h2: 'var(--fs-h2)',
      },
      spacing: {
        1: 'var(--sp-1)',
        2: 'var(--sp-2)',
        3: 'var(--sp-3)',
        4: 'var(--sp-4)',
        5: 'var(--sp-5)',
        6: 'var(--sp-6)',
        8: 'var(--sp-8)',
        10: 'var(--sp-10)',
      },
      transitionTimingFunction: {
        brand: 'var(--ease)',
      },
    },
  },
  plugins: [],
};
