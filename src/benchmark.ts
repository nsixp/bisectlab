import {
  binarySearchIterative,
  binarySearchRecursive,
  type SearchResult,
} from './search.ts';

export type SearchAlgo = (
  sorted: readonly number[],
  target: number,
) => SearchResult;

export type BenchmarkResult = {
  index: number;
  comparisons: number;
  totalMs: number;
  averageMs: number;
};

export type BenchmarkRow = {
  n: number;
  repetitions: number;
  target: number;
  iterative: BenchmarkResult;
  recursive: BenchmarkResult;
};

export const DEFAULT_REPETITIONS = 1_000;

function measure(
  algorithm: SearchAlgo,
  sorted: readonly number[],
  target: number,
  repetitions: number,
): BenchmarkResult {
  const { index, comparisons } = algorithm(sorted, target);

  const start = performance.now();
  for (let i = 0; i < repetitions; i++) algorithm(sorted, target);
  const totalMs = performance.now() - start;

  return { index, comparisons, totalMs, averageMs: totalMs / repetitions };
}

// n = ukuran input (prefix data terurut), repetitions = K pengulangan timing.
export function benchmark(
  prices: readonly number[],
  n: number,
  target: number,
  repetitions = DEFAULT_REPETITIONS,
): BenchmarkRow {
  if (!Number.isInteger(n) || n < 1 || n > prices.length) {
    throw new RangeError(`n harus bilangan bulat 1..${prices.length}`);
  }
  if (!Number.isInteger(repetitions) || repetitions < 1) {
    throw new RangeError('repetitions harus bilangan bulat >= 1');
  }

  const sorted = prices.slice(0, n);

  return {
    n,
    repetitions,
    target,
    iterative: measure(binarySearchIterative, sorted, target, repetitions),
    recursive: measure(binarySearchRecursive, sorted, target, repetitions),
  };
}
