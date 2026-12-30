# BisectLab Multi-Halaman Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tambah halaman Beranda, Cari, Benchmark, dan Analisis dengan hash routing, trace pencarian, benchmark multi-skenario, dan konten analisis yang diadaptasi dari dokumen 1d.

**Architecture:** Satu `index.html` berisi empat `<section class="page" data-route="...">`; `src/router.ts` menampilkan halaman aktif berdasarkan hash. Logika murni (format, trace, skenario benchmark) dipisah ke modul kecil dan diuji Vitest; perilaku tiap halaman ada di `src/pages/*`. Data produk + summary dimuat sekali di `src/main.ts`.

**Tech Stack:** Vite 8, TypeScript 7 (vanilla), Chart.js 4, Vitest 5, CSS Clearday.

**Spec:** `docs/superpowers/specs/2026-12-30-multipage-design.md`

## Global Constraints

- Tanpa dependency baru; tanpa dark mode, unduh PNG, KaTeX, atau backend.
- Konvensi perbandingan: `===` = 1; jika tidak cocok `<` = +1; satu level gagal = 2. Worst case `2(⌊log₂ n⌋ + 1)`; n = 100.000 → 34.
- Rute: `#/`, `#/cari`, `#/benchmark`, `#/analisis`; rute tak dikenal → `#/`.
- Benchmark: skenario `best | average | worst`; ukuran `1, 10, 100, 1.000, 10.000, 100.000`; `K = 20.000` lookup/putaran; 5 putaran; ambil median `averageMs`.
- Target: Best = `prices[Math.floor((n - 1) / 2)]`; Average = 16 indeks tersebar merata di prefix, nilai unik; Worst = `prices[n - 1] + 1`.
- Data dimuat sekali saat startup; pindah halaman tidak fetch ulang.
- Angka dataset: 100.000 sampel, 1.426.337 baris, 1.393.565 harga valid, seed 42, 248 kategori, $0,01–$19.731,81.
- Test lama (21) tetap lulus. Gaya memakai token di `src/style.css`.

## Review Focus

- Deep link/reload langsung di `#/cari`, `#/benchmark`, `#/analisis` menampilkan halaman yang benar dan nav aktif — `parseRoute` test di Task 1, verifikasi reload di browser Task 5.
- Average case pada n kecil (n = 1 atau indeks 16 target kolaps) tidak boleh menghasilkan target kosong/pembagian nol — test di Task 2.
- Re-run benchmark setelah ganti skenario/ukuran harus mengganti chart dan tabel, bukan menumpuk chart lama — `chart.destroy()` di Task 3, verifikasi browser Task 5.
- Target tidak ditemukan di Cari harus menampilkan status, trace langkah, dan catatan rentang habis tanpa error — test trace Task 2, verifikasi browser Task 5.
- Pindah antar halaman tidak memuat ulang 21 MB data dan tombol yang sudah aktif tetap aktif — verifikasi network di Task 5.

---

### Task 1: Router, format, dan summary data

**Files:**
- Create: `src/router.ts`, `src/router.test.ts`, `src/format.ts`
- Modify: `src/data.ts`

**Interfaces:**
- Consumes: tidak ada.
- Produces:
  - `format.ts`: `numberFormat`, `priceFormat`, `amountFormat`, `timeFormat`, `preciseTimeFormat` (Intl.NumberFormat yang sekarang ada di `src/main.ts`).
  - `router.ts`: `type Route = '/' | '/cari' | '/benchmark' | '/analisis'`; `parseRoute(hash: string): Route`; `initRouter(): void` (toggle `.page[data-route]`, set `aria-current="page"` pada `[data-nav]` yang cocok, set `document.title`, scroll ke atas, `hashchange` listener, rute tak dikenal di-`history.replaceState` ke `#/`).
  - `data.ts`: `type DatasetSummary = { source: string; generated_at: string; total_rows: number; valid_price_rows: number; sampled_rows: number; skipped_rows: number; sample_seed: number; min_price: number; max_price: number; categories: number }`; `loadSummary(): Promise<DatasetSummary>` (fetch `/data/summary.json`, error `gagal memuat ringkasan: ${status}`).

- [ ] **Step 1: Write failing router test** di `src/router.test.ts`: `parseRoute('') === '/'`, `'#'`, `'#/'` → `'/'`; `'#/cari'` → `'/cari'`; `'#/benchmark'` → `'/benchmark'`; `'#/analisis'` → `'/analisis'`; `'#/lain'` dan `'#/cari/extra'` → `'/'`.
- [ ] **Step 2: Run test** `npm test -- src/router.test.ts` — expect FAIL (module belum ada).
- [ ] **Step 3: Implement** `src/router.ts` (`parseRoute` murni + `initRouter` DOM), `src/format.ts` (pindahkan konstanta dari `src/main.ts`), dan `loadSummary`/`DatasetSummary` di `src/data.ts`. Jangan ubah `src/main.ts` dulu.
- [ ] **Step 4: Run test** `npm test` — semua test lulus, `npm run build` sukses.
- [ ] **Step 5: Commit** `git add src/router.ts src/router.test.ts src/format.ts src/data.ts && git commit -m "feat: add router, shared formats, dataset summary"`

---

### Task 2: Trace pencarian dan skenario benchmark

**Files:**
- Create: `src/trace.ts`, `src/trace.test.ts`
- Modify: `src/benchmark.ts`, `src/benchmark.test.ts`

**Interfaces:**
- Consumes: `binarySearchIterative`, `binarySearchRecursive`, `SearchResult` dari `src/search.ts`.
- Produces:
  - `trace.ts`: `type TraceOutcome = 'found' | 'left' | 'right'`; `type TraceStep = { low: number; high: number; mid: number; value: number; comparisons: number; outcome: TraceOutcome }`; `type SearchTrace = { index: number; comparisons: number; steps: TraceStep[] }`; `traceSearch(sorted: readonly number[], target: number): SearchTrace`. Satu langkah per elemen tengah yang diperiksa; `comparisons` kumulatif (+1 jika found, +2 jika left/right); array kosong → `{ index: -1, comparisons: 0, steps: [] }`. Jalur iteratif dan rekursif identik sehingga trace tidak butuh parameter algoritma.
  - `benchmark.ts`: `type Scenario = 'best' | 'average' | 'worst'`; `type ScenarioResult = { comparisons: number; totalMs: number; averageMs: number }`; `type ScenarioBenchmark = { n: number; scenario: Scenario; repetitions: number; targetCount: number; iterative: ScenarioResult; recursive: ScenarioResult }`; `const DEFAULT_BENCHMARK_REPETITIONS = 20_000`; `scenarioTargets(prices: readonly number[], n: number, scenario: Scenario): number[]`; `benchmarkScenario(prices: readonly number[], n: number, scenario: Scenario, repetitions = DEFAULT_BENCHMARK_REPETITIONS): ScenarioBenchmark`.
    - Validasi `n` integer 1..length dan `repetitions` integer ≥ 1 → `RangeError` (pesan sama seperti `benchmark`).
    - `scenarioTargets`: Best `[prices[Math.floor((n - 1) / 2)]]`; Average `i = 0..15` → indeks `Math.floor(i * (n - 1) / 15)`, ambil nilai, dedupe via `new Set`; Worst `[prices[n - 1] + 1]`.
    - `benchmarkScenario`: `sorted = prices.slice(0, n)`; `comparisons` = rata-rata `algorithm(sorted, target).comparisons` atas semua target; timing loop `repetitions` kali memanggil `algorithm(sorted, targets[i % targets.length])`; `averageMs = totalMs / repetitions`.
    - `benchmark()` lama tetap utuh.
- [ ] **Step 1: Write failing tests**:
  - `trace.test.ts`: untuk array `[1,3,5,7,9,11,13]` dan target 1, 7, 13, 6, serta array kosong dan satu elemen, cocokkan `trace.index` & `trace.comparisons` dengan `binarySearchIterative` dan `binarySearchRecursive`; cek target 7 → `steps[0]` `{ low: 0, high: 6, mid: 3, value: 7, comparisons: 1, outcome: 'found' }`; target 1 → tiga langkah `outcome: 'left'` dengan comparisons 2, 4, 5; target 8 (tidak ada) → `index: -1`, `comparisons: 6`, steps tanpa outcome found.
  - `benchmark.test.ts` tambahan: `scenarioTargets([...], 10, ...)`: best = harga indeks 4; worst = harga terakhir + 1 dan tidak ada di prefix; average semua nilai ada di prefix, jumlah 1..16, n=1 → 1 target; n invalid → RangeError. `benchmarkScenario([1..10], 10, 'worst')` → iterative & recursive comparisons `8`; best comparisons `1`; average comparisons `>= 1 && <= 8`; `repetitions: 0` → RangeError; `averageMs > 0`, `totalMs >= 0`.
- [ ] **Step 2: Run tests** `npm test -- src/trace.test.ts src/benchmark.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** `src/trace.ts` dan fungsi baru di `src/benchmark.ts`.
- [ ] **Step 4: Run tests** `npm test` (semua, termasuk 21 test lama) — PASS; `npm run build` sukses.
- [ ] **Step 5: Commit** `git add src/trace.ts src/trace.test.ts src/benchmark.ts src/benchmark.test.ts && git commit -m "feat: add search trace and scenario benchmark"`

---

### Task 3: Shell multi-halaman, Beranda, dan Cari

**Files:**
- Modify: `index.html`, `src/main.ts`, `src/style.css`
- Create: `src/pages/home.ts`, `src/pages/search.ts`

**Interfaces:**
- Consumes: `loadProducts`, `loadSummary`, `buildPriceDataset`, `DatasetSummary`; `initRouter`; `traceSearch`; `benchmark`; format helpers.
- Produces:
  - `home.ts`: `updateHome(summary: DatasetSummary, maxN: number): void` — isi `#home-total-rows`, `#home-sampled`, `#home-categories`, `#home-price-range`, `#home-linear-steps`, `#home-binary-comparisons`; `maxComparisons = 2 * (Math.floor(Math.log2(maxN)) + 1)`.
  - `search.ts`: `initSearchPage(): void`; `setSearchData(products: Product[], prices: number[]): void`; `setSearchUnavailable(): void`.
  - `main.ts`: bootstrap — panggil `initRouter()`, `initSearchPage()`, lalu `Promise.all([loadProducts(), loadSummary()])`; set `#status` (`Data siap` + `is-success` atau `Gagal memuat data` + `is-error`), panggil `updateHome`, `setSearchData` / `setSearchUnavailable`.
- **Markup shell:**
  - Header: brand + `<nav class="site-nav" aria-label="Navigasi utama">` berisi 4 link `href="#/"`, `#/cari`, `#/benchmark`, `#/analisis` dengan atribut `data-nav`; status chip `#status` tetap ada.
  - `<main class="container">` berisi 4 `<section class="page" data-route="/" | "/cari" | "/benchmark" | "/analisis">`; tiga terakhir `hidden`; Benchmark/Analisis sementara berisi panel "Segera hadir" sampai Task 4/5.
- **Markup Beranda:** label "Tugas Besar AKA · Topik 18"; h1 "Binary Search pada harga produk Amazon"; deskripsi; CTA link `#/cari` dan `#/benchmark`; kartu perbandingan linear `#home-linear-steps` langkah vs binary `#home-binary-comparisons` perbandingan; grid statistik dengan ID di atas; 3 langkah cara kerja; dua kartu iteratif vs rekursif (waktu O(log n), ruang O(1) / O(log n), rekurensi `T(n) = T(n/2) + 2`).
- **Markup Cari:** pindahkan form + hasil + tabel lama (hapus section chart dari Cari); tambah group chip target cepat `data-target-preset="min|median|max|missing"` (label Termurah, Median, Termahal, Tidak ada); tambah panel trace:
  ```html
  <section class="panel" aria-labelledby="trace-title" id="trace-panel" hidden>
    <h2 id="trace-title" class="panel-title">Langkah Pencarian</h2>
    <ol id="trace-list" class="trace-list"></ol>
    <p id="trace-empty" class="caption" hidden></p>
  </section>
  ```
- **Perilaku Cari:** pindahkan logika lama dari `main.ts` ke `pages/search.ts`; validasi n/target tetap; saat submit sukses render hasil, tabel, lalu `traceSearch(prices.slice(0, n), target)`; setiap step `<li>` berisi langkah ke-i, `low..high`, `mid`, harga di `mid` (format `priceFormat`), `n perbandingan`, dan keputusan ("cocok" / "cari di kiri" / "cari di kanan"); jika `index === -1` tampilkan `#trace-empty` "Rentang habis — target tidak ditemukan."; chip target mengisi `targetInput.value = value.toFixed(2)` dan sync `aria-pressed`; preset: min `prices[0]`, median `prices[floor(len/2)]`, max `prices[len-1]`, missing `prices[len-1] + 1`.
- **Styling:** nav pill di header (responsif; di layar sempit nav boleh pindah baris), judul halaman/eyebrow, hero, stat grid, step list, trace list; update `.grid` Cari menjadi area `'form result' 'table table'`; hapus aturan chart dari Cari bila tidak dipakai (chart Benchmark pakai `.chart-box` yang sudah ada).
- [ ] **Step 1: Implement markup shell + Beranda + Cari** di `index.html`; buat `src/pages/home.ts` & `src/pages/search.ts`; ganti `src/main.ts` jadi bootstrap untuk router, home, dan search saja (Benchmark/Analisis masih placeholder).
- [ ] **Step 2: Tambah CSS** yang diperlukan di `src/style.css`.
- [ ] **Step 3: Verifikasi** `npm run build` sukses, `npm test` 21+ baru lulus; jalankan preview dan cek di browser: `#/` menampilkan statistik, `#/cari` search n=100000 target median → hasil + trace + tabel, target tidak ada → "Tidak ditemukan" + catatan rentang habis.
- [ ] **Step 4: Commit** `git add index.html src/main.ts src/style.css src/pages/home.ts src/pages/search.ts && git commit -m "feat: add multipage shell, home, and search page"`

---

### Task 4: Halaman Benchmark

**Files:**
- Modify: `index.html`, `src/main.ts`, `src/style.css`, `src/pages/benchmark.ts` (baru)

**Interfaces:**
- Consumes: `benchmarkScenario`, `DEFAULT_BENCHMARK_REPETITIONS`, `Scenario`; format helpers; Chart.js.
- Produces:
  - `benchmark.ts` page: `initBenchmarkPage(): void`; `setBenchmarkData(prices: number[]): void`; `setBenchmarkUnavailable(): void`.
- **Markup:** section `#/benchmark` dengan heading "Benchmark" + h1 "Running time iteratif vs rekursif"; panel Pengaturan berisi:
  - fieldset Skenario: 3 button `data-scenario="worst|average|best"` (default `worst`, `aria-pressed="true"`), keterangan "Best: target di tengah · Average: target acak dari data · Worst: target tidak ada".
  - fieldset Ukuran input: 6 button chip `data-size="1|10|100|1000|10000|100000"`, semua `aria-pressed="true"`.
  - tombol `#benchmark-run` (disabled sampai data siap) + `#benchmark-status` (`role="status"`).
  - Hasil `#benchmark-results` (`hidden`): kartu `#benchmark-diff` + `#benchmark-diff-label`, `#benchmark-max-comparisons` + `#benchmark-max-n`, `#benchmark-row-count`; panel chart "Running time" canvas `#benchmark-time-chart` + "Jumlah perbandingan" canvas `#benchmark-comparisons-chart` dalam `.chart-box`; panel tabel dengan `<tbody id="benchmark-tbody">`, catatan skenario `#benchmark-table-note`, tombol `#benchmark-csv` "Unduh CSV".
- **Perilaku:**
  - Toggle chip skenario (single-select) dan ukuran (boleh banyak, minimal satu; tombol run disabled jika tidak ada ukuran).
  - Saat run: status "Mengukur…", tombol disabled, `await new Promise(r => setTimeout(r, 0))`, hitung; untuk tiap n terpilih dan 5 putaran panggil `benchmarkScenario(prices, n, scenario, DEFAULT_BENCHMARK_REPETITIONS)`, ambil median `iterative.averageMs` dan `recursive.averageMs`; comparisons dari putaran pertama; urutkan n menaik.
  - Render ringkasan: selisih rata-rata `(rec - iter) / iter * 100` (format `+39,70%`, label "Rekursif X% lebih lambat (skenario <Label>)" atau "lebih cepat"); perbandingan maks `2(⌊log₂ n⌋ + 1)` pada n terbesar; jumlah ukuran.
  - Chart time: line, x logarithmic, y µs, dataset Iteratif (`#1257e3`, solid, circle) & Rekursif (`#4a90ea`, dashed, rectRot), tooltip `n = ...`, destroy chart lama sebelum membuat baru.
  - Chart perbandingan: Iteratif & Rekursif (terukur) + garis putus-putus "Batas maks" dengan nilai rumus; destroy chart lama sebelum membuat baru.
  - Tabel: n, iteratif µs (3 desimal), rekursif µs (3 desimal), selisih %, perbandingan (maks 2 desimal), rumus maks.
  - CSV: header `n,iteratif_us,rekursif_us,selisih_persen,perbandingan,maks_perbandingan`; angka pakai titik (3 desimal waktu, 2 desimal lainnya); unduh `bisectlab-benchmark-<scenario>.csv` via Blob; revoke URL setelah klik.
  - `setBenchmarkUnavailable()`: run tetap disabled, status error.
- [ ] **Step 1: Tambah markup** Benchmark di `index.html` + styling di `style.css`.
- [ ] **Step 2: Implement** `src/pages/benchmark.ts` dan sambungkan di `src/main.ts` (`initBenchmarkPage`, `setBenchmarkData`).
- [ ] **Step 3: Verifikasi** `npm run build` sukses; jalankan benchmark di browser untuk skenario worst (semua ukuran) → chart & tabel muncul, selisih terisi, CSV terunduh; ganti ke average lalu run ulang → chart/tabel berganti tanpa duplikasi.
- [ ] **Step 4: Commit** `git add index.html src/main.ts src/style.css src/pages/benchmark.ts && git commit -m "feat: add benchmark page"`

---

### Task 5: Halaman Analisis, polish responsif, README, verifikasi akhir

**Files:**
- Modify: `index.html`, `src/style.css`, `README.md`

**Interfaces:**
- Consumes: dokumen `../analisis-kompleksitas.md` (sumber konten; jangan diubah).
- Produces: section `#/analisis` lengkap.

- [ ] **Step 1: Isi halaman Analisis** (statis di `index.html`, kelas `.analysis-*`, blok rumus `.formula`, `.code-block`):
  - Pembuka: "Ukuran masukan n = jumlah data terurut yang dicari. Operasi dasar = perbandingan kunci target dengan elemen."
  - Konvensi: `===` = 1 perbandingan; jika belum cocok `<` = +1; level gagal = 2 perbandingan.
  - Iteratif: penyusutan `n → n/2 → n/4 → ... → 1` ⇒ maks `⌊log₂ n⌋ + 1` iterasi; worst `C_worst(n) = 2(⌊log₂ n⌋ + 1)`; best 1; average `T_avg(n) = 2 log₂(n + 1) − 3 + 2 log₂(n + 1)/n` (pohon sempurna); O/Ω/Θ dengan konstanta dari dokumen (O: c=4, n₀=2; Ω: c=2, n₀=1; Θ: c₁=2, c₂=4); ruang O(1).
  - Rekursif: `T(1) = 2`, `T(n) = T(n/2) + 2`; substitusi `T(n) = T(n/2^i) + 2i`, `i = log₂ n` ⇒ `2 + 2 log₂ n = 2(log₂ n + 1)`; best/worst/average sama; ruang O(log n) call stack (17 level untuk n = 100.000).
  - Pseudocode iteratif & rekursif (versi ringkas sesuai `src/search.ts`).
  - Tabel verifikasi worst: n 1/10/100/1.000/10.000/100.000 → ⌊log₂ n⌋ 0/3/6/9/13/16 → perbandingan 2/8/14/20/28/34; tabel average pohon sempurna: 7 → 3,857; 15 → 5,533; 1.023 → 17,020.
  - Tabel perbandingan iteratif vs rekursif (kelas waktu, best, worst, ruang, risiko stack overflow) dan kesimpulan: keduanya Θ(log n); iteratif hemat memori O(1), rekursif mencerminkan divide and conquer tetapi bayar call stack O(log n).
- [ ] **Step 2: Polish CSS responsif** untuk semua halaman di 1440/820/390: nav tidak overflow, tabel bisa di-scroll/stack, chart tidak melebihi lebar, kartu tidak terpotong.
- [ ] **Step 3: Update README** — daftar halaman (`#/`, `#/cari`, `#/benchmark`, `#/analisis`), fitur baru, struktur file (`src/pages/*`, `src/router.ts`, `src/trace.ts`), test count baru; perintah tetap sama.
- [ ] **Step 4: Verifikasi akhir**:
  - `npm test` semua lulus; `npm run build` sukses.
  - Browser (preview lokal): buka tiap rute langsung & reload, cek nav `aria-current`, jalankan Cari (ketemu & tidak), jalankan Benchmark (ketemu semua ukuran, ganti skenario, unduh CSV), cek halaman Analisis; cek console tidak ada error; cek network data hanya satu request saat pindah halaman; screenshot 1440/820/390.
- [ ] **Step 5: Commit** `git add index.html src/style.css README.md && git commit -m "feat: add analysis page and polish responsive multipage UI"`

---

## Self-Review Notes

- Spec coverage: semua halaman, rute, skenario, chart, tabel, CSV, trace, analisis, test, aksesibilitas, dan non-goal tercakup.
- Tipe dan nama konsisten antar task (`Scenario`, `ScenarioResult`, `ScenarioBenchmark`, `SearchTrace`, `TraceStep`, `DatasetSummary`).
- Test logic baru ada di Task 1 & 2; perilaku DOM/Chart/CSV diverifikasi manual di Task 3–5.
