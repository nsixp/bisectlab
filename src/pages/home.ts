import type { DatasetSummary } from '../data.ts';
import { numberFormat, priceFormat } from '../format.ts';

const $ = <T extends HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Elemen tidak ditemukan: ${selector}`);
  return element;
};

export function updateHome(summary: DatasetSummary, maxN: number): void {
  const maxComparisons =
    maxN > 0 ? 2 * (Math.floor(Math.log2(maxN)) + 1) : 0;

  $<HTMLElement>('#home-total-rows').textContent = numberFormat.format(
    summary.total_rows,
  );
  $<HTMLElement>('#home-sampled').textContent = numberFormat.format(
    summary.sampled_rows,
  );
  $<HTMLElement>('#home-categories').textContent = numberFormat.format(
    summary.categories,
  );
  $<HTMLElement>('#home-price-range').textContent =
    `${priceFormat.format(summary.min_price)} – ` +
    `${priceFormat.format(summary.max_price)}`;
  $<HTMLElement>('#home-linear-steps').textContent = numberFormat.format(maxN);
  $<HTMLElement>('#home-binary-comparisons').textContent =
    numberFormat.format(maxComparisons);
}

export function setHomeUnavailable(): void {
  for (const id of [
    '#home-total-rows',
    '#home-sampled',
    '#home-categories',
    '#home-price-range',
    '#home-linear-steps',
    '#home-binary-comparisons',
  ]) {
    $<HTMLElement>(id).textContent = 'Gagal dimuat';
  }
}
