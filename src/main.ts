import './style.css';
import Chart from 'chart.js/auto';
import {
  benchmark,
  type BenchmarkResult,
  type BenchmarkRow,
} from './benchmark.ts';
import { buildPriceDataset, loadProducts, type Product } from './data.ts';

const REPETITIONS = 50_000;
const CHART_SIZES = [1, 10, 100, 1_000, 10_000, 100_000];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

Chart.defaults.font.family =
  "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
Chart.defaults.color = '#5a6475';

const priceFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});
const amountFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const numberFormat = new Intl.NumberFormat('id-ID');
const timeFormat = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const preciseTimeFormat = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

const $ = <T extends HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Elemen tidak ditemukan: ${selector}`);
  return element;
};

const statusEl = $<HTMLSpanElement>('#status');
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

const chartEmpty = $<HTMLParagraphElement>('#chart-empty');
const chartWrap = $<HTMLDivElement>('#chart-wrap');
const chartCanvas = $<HTMLCanvasElement>('#time-chart');

let products: Product[] = [];
let prices: number[] = [];
let chart: Chart | null = null;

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

function renderChart(n: number, target: number, currentRow: BenchmarkRow) {
  const sizes = [
    ...new Set([
      ...CHART_SIZES.filter((size) => size <= prices.length),
      n,
    ]),
  ].sort((a, b) => a - b);

  const iterative: { x: number; y: number }[] = [];
  const recursive: { x: number; y: number }[] = [];

  for (const size of sizes) {
    const row =
      size === n ? currentRow : benchmark(prices, size, target, REPETITIONS);
    iterative.push({ x: size, y: row.iterative.averageMs * 1000 });
    recursive.push({ x: size, y: row.recursive.averageMs * 1000 });
  }

  chartEmpty.hidden = true;
  chartWrap.hidden = false;
  chart?.destroy();

  chart = new Chart(chartCanvas, {
    type: 'line',
    data: {
      datasets: [
        {
          label: 'Iteratif',
          data: iterative,
          borderColor: '#1257e3',
          backgroundColor: 'rgba(18, 87, 227, 0.12)',
          pointStyle: 'circle',
          pointBackgroundColor: '#ffffff',
          pointBorderColor: '#1257e3',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 2,
          tension: 0,
        },
        {
          label: 'Rekursif',
          data: recursive,
          borderColor: '#4a90ea',
          backgroundColor: 'rgba(74, 144, 234, 0.12)',
          pointStyle: 'rectRot',
          pointBackgroundColor: '#ffffff',
          pointBorderColor: '#4a90ea',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 2,
          borderDash: [6, 4],
          tension: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: reduceMotion ? 0 : 320 },
      interaction: { mode: 'nearest', intersect: false },
      scales: {
        x: {
          type: 'logarithmic',
          title: {
            display: true,
            text: 'Ukuran input n',
            color: '#5a6475',
            font: { size: 13, weight: 500 },
          },
          grid: { color: 'rgba(11, 18, 32, 0.08)' },
          border: { color: 'rgba(11, 18, 32, 0.16)' },
          ticks: {
            autoSkip: true,
            maxTicksLimit: 8,
            color: '#5a6475',
            font: { size: 12 },
            callback: (value) => numberFormat.format(Number(value)),
          },
        },
        y: {
          beginAtZero: true,
          grace: '8%',
          title: {
            display: true,
            text: 'Waktu rata-rata (µs)',
            color: '#5a6475',
            font: { size: 13, weight: 500 },
          },
          grid: { color: 'rgba(11, 18, 32, 0.08)' },
          border: { color: 'rgba(11, 18, 32, 0.16)' },
          ticks: {
            color: '#5a6475',
            font: { size: 12 },
            callback: (value) => timeFormat.format(Number(value)),
          },
        },
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: {
            usePointStyle: true,
            pointStyle: 'circle',
            boxWidth: 8,
            boxHeight: 8,
            color: '#0b1220',
            font: { size: 13, weight: 500 },
          },
        },
        tooltip: {
          callbacks: {
            title: (items) => {
              const x = items[0]?.parsed.x;
              return `n = ${numberFormat.format(Number(x ?? 0))}`;
            },
            label: (item) => {
              const y = Number(item.parsed.y);
              return `${item.dataset.label}: ${preciseTimeFormat.format(y)} µs`;
            },
          },
        },
      },
    },
  });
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

  productWell.hidden = !found;
  metricIndex.textContent = String(selected.index);
  metricComparisons.textContent = String(selected.comparisons);
  metricTime.textContent = timeFormat.format(selected.averageMs * 1000);

  if (found) {
    const product = products[selected.index];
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

  renderChart(n, target, row);
}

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
  }

  if (!valid) {
    (
      nInput.getAttribute('aria-invalid') === 'true' ? nInput : targetInput
    ).focus();
    return;
  }

  const algorithm = form.querySelector<HTMLInputElement>(
    'input[name="algorithm"]:checked',
  )!.value;
  const row = benchmark(prices, n, target, REPETITIONS);

  renderResult(row, n, target, algorithm);
});

nInput.addEventListener('input', () => {
  clearError(nInput, nError);
  syncPresets();
});

targetInput.addEventListener('input', () => clearError(targetInput, targetError));

for (const chip of presetChips) {
  chip.addEventListener('click', () => {
    nInput.value = chip.dataset.preset ?? '';
    clearError(nInput, nError);
    syncPresets();
  });
}

async function init() {
  repetitionsCount.textContent = numberFormat.format(REPETITIONS);

  try {
    const raw = await loadProducts();
    ({ products, prices } = buildPriceDataset(raw));

    statusEl.textContent = 'Data siap';
    statusEl.classList.add('is-success');
    nHint.textContent = `Bilangan bulat 1–${numberFormat.format(prices.length)}, diambil dari n produk termurah.`;
    targetHint.textContent =
      `Rentang harga data: ${priceFormat.format(prices[0])} – ` +
      `${priceFormat.format(prices[prices.length - 1])}.`;
    targetInput.value = prices[Math.floor(prices.length / 2)].toFixed(2);
    resultEmpty.textContent =
      'Isi ukuran input dan target harga, lalu tekan Cari.';
    searchButton.disabled = false;
    syncPresets();
  } catch (error) {
    console.error(error);
    statusEl.textContent = 'Gagal memuat data';
    statusEl.classList.add('is-error');
    resultEmpty.textContent =
      'Data gagal dimuat. Muat ulang halaman untuk mencoba lagi.';
  }
}

void init();
