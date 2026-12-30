import './style.css';
import { buildPriceDataset, loadProducts, loadSummary } from './data.ts';
import {
  initBenchmarkPage,
  setBenchmarkData,
  setBenchmarkUnavailable,
} from './pages/benchmark.ts';
import { updateHome } from './pages/home.ts';
import {
  initSearchPage,
  setSearchData,
  setSearchUnavailable,
} from './pages/search.ts';
import { initRouter } from './router.ts';

const $ = <T extends HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Elemen tidak ditemukan: ${selector}`);
  return element;
};

initRouter();
initSearchPage();
initBenchmarkPage();

async function init() {
  const statusEl = $<HTMLSpanElement>('#status');

  try {
    const [rawProducts, summary] = await Promise.all([
      loadProducts(),
      loadSummary(),
    ]);
    const { products, prices } = buildPriceDataset(rawProducts);

    statusEl.textContent = 'Data siap';
    statusEl.classList.add('is-success');
    updateHome(summary, prices.length);
    setSearchData(products, prices);
    setBenchmarkData(prices);
  } catch (error) {
    console.error(error);
    statusEl.textContent = 'Gagal memuat data';
    statusEl.classList.add('is-error');
    setSearchUnavailable();
    setBenchmarkUnavailable();
  }
}

void init();
