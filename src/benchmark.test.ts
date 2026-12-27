import { describe, expect, it } from 'vitest';
import { benchmark, DEFAULT_REPETITIONS } from './benchmark';
import { binarySearchIterative, binarySearchRecursive } from './search';

const prices = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

describe('benchmark', () => {
  it('menolak n dan repetitions yang tidak valid', () => {
    expect(() => benchmark(prices, 0, 5)).toThrow(RangeError);
    expect(() => benchmark(prices, prices.length + 1, 5)).toThrow(RangeError);
    expect(() => benchmark(prices, 1.5, 5)).toThrow(RangeError);
    expect(() => benchmark(prices, 10, 5, 0)).toThrow(RangeError);
    expect(() => benchmark(prices, 10, 5, -1)).toThrow(RangeError);
    expect(() => benchmark(prices, 10, 5, 1.5)).toThrow(RangeError);
    expect(() => benchmark([], 1, 5)).toThrow(RangeError);
  });

  it('mengembalikan hasil sesuai pencarian langsung pada prefix n', () => {
    const n = 5;
    const row = benchmark(prices, n, 3);

    expect(row.n).toBe(n);
    expect(row.target).toBe(3);
    expect(row.repetitions).toBe(DEFAULT_REPETITIONS);
    expect(row.iterative.index).toBe(
      binarySearchIterative(prices.slice(0, n), 3).index,
    );
    expect(row.iterative.comparisons).toBe(
      binarySearchIterative(prices.slice(0, n), 3).comparisons,
    );
    expect(row.recursive.index).toBe(row.iterative.index);
    expect(row.recursive.comparisons).toBe(row.iterative.comparisons);
    expect(row.iterative.totalMs).toBeGreaterThanOrEqual(0);
    expect(row.recursive.totalMs).toBeGreaterThanOrEqual(0);
    expect(row.iterative.averageMs).toBeCloseTo(
      row.iterative.totalMs / DEFAULT_REPETITIONS,
      10,
    );
  });

  it('hanya mencari di dalam n elemen pertama', () => {
    const row = benchmark(prices, 3, 4, 1);

    expect(row.iterative).toMatchObject({ index: -1 });
    expect(row.recursive).toMatchObject({ index: -1 });
  });

  it('iteratif dan rekursif sama untuk target ada maupun tidak ada', () => {
    for (const target of [-1, 1, 5.5, 10, 11]) {
      const row = benchmark(prices, prices.length, target, 1);

      expect(row.recursive).toEqual(
        expect.objectContaining({
          index: row.iterative.index,
          comparisons: row.iterative.comparisons,
        }),
      );
      expect(row.iterative.index).toBe(
        binarySearchIterative(prices, target).index,
      );
      expect(row.recursive.index).toBe(
        binarySearchRecursive(prices, target).index,
      );
    }
  });
});
