export type Route = '/' | '/cari' | '/benchmark' | '/analisis';

const ROUTES: readonly Route[] = ['/', '/cari', '/benchmark', '/analisis'];

const TITLES: Record<Route, string> = {
  '/': 'Beranda · BisectLab',
  '/cari': 'Cari · BisectLab',
  '/benchmark': 'Benchmark · BisectLab',
  '/analisis': 'Analisis · BisectLab',
};

export function parseRoute(hash: string): Route {
  const path = hash.startsWith('#') ? hash.slice(1) : hash;
  return (ROUTES as readonly string[]).includes(path) ? (path as Route) : '/';
}

export function initRouter(): void {
  const render = () => {
    const hash = window.location.hash;
    const known = ROUTES.some((route) => `#${route}` === hash);
    if (!known) history.replaceState(null, '', '#/');
    const route = parseRoute(window.location.hash);

    for (const page of document.querySelectorAll<HTMLElement>('.page[data-route]')) {
      page.hidden = page.dataset.route !== route;
    }

    const target = `#${route}`;
    for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-nav]')) {
      if (link.getAttribute('href') === target) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    }

    document.title = TITLES[route];
    window.scrollTo(0, 0);
  };

  window.addEventListener('hashchange', render);
  render();
}
