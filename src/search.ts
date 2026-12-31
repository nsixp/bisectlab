export type SearchResult = {
  index: number;
  comparisons: number;
};

export function binarySearchIterative(
  sorted: readonly number[],
  target: number,
): SearchResult {
  let low = 0;
  let high = sorted.length - 1;
  let comparisons = 0;

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    const value = sorted[mid]!;

    comparisons++;
    if (value === target) return { index: mid, comparisons };

    comparisons++;
    if (target < value) high = mid - 1;
    else low = mid + 1;
  }

  return { index: -1, comparisons };
}

export function binarySearchRecursive(
  sorted: readonly number[],
  target: number,
): SearchResult {
  function search(low: number, high: number): SearchResult {
    if (low > high) return { index: -1, comparisons: 0 };

    const mid = low + Math.floor((high - low) / 2);
    const value = sorted[mid]!;

    if (value === target) return { index: mid, comparisons: 1 };

    const next = target < value ? search(low, mid - 1) : search(mid + 1, high);

    return { index: next.index, comparisons: next.comparisons + 2 };
  }

  return search(0, sorted.length - 1);
}
