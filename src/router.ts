export type Route = '/' | '/cari' | '/benchmark' | '/analisis';

const ROUTES: readonly Route[] = ['/', '/cari', '/benchmark', '/analisis'];

const TITLES: Record<Route, string> = {
  '/': 'Beranda · BisectLab',
  '/cari': 'Cari · BisectLab',
  '/benchmark': 'Benchmark · BisectLab',
  '/analisis': 'Analisis · BisectLab',
};

export function parseRoute(hash: string): Route {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const path = raw.length > 1 && raw.endsWith('/') ? raw.slice(0, -1) : raw;
  return (ROUTES as readonly string[]).includes(path) ? (path as Route) : '/';
}

export function initRouter(onRouteChange?: (route: Route) => void): void {
  const render = (moveFocus: boolean) => {
    const route = parseRoute(window.location.hash);
    const target = `#${route}`;
    if (window.location.hash !== target) {
      history.replaceState(null, '', target);
    }

    let activePage: HTMLElement | null = null;
    for (const page of document.querySelectorAll<HTMLElement>('.page[data-route]')) {
      const isMatch = page.dataset.route === route;
      page.hidden = !isMatch;
      if (isMatch) activePage = page;
    }

    for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-nav]')) {
      if (link.getAttribute('href') === target) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    }

    document.title = TITLES[route];
    window.scrollTo(0, 0);

    if (moveFocus && activePage) {
      const heading = activePage.querySelector<HTMLElement>('h1[tabindex="-1"]');
      heading?.focus({ preventScroll: true });
    }

    onRouteChange?.(route);
  };

  window.addEventListener('hashchange', () => render(true));
  render(false);
}
