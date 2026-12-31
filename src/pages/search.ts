import {
  benchmark,
  type BenchmarkResult,
  type BenchmarkRow,
} from '../benchmark.ts';
import type { Product } from '../data.ts';
import {
  amountFormat,
  numberFormat,
  priceFormat,
  timeFormat,
} from '../format.ts';
import { traceSearch, type TraceStep } from '../trace.ts';

const REPETITIONS = 50_000;

const OUTCOME_LABELS: Record<TraceStep['outcome'], string> = {
  found: 'cocok',
  left: 'cari di kiri',
  right: 'cari di kanan',
};

type TargetPreset = 'min' | 'median' | 'max' | 'missing';

const $ = <T extends HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Elemen tidak ditemukan: ${selector}`);
  return element;
};

const form = $<HTMLFormElement>('#search-form');
const nInput = $<HTMLInputElement>('#n-input');
const nHint = $<HTMLParagraphElement>('#n-hint');
const nError = $<HTMLParagraphElement>('#n-error');
const targetInput = $<HTMLInputElement>('#target-input');
const targetHint = $<HTMLParagraphElement>('#target-hint');
const targetError = $<HTMLParagraphElement>('#target-error');
const searchButton = $<HTMLButtonElement>('#search-button');
const presetChips = [
  ...document.querySelectorAll<HTMLButtonElement>('[data-preset]'),
];
const targetChips = [
  ...document.querySelectorAll<HTMLButtonElement>('[data-target-preset]'),
];
const algorithmRadios = [
  ...document.querySelectorAll<HTMLInputElement>('input[name="algorithm"]'),
];

const resultEmpty = $<HTMLParagraphElement>('#result-empty');
const resultBody = $<HTMLDivElement>('#result-body');
const resultStatus = $<HTMLSpanElement>('#result-status');
const productWell = $<HTMLDivElement>('#product');
const productInitials = $<HTMLDivElement>('#product-initials');
const productTitle = $<HTMLParagraphElement>('#product-title');
const productAsin = $<HTMLSpanElement>('#product-asin');
const productStars = $<HTMLSpanElement>('#product-stars');
const productReviews = $<HTMLSpanElement>('#product-reviews');
const productPrice = $<HTMLSpanElement>('#product-price');
const metricIndex = $<HTMLElement>('#metric-index');
const metricComparisons = $<HTMLElement>('#metric-comparisons');
const metricTime = $<HTMLElement>('#metric-time');

const tableEmpty = $<HTMLParagraphElement>('#table-empty');
const tableWrap = $<HTMLDivElement>('#table-wrap');
const rowIterative = $<HTMLTableRowElement>('#row-iterative');
const rowRecursive = $<HTMLTableRowElement>('#row-recursive');
const iterAverage = $<HTMLSpanElement>('#iter-average');
const iterTotal = $<HTMLSpanElement>('#iter-total');
const iterComparisons = $<HTMLSpanElement>('#iter-comparisons');
const recAverage = $<HTMLSpanElement>('#rec-average');
const recTotal = $<HTMLSpanElement>('#rec-total');
const recComparisons = $<HTMLSpanElement>('#rec-comparisons');
const repetitionsCount = $<HTMLSpanElement>('#repetitions-count');

const tracePanel = $<HTMLElement>('#trace-panel');
const traceList = $<HTMLOListElement>('#trace-list');
const traceEmpty = $<HTMLParagraphElement>('#trace-empty');

let products: Product[] = [];
let prices: number[] = [];

function showError(
  input: HTMLInputElement,
  error: HTMLParagraphElement,
  message: string,
) {
  input.setAttribute('aria-invalid', 'true');
  const text = error.querySelector('span');
  if (text) text.textContent = message;
  error.hidden = false;
}

function clearError(input: HTMLInputElement, error: HTMLParagraphElement) {
  input.removeAttribute('aria-invalid');
  error.hidden = true;
}

function syncPresets() {
  const current = nInput.value.trim();
  for (const chip of presetChips) {
    const selected = current !== '' && chip.dataset.preset === current;
    chip.setAttribute('aria-pressed', String(selected));
  }
}

function setFormControlsDisabled(disabled: boolean) {
  nInput.disabled = disabled;
  targetInput.disabled = disabled;
  searchButton.disabled = disabled;
  for (const chip of presetChips) chip.disabled = disabled;
  for (const chip of targetChips) chip.disabled = disabled;
  for (const radio of algorithmRadios) radio.disabled = disabled;
}

function presetTarget(kind: TargetPreset): number | null {
  if (prices.length === 0) return null;
  switch (kind) {
    case 'min':
      return prices[0]!;
    case 'median':
      return prices[Math.floor(prices.length / 2)]!;
    case 'max':
      return prices[prices.length - 1]!;
    case 'missing':
      return prices[prices.length - 1]! + 1;
  }
}

function syncTargetPresets() {
  const current = targetInput.value.trim();
  for (const chip of targetChips) {
    const kind = chip.dataset.targetPreset as TargetPreset | undefined;
    const value = kind ? presetTarget(kind) : null;
    const selected =
      value !== null && current !== '' && current === value.toFixed(2);
    chip.setAttribute('aria-pressed', String(selected));
  }
}

function renderTrace(n: number, target: number) {
  const trace = traceSearch(prices.slice(0, n), target);

  tracePanel.hidden = false;
  traceList.replaceChildren(
    ...trace.steps.map((step, index) => {
      const item = document.createElement('li');
      item.className = 'trace-step';

      const parts: [string, string][] = [
        ['trace-step-no', `Langkah ${index + 1}`],
        [
          'trace-range',
          `${numberFormat.format(step.low)}..${numberFormat.format(step.high)}`,
        ],
        ['trace-mid', `mid ${numberFormat.format(step.mid)}`],
        ['trace-value', priceFormat.format(step.value)],
        ['trace-count', `${step.comparisons} perbandingan`],
      ];

      for (const [className, text] of parts) {
        const span = document.createElement('span');
        span.className = className;
        span.textContent = text;
        item.append(span);
      }

      const outcome = document.createElement('span');
      outcome.className = `trace-outcome trace-outcome--${step.outcome}`;
      outcome.textContent = OUTCOME_LABELS[step.outcome];
      item.append(outcome);

      return item;
    }),
  );

  const found = trace.index !== -1;
  traceEmpty.hidden = found;
  traceEmpty.textContent = found
    ? ''
    : 'Rentang habis — target tidak ditemukan.';
}

function renderResult(
  row: BenchmarkRow,
  n: number,
  target: number,
  algorithm: string,
) {
  const selected: BenchmarkResult =
    algorithm === 'recursive' ? row.recursive : row.iterative;
  const found = selected.index !== -1;

  resultEmpty.hidden = true;
  resultBody.hidden = false;

  resultStatus.textContent = found ? 'Ditemukan' : 'Tidak ditemukan';
  resultStatus.className = `status-chip ${found ? 'is-success' : 'is-error'}`;

  const product = found ? products[selected.index] : undefined;
  productWell.hidden = !product;
  metricIndex.textContent = String(selected.index);
  metricComparisons.textContent = String(selected.comparisons);
  metricTime.textContent = timeFormat.format(selected.averageMs * 1000);

  if (product) {
    productInitials.textContent =
      product.title.trim().charAt(0).toUpperCase() || '?';
    productTitle.textContent = product.title;
    productAsin.textContent = product.asin;
    productStars.textContent = product.stars.toFixed(1);
    productReviews.textContent = `${numberFormat.format(product.reviews)} ulasan`;
    productPrice.textContent = amountFormat.format(product.price);
  }

  tableEmpty.hidden = true;
  tableWrap.hidden = false;
  iterAverage.textContent = timeFormat.format(row.iterative.averageMs * 1000);
  iterTotal.textContent = timeFormat.format(row.iterative.totalMs);
  iterComparisons.textContent = String(row.iterative.comparisons);
  recAverage.textContent = timeFormat.format(row.recursive.averageMs * 1000);
  recTotal.textContent = timeFormat.format(row.recursive.totalMs);
  recComparisons.textContent = String(row.recursive.comparisons);
  rowIterative.classList.toggle('is-selected', algorithm === 'iterative');
  rowRecursive.classList.toggle('is-selected', algorithm === 'recursive');

  renderTrace(n, target);
}

export function initSearchPage(): void {
  repetitionsCount.textContent = numberFormat.format(REPETITIONS);
  setFormControlsDisabled(true);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (prices.length === 0) return;

    clearError(nInput, nError);
    clearError(targetInput, targetError);

    const n = Number(nInput.value);
    const target = Number(targetInput.value);
    let valid = true;

    if (
      nInput.value.trim() === '' ||
      !Number.isInteger(n) ||
      n < 1 ||
      n > prices.length
    ) {
      showError(
        nInput,
        nError,
        `n harus bilangan bulat 1–${numberFormat.format(prices.length)}.`,
      );
      valid = false;
    }

    if (targetInput.value.trim() === '' || !Number.isFinite(target)) {
      showError(targetInput, targetError, 'Target harga harus berupa angka.');
      valid = false;
    } else if (target < 0) {
      showError(
        targetInput,
        targetError,
        'Target harga tidak boleh negatif.',
      );
      valid = false;
    }

    if (!valid) {
      (
        nInput.getAttribute('aria-invalid') === 'true' ? nInput : targetInput
      ).focus();
      return;
    }

    const algorithm =
      form.querySelector<HTMLInputElement>('input[name="algorithm"]:checked')
        ?.value ?? 'iterative';
    const row = benchmark(prices, n, target, REPETITIONS);

    renderResult(row, n, target, algorithm);
  });

  nInput.addEventListener('input', () => {
    clearError(nInput, nError);
    syncPresets();
  });

  targetInput.addEventListener('input', () => {
    clearError(targetInput, targetError);
    syncTargetPresets();
  });

  for (const chip of presetChips) {
    chip.addEventListener('click', () => {
      nInput.value = chip.dataset.preset ?? '';
      clearError(nInput, nError);
      syncPresets();
    });
  }

  for (const chip of targetChips) {
    chip.addEventListener('click', () => {
      const kind = chip.dataset.targetPreset as TargetPreset | undefined;
      const value = kind ? presetTarget(kind) : null;
      if (value === null) return;
      targetInput.value = value.toFixed(2);
      clearError(targetInput, targetError);
      syncTargetPresets();
    });
  }
}

export function setSearchData(
  sortedProducts: Product[],
  sortedPrices: number[],
): void {
  products = sortedProducts;
  prices = sortedPrices;

  nHint.textContent = `Bilangan bulat 1–${numberFormat.format(prices.length)}, diambil dari n produk termurah.`;
  targetHint.textContent =
    `Rentang harga data: ${priceFormat.format(prices[0]!)} – ` +
    `${priceFormat.format(prices[prices.length - 1]!)}.`;
  targetInput.value = prices[Math.floor(prices.length / 2)]!.toFixed(2);
  setFormControlsDisabled(false);
  syncTargetPresets();
  resultEmpty.textContent =
    'Isi ukuran input dan target harga, lalu tekan Cari.';
  syncPresets();
}

export function setSearchUnavailable(): void {
  products = [];
  prices = [];
  resultEmpty.hidden = false;
  resultEmpty.textContent =
    'Data gagal dimuat. Muat ulang halaman untuk mencoba lagi.';
  resultBody.hidden = true;
  tableEmpty.hidden = false;
  tableWrap.hidden = true;
  tracePanel.hidden = true;
  setFormControlsDisabled(true);
}
