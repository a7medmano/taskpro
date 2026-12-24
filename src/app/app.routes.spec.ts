import { routes } from './app.routes';

describe('routes', () => {
  it('gives every page a title of its own', () => {
    const pages = routes.filter(r => r.loadComponent);
    expect(pages.length).toBeGreaterThan(0);

    for (const page of pages) {
      expect(page.title, `route "${page.path}" has no title`).toBeTruthy();
      expect(page.title).toContain('TaskPro');
    }
  });

  it('does not reuse one title across pages', () => {
    const titles = routes.map(r => r.title).filter((t): t is string => Boolean(t));
    expect(new Set(titles).size).toBe(titles.length);
  });
});
