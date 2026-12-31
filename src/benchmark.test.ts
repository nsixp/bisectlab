import { describe, expect, it } from 'vitest';
import {
  benchmark,
  benchmarkScenario,
  DEFAULT_BENCHMARK_REPETITIONS,
  DEFAULT_REPETITIONS,
  scenarioTargets,
} from './benchmark';
import { binarySearchIterative, binarySearchRecursive } from './search';

const prices = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

describe('benchmark', () => {
  it('menolak n dan repetitions yang tidak valid', () => {
    expect(() => benchmark(prices, 0, 5)).toThrow(RangeError);
    expect(() => benchmark(prices, Number.NaN, 5)).toThrow(RangeError);
    expect(() => benchmark(prices, Number.POSITIVE_INFINITY, 5)).toThrow(
      RangeError,
    );
    expect(() => benchmark(prices, prices.length + 1, 5)).toThrow(RangeError);
    expect(() => benchmark(prices, 1.5, 5)).toThrow(RangeError);
    expect(() => benchmark(prices, 10, 5, 0)).toThrow(RangeError);
    expect(() => benchmark(prices, 10, 5, -1)).toThrow(RangeError);
    expect(() => benchmark(prices, 10, 5, 1.5)).toThrow(RangeError);
    expect(() => benchmark(prices, 10, 5, Number.NaN)).toThrow(RangeError);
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

describe('scenarioTargets', () => {
  it('memilih target sesuai skenario', () => {
    const best = scenarioTargets(prices, 10, 'best');
    expect(best).toEqual([prices[4]!]);

    const worst = scenarioTargets(prices, 10, 'worst');
    expect(worst).toEqual([prices[9]! + 1]);
    expect(prices.slice(0, 10)).not.toContain(worst[0]);

    const average = scenarioTargets(prices, 10, 'average');
    expect(average).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('average case membuang target duplikat dengan urutan asli', () => {
    const dup = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5];
    expect(scenarioTargets(dup, 10, 'average')).toEqual([1, 2, 3, 4, 5]);
  });

  it('n = 1 dan n > 16 menghasilkan target sesuai skenario', () => {
    expect(scenarioTargets([5, 6, 7], 1, 'best')).toEqual([5]);
    expect(scenarioTargets([5, 6, 7], 1, 'worst')).toEqual([6]);
    expect(scenarioTargets([5, 6, 7], 1, 'average')).toHaveLength(1);

    const large = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(scenarioTargets(large, 100, 'average')).toHaveLength(16);
  });

  it('menolak n yang tidak valid', () => {
    expect(() => scenarioTargets(prices, 0, 'best')).toThrow(RangeError);
    expect(() => scenarioTargets(prices, prices.length + 1, 'best')).toThrow(
      RangeError,
    );
    expect(() => scenarioTargets(prices, 1.5, 'best')).toThrow(RangeError);
  });
});

describe('benchmarkScenario', () => {
  it('menghitung comparisons dan waktu per skenario', () => {
    const worst = benchmarkScenario(prices, 10, 'worst');
    expect(worst.iterative.comparisons).toBe(8);
    expect(worst.recursive.comparisons).toBe(8);
    expect(worst.n).toBe(10);
    expect(worst.scenario).toBe('worst');
    expect(worst.repetitions).toBe(DEFAULT_BENCHMARK_REPETITIONS);
    expect(worst.targetCount).toBe(1);
    expect(worst.iterative.averageMs).toBeGreaterThanOrEqual(0);
    expect(worst.iterative.totalMs).toBeGreaterThanOrEqual(0);
    expect(worst.recursive.averageMs).toBeGreaterThanOrEqual(0);
    expect(worst.recursive.totalMs).toBeGreaterThanOrEqual(0);

    const best = benchmarkScenario(prices, 10, 'best');
    expect(best.iterative.comparisons).toBe(1);
    expect(best.recursive.comparisons).toBe(1);

    const average = benchmarkScenario(prices, 10, 'average');
    expect(average.targetCount).toBe(10);
    expect(average.iterative.comparisons).toBeCloseTo(4.8, 10);
    expect(average.recursive.comparisons).toBeCloseTo(4.8, 10);
    expect(best.targetCount).toBe(1);
    expect(worst.targetCount).toBe(1);
  });

  it('menolak n yang tidak valid', () => {
    expect(() => benchmarkScenario(prices, 0, 'worst', 1)).toThrow(RangeError);
    expect(() =>
      benchmarkScenario(prices, prices.length + 1, 'worst', 1),
    ).toThrow(RangeError);
    expect(() => benchmarkScenario(prices, 1.5, 'worst', 1)).toThrow(
      RangeError,
    );
  });

  it('menolak repetitions yang tidak valid', () => {
    expect(() => benchmarkScenario(prices, 10, 'worst', 0)).toThrow(RangeError);
    expect(() => benchmarkScenario(prices, 10, 'worst', -1)).toThrow(
      RangeError,
    );
    expect(() => benchmarkScenario(prices, 10, 'worst', 1.5)).toThrow(
      RangeError,
    );
  });
});
