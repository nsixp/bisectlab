import { describe, expect, it } from 'vitest';
import {
  binarySearchIterative,
  binarySearchRecursive,
  type SearchResult,
} from './search';

type Algo = (sorted: readonly number[], target: number) => SearchResult;

const algorithms: [string, Algo][] = [
  ['iteratif', binarySearchIterative],
  ['rekursif', binarySearchRecursive],
];

const sorted = [1, 3, 5, 7, 9, 11, 13];

describe.each(algorithms)('%s', (_name, search) => {
  it('array kosong', () => {
    expect(search([], 5)).toEqual({ index: -1, comparisons: 0 });
  });

  it('satu elemen', () => {
    expect(search([7], 7)).toEqual({ index: 0, comparisons: 1 });
    expect(search([7], 5)).toEqual({ index: -1, comparisons: 2 });
    expect(search([7], 9)).toEqual({ index: -1, comparisons: 2 });
  });

  it('target di awal, tengah, akhir', () => {
    expect(search(sorted, 1)).toEqual({ index: 0, comparisons: 5 });
    expect(search(sorted, 7)).toEqual({ index: 3, comparisons: 1 });
    expect(search(sorted, 13)).toEqual({ index: 6, comparisons: 5 });
  });

  it('target tidak ada (di bawah, di atas, di celah)', () => {
    expect(search(sorted, 0)).toEqual({ index: -1, comparisons: 6 });
    expect(search(sorted, 14)).toEqual({ index: -1, comparisons: 6 });
    expect(search(sorted, 6)).toEqual({ index: -1, comparisons: 6 });
  });

  it('duplikat mengembalikan indeks yang nilainya cocok', () => {
    const dup = [1, 2, 2, 2, 3];
    const result = search(dup, 2);
    expect(dup[result.index]).toBe(2);
  });

  it('array berpanjang genap dan target non-finite', () => {
    const even = [2, 4, 6, 8];
    expect(search(even, 2)).toEqual({ index: 0, comparisons: 3 });
    expect(search(even, 4)).toEqual({ index: 1, comparisons: 1 });
    expect(search(even, 6)).toEqual({ index: 2, comparisons: 3 });
    expect(search(even, 8)).toEqual({ index: 3, comparisons: 5 });
    expect(search(even, 5)).toEqual({ index: -1, comparisons: 4 });
    expect(search(even, 9)).toEqual({ index: -1, comparisons: 6 });
    expect(search(even, Number.NaN).index).toBe(-1);
    expect(search(even, Number.POSITIVE_INFINITY).index).toBe(-1);
  });

  it('perbandingan ≤ 2(⌊log₂ n⌋ + 1) dan hasil benar', () => {
    let seed = 42;
    const rand =
      () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

    for (let n = 1; n <= 300; n++) {
      const array = Array.from({ length: n }, () => Math.floor(rand() * n)).sort(
        (a, b) => a - b,
      );
      const bound = 2 * (Math.floor(Math.log2(n)) + 1);

      for (const target of [array[0]!, array[n - 1]!, array[n >> 1]!, -1]) {
        const result = search(array, target);
        expect(result.comparisons).toBeLessThanOrEqual(bound);
        if (result.index === -1) expect(array).not.toContain(target);
        else expect(array[result.index]).toBe(target);
      }
    }
  });
});

it('iteratif dan rekursif identik pada pencarian acak', () => {
  let seed = 7;
  const rand =
    () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

  for (let n = 1; n <= 300; n++) {
    const array = Array.from({ length: n }, () => Math.floor(rand() * n)).sort(
      (a, b) => a - b,
    );
    for (const target of [array[0]!, array[n - 1]!, array[n >> 1]!, -1, n + 1]) {
      expect(binarySearchRecursive(array, target)).toEqual(
        binarySearchIterative(array, target),
      );
    }
  }
});
