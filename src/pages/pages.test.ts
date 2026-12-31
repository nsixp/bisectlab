// @vitest-environment happy-dom
import { beforeAll, describe, expect, it, vi } from 'vitest';
import rawHtml from '../../index.html?raw';
import type { DatasetSummary, Product } from '../data';

vi.mock('chart.js/auto', () => {
  class MockChart {
    static defaults = {
      font: { family: '' },
      color: '',
    };
    destroy = vi.fn();
  }
  return { default: MockChart };
});

document.documentElement.innerHTML = rawHtml.replace(
  /<link[^>]*fonts\.googleapis\.com[^>]*>/gi,
  '',
);

if (!window.matchMedia) {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true,
    media: '',
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  });
}

let homeModule: typeof import('./home');
let searchModule: typeof import('./search');
let benchmarkModule: typeof import('./benchmark');

beforeAll(async () => {
  homeModule = await import('./home');
  searchModule = await import('./search');
  benchmarkModule = await import('./benchmark');
  searchModule.initSearchPage();
  benchmarkModule.initBenchmarkPage();
});

describe('home page', () => {
  it('updateHome mengisi statistik dan setHomeUnavailable menampilkan status gagal', () => {
    const summary: DatasetSummary = {
      source: 'amazon_products.csv',
      generated_at: '2026-01-01T00:00:00+00:00',
      total_rows: 1426337,
      valid_price_rows: 1393565,
      sampled_rows: 100000,
      skipped_rows: 32772,
      sample_seed: 42,
      min_price: 0.01,
      max_price: 19731.81,
      categories: 248,
    };

    homeModule.updateHome(summary, 100000);
    expect(document.querySelector('#home-sampled')?.textContent).toBe('100.000');
    expect(document.querySelector('#home-binary-comparisons')?.textContent).toBe(
      '34',
    );

    homeModule.setHomeUnavailable();
    expect(document.querySelector('#home-total-rows')?.textContent).toBe(
      'Gagal dimuat',
    );
  });
});

describe('search page', () => {
  const products: Product[] = [
    {
      asin: 'B001',
      title: 'Produk Murah',
      price: 10,
      stars: 4.5,
      reviews: 12,
      category_id: 1,
    },
    {
      asin: 'B002',
      title: 'Produk Sedang',
      price: 20,
      stars: 4.7,
      reviews: 34,
      category_id: 1,
    },
    {
      asin: 'B003',
      title: 'Produk Mahal',
      price: 30,
      stars: 4.9,
      reviews: 56,
      category_id: 2,
    },
  ];
  const prices = [10, 20, 30];

  it('menolak target negatif dan merender hasil pencarian valid', () => {
    searchModule.setSearchData(products, prices);

    const form = document.querySelector<HTMLFormElement>('#search-form')!;
    const nInput = document.querySelector<HTMLInputElement>('#n-input')!;
    const targetInput = document.querySelector<HTMLInputElement>('#target-input')!;
    const targetError = document.querySelector<HTMLParagraphElement>('#target-error')!;

    nInput.value = '3';
    targetInput.value = '-5';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(targetError.hidden).toBe(false);
    expect(targetInput.getAttribute('aria-invalid')).toBe('true');

    targetInput.value = '20';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(targetError.hidden).toBe(true);
    expect(document.querySelector<HTMLDivElement>('#result-body')?.hidden).toBe(
      false,
    );
    expect(document.querySelector('#product-title')?.textContent).toBe(
      'Produk Sedang',
    );
    expect(document.querySelector('#trace-list')?.children.length).toBe(1);
  });

  it('setSearchUnavailable menonaktifkan kontrol dan menyembunyikan hasil', () => {
    searchModule.setSearchUnavailable();
    expect(
      document.querySelector<HTMLButtonElement>('#search-button')?.disabled,
    ).toBe(true);
    expect(
      document.querySelector<HTMLInputElement>('#target-input')?.disabled,
    ).toBe(true);
    expect(document.querySelector<HTMLDivElement>('#result-body')?.hidden).toBe(
      true,
    );
    expect(document.querySelector<HTMLElement>('#trace-panel')?.hidden).toBe(
      true,
    );
  });
});

describe('benchmark page', () => {
  it('setBenchmarkUnavailable menonaktifkan tombol run dan memperbarui status', () => {
    benchmarkModule.setBenchmarkUnavailable();
    expect(
      document.querySelector<HTMLButtonElement>('#benchmark-run')?.disabled,
    ).toBe(true);
    expect(document.querySelector('#benchmark-status')?.textContent).toContain(
      'Data gagal dimuat',
    );
  });

  it('setBenchmarkData mengaktifkan kontrol dan menjalankan benchmark', async () => {
    const prices = Array.from({ length: 100 }, (_, i) => i + 1);
    benchmarkModule.setBenchmarkData(prices);

    const runButton = document.querySelector<HTMLButtonElement>('#benchmark-run')!;
    expect(runButton.disabled).toBe(false);

    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-size]')) {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.size === '1' || button.dataset.size === '10'),
      );
    }

    runButton.click();
    await vi.waitFor(() => {
      expect(
        document.querySelector<HTMLDivElement>('#benchmark-results')?.hidden,
      ).toBe(false);
    });

    expect(document.querySelector('#benchmark-tbody')?.children.length).toBe(2);
  });
});
