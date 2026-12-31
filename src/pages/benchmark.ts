import Chart from 'chart.js/auto';
import {
  benchmarkScenario,
  DEFAULT_BENCHMARK_REPETITIONS,
  type Scenario,
} from '../benchmark.ts';
import { numberFormat, preciseTimeFormat, timeFormat } from '../format.ts';

const ROUNDS = 5;
const SCENARIO_LABELS: Record<Scenario, string> = {
  best: 'Best',
  average: 'Average',
  worst: 'Worst',
};
const comparisonFormat = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
});

Chart.defaults.font.family =
  "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
Chart.defaults.color = '#5a6475';

const $ = <T extends HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Elemen tidak ditemukan: ${selector}`);
  return element;
};

const runButton = $<HTMLButtonElement>('#benchmark-run');
const statusEl = $<HTMLParagraphElement>('#benchmark-status');
const resultsEl = $<HTMLDivElement>('#benchmark-results');
const scenarioButtons = [
  ...document.querySelectorAll<HTMLButtonElement>('[data-scenario]'),
];
const sizeButtons = [
  ...document.querySelectorAll<HTMLButtonElement>('[data-size]'),
];
const diffEl = $<HTMLParagraphElement>('#benchmark-diff');
const diffLabelEl = $<HTMLParagraphElement>('#benchmark-diff-label');
const maxComparisonsEl = $<HTMLParagraphElement>('#benchmark-max-comparisons');
const maxNEl = $<HTMLSpanElement>('#benchmark-max-n');
const rowCountEl = $<HTMLParagraphElement>('#benchmark-row-count');
const timeCanvas = $<HTMLCanvasElement>('#benchmark-time-chart');
const comparisonsCanvas = $<HTMLCanvasElement>(
  '#benchmark-comparisons-chart',
);
const tbody = $<HTMLTableSectionElement>('#benchmark-tbody');
const tableNoteEl = $<HTMLParagraphElement>('#benchmark-table-note');
const csvButton = $<HTMLButtonElement>('#benchmark-csv');

const reduceMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
).matches;

type ResultRow = {
  n: number;
  iterativeUs: number;
  recursiveUs: number;
  diffPercent: number;
  iterativeComparisons: number;
  recursiveComparisons: number;
  maxComparisons: number;
};

let prices: number[] = [];
let selectedScenario: Scenario = 'worst';
let ready = false;
let running = false;
let lastRows: ResultRow[] = [];
let lastScenario: Scenario = 'worst';
let timeChart: Chart | null = null;
let comparisonsChart: Chart | null = null;

function maxComparisonsFor(n: number): number {
  return 2 * (Math.floor(Math.log2(n)) + 1);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1]! + sorted[middle]!) / 2
    : sorted[middle]!;
}

function formatSignedPercent(value: number): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${timeFormat.format(value)}%`;
}

function selectedSizes(): number[] {
  return sizeButtons
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => Number(button.dataset.size))
    .sort((a, b) => a - b);
}

function updateRunState(): void {
  for (const button of [...scenarioButtons, ...sizeButtons]) {
    button.disabled = !ready || running;
  }
  runButton.disabled = !ready || running || selectedSizes().length === 0;
}

function setStatus(text: string, isError = false): void {
  statusEl.textContent = text;
  statusEl.classList.toggle('is-error', isError);
}

function selectScenario(scenario: Scenario): void {
  selectedScenario = scenario;
  for (const button of scenarioButtons) {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.scenario === scenario),
    );
  }
}

function renderTable(rows: ResultRow[]): void {
  tbody.replaceChildren(
    ...rows.map((row) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = numberFormat.format(row.n);
      tr.append(th);

      const cells: [string, string][] = [
        ['Iteratif (µs)', preciseTimeFormat.format(row.iterativeUs)],
        ['Rekursif (µs)', preciseTimeFormat.format(row.recursiveUs)],
        ['Selisih', formatSignedPercent(row.diffPercent)],
        ['Perbandingan', comparisonFormat.format(row.iterativeComparisons)],
        ['Batas maks', numberFormat.format(row.maxComparisons)],
      ];

      for (const [label, value] of cells) {
        const td = document.createElement('td');
        td.dataset.label = label;
        const span = document.createElement('span');
        span.className = 'cell-value';
        span.textContent = value;
        td.append(span);
        tr.append(td);
      }

      return tr;
    }),
  );
}

function renderTimeChart(rows: ResultRow[]): void {
  timeChart?.destroy();
  timeChart = new Chart(timeCanvas, {
    type: 'line',
    data: {
      datasets: [
        {
          label: 'Iteratif',
          data: rows.map((row) => ({ x: row.n, y: row.iterativeUs })),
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
          data: rows.map((row) => ({ x: row.n, y: row.recursiveUs })),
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
            text: 'Ukuran input (n)',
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

function renderComparisonsChart(rows: ResultRow[]): void {
  comparisonsChart?.destroy();
  comparisonsChart = new Chart(comparisonsCanvas, {
    type: 'line',
    data: {
      datasets: [
        {
          label: 'Iteratif',
          data: rows.map((row) => ({
            x: row.n,
            y: row.iterativeComparisons,
          })),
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
          data: rows.map((row) => ({
            x: row.n,
            y: row.recursiveComparisons,
          })),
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
        {
          label: 'Batas maks',
          data: rows.map((row) => ({
            x: row.n,
            y: row.maxComparisons,
          })),
          borderColor: '#7c8799',
          backgroundColor: '#7c8799',
          pointStyle: 'line',
          pointRadius: 0,
          pointHoverRadius: 0,
          borderWidth: 2,
          borderDash: [4, 4],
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
            text: 'Ukuran input (n)',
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
            text: 'Jumlah perbandingan',
            color: '#5a6475',
            font: { size: 13, weight: 500 },
          },
          grid: { color: 'rgba(11, 18, 32, 0.08)' },
          border: { color: 'rgba(11, 18, 32, 0.16)' },
          ticks: {
            color: '#5a6475',
            font: { size: 12 },
            callback: (value) => comparisonFormat.format(Number(value)),
          },
        },
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: {
            usePointStyle: true,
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
              return `${item.dataset.label}: ${comparisonFormat.format(y)}`;
            },
          },
        },
      },
    },
  });
}

function renderResults(rows: ResultRow[], scenario: Scenario): void {
  const totalDiff =
    rows.reduce((sum, row) => sum + row.diffPercent, 0) / rows.length;
  const largestN = rows[rows.length - 1]?.n ?? 1;
  const label = SCENARIO_LABELS[scenario];

  resultsEl.hidden = false;
  diffEl.textContent = formatSignedPercent(totalDiff);
  diffLabelEl.textContent =
    `Rekursif ${timeFormat.format(Math.abs(totalDiff))}% ` +
    `${totalDiff < 0 ? 'lebih cepat' : 'lebih lambat'} (skenario ${label})`;
  maxComparisonsEl.textContent = numberFormat.format(
    maxComparisonsFor(largestN),
  );
  maxNEl.textContent = numberFormat.format(largestN);
  rowCountEl.textContent = numberFormat.format(rows.length);
  tableNoteEl.textContent =
    `Skenario ${label} · batas maks 2(⌊log₂ n⌋ + 1) · ` +
    `${ROUNDS} putaran × ` +
    `${numberFormat.format(DEFAULT_BENCHMARK_REPETITIONS)} lookup per putaran; ` +
    `waktu adalah median rata-rata per lookup.`;

  renderTable(rows);
  renderTimeChart(rows);
  renderComparisonsChart(rows);
}

async function runBenchmark(): Promise<void> {
  if (!ready || running) return;
  const sizes = selectedSizes();
  if (sizes.length === 0) return;
  const scenario = selectedScenario;

  running = true;
  updateRunState();

  try {
    const rows: ResultRow[] = [];
    for (let i = 0; i < sizes.length; i++) {
      const n = sizes[i]!;
      setStatus(
        `Mengukur n = ${numberFormat.format(n)} (${i + 1}/${sizes.length})…`,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));

      const rounds = Array.from({ length: ROUNDS }, () =>
        benchmarkScenario(
          prices,
          n,
          scenario,
          DEFAULT_BENCHMARK_REPETITIONS,
        ),
      );
      const iterativeUs =
        median(rounds.map((round) => round.iterative.averageMs)) * 1000;
      const recursiveUs =
        median(rounds.map((round) => round.recursive.averageMs)) * 1000;
      const first = rounds[0]!;
      const diffPercent =
        iterativeUs > 0
          ? ((recursiveUs - iterativeUs) / iterativeUs) * 100
          : 0;

      rows.push({
        n,
        iterativeUs,
        recursiveUs,
        diffPercent: Number.isFinite(diffPercent) ? diffPercent : 0,
        iterativeComparisons: first.iterative.comparisons,
        recursiveComparisons: first.recursive.comparisons,
        maxComparisons: maxComparisonsFor(n),
      });
    }

    lastRows = rows;
    lastScenario = scenario;
    renderResults(rows, scenario);
    setStatus(
      `Selesai — ${numberFormat.format(rows.length)} ukuran diukur ` +
        `(skenario ${SCENARIO_LABELS[scenario]}).`,
    );
  } catch (error) {
    console.error(error);
    setStatus('Pengukuran gagal. Coba lagi.', true);
  } finally {
    running = false;
    updateRunState();
  }
}

function downloadCsv(): void {
  if (lastRows.length === 0) return;

  const header =
    'n,iteratif_us,rekursif_us,selisih_persen,perbandingan,maks_perbandingan';
  const lines = lastRows.map((row) =>
    [
      row.n,
      row.iterativeUs.toFixed(3),
      row.recursiveUs.toFixed(3),
      (Number.isFinite(row.diffPercent) ? row.diffPercent : 0).toFixed(2),
      row.iterativeComparisons.toFixed(2),
      row.maxComparisons.toFixed(2),
    ].join(','),
  );

  const blob = new Blob([[header, ...lines].join('\n') + '\n'], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `bisectlab-benchmark-${lastScenario}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function initBenchmarkPage(): void {
  for (const button of scenarioButtons) {
    button.addEventListener('click', () => {
      const scenario = button.dataset.scenario as Scenario | undefined;
      if (scenario) selectScenario(scenario);
    });
  }

  for (const button of sizeButtons) {
    button.addEventListener('click', () => {
      const pressed = button.getAttribute('aria-pressed') === 'true';
      button.setAttribute('aria-pressed', String(!pressed));
      updateRunState();
    });
  }

  runButton.addEventListener('click', () => {
    void runBenchmark();
  });
  csvButton.addEventListener('click', downloadCsv);

  selectScenario(selectedScenario);
  updateRunState();
}

export function setBenchmarkData(nextPrices: number[]): void {
  prices = nextPrices;
  ready = true;
  setStatus('Pilih skenario dan ukuran, lalu jalankan benchmark.');
  updateRunState();
}

export function setBenchmarkUnavailable(): void {
  prices = [];
  ready = false;
  setStatus('Data gagal dimuat. Muat ulang halaman untuk mencoba lagi.', true);
  updateRunState();
}
