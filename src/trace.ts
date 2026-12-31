export type TraceOutcome = 'found' | 'left' | 'right';

export type TraceStep = {
  low: number;
  high: number;
  mid: number;
  value: number;
  comparisons: number;
  outcome: TraceOutcome;
};

export type SearchTrace = {
  index: number;
  comparisons: number;
  steps: TraceStep[];
};

export function traceSearch(
  sorted: readonly number[],
  target: number,
): SearchTrace {
  let low = 0;
  let high = sorted.length - 1;
  let comparisons = 0;
  const steps: TraceStep[] = [];

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    const value = sorted[mid]!;

    comparisons++;
    if (value === target) {
      steps.push({
        low,
        high,
        mid,
        value,
        comparisons,
        outcome: 'found',
      });
      return { index: mid, comparisons, steps };
    }

    comparisons++;
    const outcome: TraceOutcome = target < value ? 'left' : 'right';
    steps.push({ low, high, mid, value, comparisons, outcome });

    if (outcome === 'left') high = mid - 1;
    else low = mid + 1;
  }

  return { index: -1, comparisons, steps };
}
