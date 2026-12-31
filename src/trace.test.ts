import { describe, expect, it } from 'vitest';
import { binarySearchIterative, binarySearchRecursive } from './search';
import { traceSearch } from './trace';

const sorted = [1, 3, 5, 7, 9, 11, 13];

describe('traceSearch', () => {
  it('cocok dengan pencarian iteratif dan rekursif', () => {
    for (const target of [1, 7, 13, 6]) {
      const trace = traceSearch(sorted, target);
      const iterative = binarySearchIterative(sorted, target);
      const recursive = binarySearchRecursive(sorted, target);

      expect(trace.index).toBe(iterative.index);
      expect(trace.index).toBe(recursive.index);
      expect(trace.comparisons).toBe(iterative.comparisons);
      expect(trace.comparisons).toBe(recursive.comparisons);
    }
  });

  it('array kosong', () => {
    expect(traceSearch([], 5)).toEqual({
      index: -1,
      comparisons: 0,
      steps: [],
    });
  });

  it('satu elemen', () => {
    expect(traceSearch([7], 7)).toEqual({
      index: 0,
      comparisons: 1,
      steps: [
        {
          low: 0,
          high: 0,
          mid: 0,
          value: 7,
          comparisons: 1,
          outcome: 'found',
        },
      ],
    });
    expect(traceSearch([7], 5)).toEqual({
      index: -1,
      comparisons: 2,
      steps: [
        {
          low: 0,
          high: 0,
          mid: 0,
          value: 7,
          comparisons: 2,
          outcome: 'left',
        },
      ],
    });
    expect(traceSearch([7], 9)).toEqual({
      index: -1,
      comparisons: 2,
      steps: [
        {
          low: 0,
          high: 0,
          mid: 0,
          value: 7,
          comparisons: 2,
          outcome: 'right',
        },
      ],
    });
  });

  it('target di tengah ditemukan pada langkah pertama', () => {
    const trace = traceSearch(sorted, 7);

    expect(trace.index).toBe(3);
    expect(trace.comparisons).toBe(1);
    expect(trace.steps[0]).toEqual({
      low: 0,
      high: 6,
      mid: 3,
      value: 7,
      comparisons: 1,
      outcome: 'found',
    });
  });

  it('target 1 menelusuri langkah kiri lalu ditemukan', () => {
    const trace = traceSearch(sorted, 1);

    expect(trace.index).toBe(0);
    expect(trace.comparisons).toBe(5);
    expect(trace.steps.map((step) => step.outcome)).toEqual([
      'left',
      'left',
      'found',
    ]);
    expect(trace.steps.map((step) => step.comparisons)).toEqual([2, 4, 5]);
  });

  it('target 8 tidak ada', () => {
    const trace = traceSearch(sorted, 8);

    expect(trace.index).toBe(-1);
    expect(trace.comparisons).toBe(6);
    expect(trace.steps.map((step) => step.outcome)).toEqual([
      'right',
      'left',
      'left',
    ]);
    expect(trace.steps.some((step) => step.outcome === 'found')).toBe(false);
  });

  it('target 13 ditemukan di akhir', () => {
    const trace = traceSearch(sorted, 13);

    expect(trace.index).toBe(6);
    expect(trace.comparisons).toBe(5);
    expect(trace.steps.map((step) => step.outcome)).toEqual([
      'right',
      'right',
      'found',
    ]);
  });

  it('menjaga invarian low <= mid <= high dan value === sorted[mid]', () => {
    for (const target of [0, 1, 4, 7, 10, 13, 20]) {
      const trace = traceSearch(sorted, target);
      for (const step of trace.steps) {
        expect(step.low).toBeLessThanOrEqual(step.mid);
        expect(step.mid).toBeLessThanOrEqual(step.high);
        expect(step.value).toBe(sorted[step.mid]);
      }
    }
  });
});
