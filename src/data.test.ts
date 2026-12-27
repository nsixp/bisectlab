import { describe, expect, it } from 'vitest';
import { buildPriceDataset, type Product } from './data';

function product(asin: string, price: number): Product {
  return { asin, title: asin, price, stars: 0, reviews: 0, category_id: 0 };
}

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

  it('tidak memutasi array input', () => {
    const input = [product('C', 3), product('A', 1), product('B', 2)];

    buildPriceDataset(input);

    expect(input.map((p) => p.asin)).toEqual(['C', 'A', 'B']);
  });
});
