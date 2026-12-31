import './style.css';
import { buildPriceDataset, loadProducts, loadSummary } from './data.ts';
import {
  initBenchmarkPage,
  setBenchmarkData,
  setBenchmarkUnavailable,
} from './pages/benchmark.ts';
import { setHomeUnavailable, updateHome } from './pages/home.ts';
import {
  initSearchPage,
  setSearchData,
  setSearchUnavailable,
} from './pages/search.ts';
import { initRouter, type Route } from './router.ts';

const $ = <T extends HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Elemen tidak ditemukan: ${selector}`);
  return element;
};

initSearchPage();
initBenchmarkPage();

let productsPromise: Promise<void> | null = null;
let productsLoaded = false;

function ensureProductsLoaded(): void {
  if (productsLoaded || productsPromise) return;

  const statusEl = $<HTMLSpanElement>('#status');
  statusEl.textContent = 'Memuat produk…';
  statusEl.classList.remove('is-success', 'is-error');

  productsPromise = loadProducts()
    .then((rawProducts) => {
      const { products, prices } = buildPriceDataset(rawProducts);
      productsLoaded = true;
      statusEl.textContent = 'Data siap';
      statusEl.classList.add('is-success');
      setSearchData(products, prices);
      setBenchmarkData(prices);
    })
    .catch((error: unknown) => {
      console.error(error);
      productsPromise = null;
      statusEl.textContent = 'Gagal memuat data';
      statusEl.classList.add('is-error');
      setSearchUnavailable();
      setBenchmarkUnavailable();
    });
}

function handleRoute(route: Route): void {
  if (route === '/cari' || route === '/benchmark') {
    ensureProductsLoaded();
  }
}

initRouter(handleRoute);

async function initSummary(): Promise<void> {
  const statusEl = $<HTMLSpanElement>('#status');

  try {
    const summary = await loadSummary();
    if (!productsLoaded && !productsPromise) {
      statusEl.textContent = 'Ringkasan siap';
      statusEl.classList.add('is-success');
    }
    updateHome(summary, summary.sampled_rows);
  } catch (error) {
    console.error(error);
    statusEl.textContent = 'Gagal memuat data';
    statusEl.classList.remove('is-success');
    statusEl.classList.add('is-error');
    setHomeUnavailable();
  }
}

void initSummary();
