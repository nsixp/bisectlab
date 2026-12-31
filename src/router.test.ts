// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initRouter, parseRoute } from './router';

describe('parseRoute', () => {
  it('hash kosong atau akar menjadi /', () => {
    expect(parseRoute('')).toBe('/');
    expect(parseRoute('#')).toBe('/');
    expect(parseRoute('#/')).toBe('/');
  });

  it('mengenali rute yang valid termasuk trailing slash', () => {
    expect(parseRoute('#/cari')).toBe('/cari');
    expect(parseRoute('#/cari/')).toBe('/cari');
    expect(parseRoute('#/benchmark')).toBe('/benchmark');
    expect(parseRoute('#/benchmark/')).toBe('/benchmark');
    expect(parseRoute('#/analisis')).toBe('/analisis');
    expect(parseRoute('#/analisis/')).toBe('/analisis');
  });

  it('rute tak dikenal jatuh ke /', () => {
    expect(parseRoute('#/lain')).toBe('/');
    expect(parseRoute('#/cari/extra')).toBe('/');
  });
});

describe('initRouter', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <nav>
        <a href="#/" data-nav>Beranda</a>
        <a href="#/cari" data-nav>Cari</a>
      </nav>
      <section class="page" data-route="/">
        <h1 tabindex="-1">Beranda</h1>
      </section>
      <section class="page" data-route="/cari">
        <h1 tabindex="-1">Cari</h1>
      </section>
    `;
    window.scrollTo = vi.fn();
    window.location.hash = '#/';
  });

  it('menampilkan halaman sesuai hash, mengatur aria-current dan title, serta memfokuskan h1 saat hashchange', () => {
    const onRoute = vi.fn();
    initRouter(onRoute);

    const homePage = document.querySelector<HTMLElement>('[data-route="/"]')!;
    const searchPage = document.querySelector<HTMLElement>('[data-route="/cari"]')!;
    const homeLink = document.querySelector<HTMLAnchorElement>('a[href="#/"]')!;
    const searchLink = document.querySelector<HTMLAnchorElement>('a[href="#/cari"]')!;

    expect(homePage.hidden).toBe(false);
    expect(searchPage.hidden).toBe(true);
    expect(homeLink.getAttribute('aria-current')).toBe('page');
    expect(searchLink.hasAttribute('aria-current')).toBe(false);
    expect(document.title).toBe('Beranda · BisectLab');
    expect(onRoute).toHaveBeenCalledWith('/');

    window.location.hash = '#/cari';
    window.dispatchEvent(new HashChangeEvent('hashchange'));

    expect(homePage.hidden).toBe(true);
    expect(searchPage.hidden).toBe(false);
    expect(searchLink.getAttribute('aria-current')).toBe('page');
    expect(document.title).toBe('Cari · BisectLab');
    expect(document.activeElement?.textContent).toBe('Cari');
    expect(onRoute).toHaveBeenCalledWith('/cari');
  });

  it('mengarahkan rute tak dikenal ke #/', () => {
    window.location.hash = '#/tidak-ada';
    initRouter();
    expect(window.location.hash).toBe('#/');
  });
});
