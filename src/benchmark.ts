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

export type Scenario = 'best' | 'average' | 'worst';

export type ScenarioResult = {
  comparisons: number;
  totalMs: number;
  averageMs: number;
};

export type ScenarioBenchmark = {
  n: number;
  scenario: Scenario;
  repetitions: number;
  targetCount: number;
  iterative: ScenarioResult;
  recursive: ScenarioResult;
};

export const DEFAULT_REPETITIONS = 1_000;
export const DEFAULT_BENCHMARK_REPETITIONS = 20_000;

function assertN(prices: readonly number[], n: number): void {
  if (!Number.isInteger(n) || n < 1 || n > prices.length) {
    throw new RangeError(`n harus bilangan bulat 1..${prices.length}`);
  }
}

const WARMUP_REPETITIONS = 1_000;

function measure(
  algorithm: SearchAlgo,
  sorted: readonly number[],
  target: number,
  repetitions: number,
): BenchmarkResult {
  const { index, comparisons } = algorithm(sorted, target);
  const warmup = Math.min(repetitions, WARMUP_REPETITIONS);
  let sink = 0;

  for (let i = 0; i < warmup; i++) {
    sink ^= algorithm(sorted, target).index;
  }

  const start = performance.now();
  for (let i = 0; i < repetitions; i++) {
    sink ^= algorithm(sorted, target).index;
  }
  const totalMs = performance.now() - start;
  if (sink === Number.MAX_SAFE_INTEGER) {
    throw new Error('unreachable');
  }

  return { index, comparisons, totalMs, averageMs: totalMs / repetitions };
}

// n = ukuran input (prefix data terurut), repetitions = K pengulangan timing.
export function benchmark(
  prices: readonly number[],
  n: number,
  target: number,
  repetitions = DEFAULT_REPETITIONS,
): BenchmarkRow {
  assertN(prices, n);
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

export function scenarioTargets(
  prices: readonly number[],
  n: number,
  scenario: Scenario,
): number[] {
  assertN(prices, n);

  if (scenario === 'best') return [prices[Math.floor((n - 1) / 2)]!];
  if (scenario === 'worst') {
    const max = prices[n - 1]!;
    return [Number.isFinite(max) ? max + Math.max(1, Math.abs(max) * 1e-9) : Number.NaN];
  }

  const targets: number[] = [];
  for (let i = 0; i < 16; i++) {
    targets.push(prices[Math.floor((i * (n - 1)) / 15)]!);
  }
  return [...new Set(targets)];
}

function measureScenario(
  algorithm: SearchAlgo,
  sorted: readonly number[],
  targets: readonly number[],
  repetitions: number,
): ScenarioResult {
  let comparisons = 0;
  let sink = 0;
  for (const target of targets) {
    const res = algorithm(sorted, target);
    comparisons += res.comparisons;
    sink ^= res.index;
  }
  comparisons /= targets.length;

  const warmup = Math.min(repetitions, WARMUP_REPETITIONS);
  for (let i = 0; i < warmup; i++) {
    sink ^= algorithm(sorted, targets[i % targets.length]!).index;
  }

  const start = performance.now();
  for (let i = 0; i < repetitions; i++) {
    sink ^= algorithm(sorted, targets[i % targets.length]!).index;
  }
  const totalMs = performance.now() - start;
  if (sink === Number.MAX_SAFE_INTEGER) {
    throw new Error('unreachable');
  }

  return { comparisons, totalMs, averageMs: totalMs / repetitions };
}

export function benchmarkScenario(
  prices: readonly number[],
  n: number,
  scenario: Scenario,
  repetitions = DEFAULT_BENCHMARK_REPETITIONS,
): ScenarioBenchmark {
  assertN(prices, n);
  if (!Number.isInteger(repetitions) || repetitions < 1) {
    throw new RangeError('repetitions harus bilangan bulat >= 1');
  }

  const sorted = prices.slice(0, n);
  const targets = scenarioTargets(prices, n, scenario);

  return {
    n,
    scenario,
    repetitions,
    targetCount: targets.length,
    iterative: measureScenario(
      binarySearchIterative,
      sorted,
      targets,
      repetitions,
    ),
    recursive: measureScenario(
      binarySearchRecursive,
      sorted,
      targets,
      repetitions,
    ),
  };
}
