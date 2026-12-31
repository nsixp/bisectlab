import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildPriceDataset,
  loadProducts,
  loadSummary,
  type Product,
} from './data';

function product(asin: string, price: number): Product {
  return { asin, title: asin, price, stars: 0, reviews: 0, category_id: 0 };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('buildPriceDataset', () => {
  it('array kosong', () => {
    expect(buildPriceDataset([])).toEqual({ products: [], prices: [] });
  });

  it('mengurutkan berdasarkan harga menaik dan prices sejajar products', () => {
    const input = [product('C', 3), product('A', 1), product('B', 2)];

    const { products, prices } = buildPriceDataset(input);

    expect(products.map((p) => p.asin)).toEqual(['A', 'B', 'C']);
    expect(prices).toEqual([1, 2, 3]);
    expect(prices).toEqual(products.map((p) => p.price));
  });

  it('harga sama diurutkan berdasarkan asin menaik', () => {
    const input = [
      product('B', 5),
      product('A', 5),
      product('C', 5),
      product('D', 1),
    ];

    const { products, prices } = buildPriceDataset(input);

    expect(products.map((p) => p.asin)).toEqual(['D', 'A', 'B', 'C']);
    expect(prices).toEqual([1, 5, 5, 5]);
  });

  it('memfilter harga NaN atau Infinity agar keterurutan terjaga', () => {
    const input = [
      product('A', 10),
      product('BAD1', Number.NaN),
      product('BAD2', Number.POSITIVE_INFINITY),
      product('B', 2),
    ];

    const { products, prices } = buildPriceDataset(input);

    expect(products.map((p) => p.asin)).toEqual(['B', 'A']);
    expect(prices).toEqual([2, 10]);
  });

  it('tidak memutasi array input', () => {
    const input = [product('C', 3), product('A', 1), product('B', 2)];

    buildPriceDataset(input);

    expect(input.map((p) => p.asin)).toEqual(['C', 'A', 'B']);
  });
});

describe('loadProducts & loadSummary', () => {
  it('loadProducts memuat dan memvalidasi JSON produk', async () => {
    const sample = [product('A', 9.99)];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => sample,
      }),
    );

    await expect(loadProducts()).resolves.toEqual(sample);
  });

  it('loadProducts melempar error saat HTTP gagal atau format tidak valid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 500 }),
    );
    await expect(loadProducts()).rejects.toThrow('gagal memuat data: 500');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ bad: true }) }),
    );
    await expect(loadProducts()).rejects.toThrow('format data produk tidak valid');
  });

  it('loadSummary memuat dan memvalidasi ringkasan', async () => {
    const summary = {
      source: 'test.csv',
      generated_at: '2026-01-01T00:00:00+00:00',
      total_rows: 10,
      valid_price_rows: 9,
      sampled_rows: 5,
      skipped_rows: 1,
      sample_seed: 42,
      min_price: 1,
      max_price: 10,
      categories: 2,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => summary,
      }),
    );

    await expect(loadSummary()).resolves.toEqual(summary);
  });

  it('loadSummary melempar error saat HTTP gagal atau format tidak valid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 404 }),
    );
    await expect(loadSummary()).rejects.toThrow('gagal memuat ringkasan: 404');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => [] }),
    );
    await expect(loadSummary()).rejects.toThrow('format ringkasan dataset tidak valid');
  });
});
