export type SearchResult = {
  index: number; // -1 kalau tidak ditemukan
  comparisons: number; // jumlah perbandingan yang dieksekusi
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
    const value = sorted[mid];

    comparisons++;
    if (value === target) return { index: mid, comparisons };

    comparisons++;
    if (target < value) high = mid - 1;
    else low = mid + 1;
  }

  return { index: -1, comparisons };
}
