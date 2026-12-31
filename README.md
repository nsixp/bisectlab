# BisectLab

BisectLab adalah aplikasi web untuk membandingkan **Binary Search iteratif** dan **Binary Search rekursif** pada data harga produk dari **Amazon Products Dataset 2023**. Aplikasi terdiri dari empat halaman terhubung lewat hash routing: Beranda, Cari, Benchmark, dan Analisis.

Demo: [bisectlab.vercel.app](https://bisectlab.vercel.app)

## Halaman

| Rute | Halaman | Isi |
|---|---|---|
| `#/` | Beranda | Ringkasan dataset, perbandingan pencarian linear vs binary, cara kerja, dan perbandingan singkat iteratif vs rekursif. |
| `#/cari` | Cari | Pencarian target harga pada `n` produk termurah, hasil pencarian, tabel running time iteratif vs rekursif, dan trace langkah pencarian. |
| `#/benchmark` | Benchmark | Pengukuran running time multi-skenario (best, average, worst) untuk `n = 1, 10, 100, 1.000, 10.000, 100.000`, grafik waktu dan jumlah perbandingan, tabel hasil, serta unduh CSV. |
| `#/analisis` | Analisis | Analisis kompleksitas waktu dan ruang iteratif serta rekursif: konvensi perbandingan, best/worst/average case, order of growth, pseudocode, metode substitusi, tabel verifikasi, dan perbandingan keduanya. |

## Fitur

- Hash routing antar halaman (`#/`, `#/cari`, `#/benchmark`, `#/analisis`) tanpa memuat ulang data; rute tak dikenal diarahkan ke `#/`.
- Pencarian target harga pada `n` produk termurah dengan preset ukuran input dan preset target (termurah, median, termahal, tidak ada).
- Hasil pencarian: status ditemukan/tidak, posisi, jumlah perbandingan, dan waktu rata-rata per pencarian.
- Trace langkah pencarian: rentang `low..high`, `mid`, harga di `mid`, jumlah perbandingan kumulatif, dan keputusan tiap langkah.
- Tabel perbandingan running time iteratif vs rekursif: waktu rata-rata, total waktu untuk `K` pengulangan, dan jumlah perbandingan.
- Benchmark skenario `best`, `average`, `worst` untuk beberapa ukuran input, lengkap dengan grafik running time (skala logaritmik), grafik jumlah perbandingan terhadap batas maksimum `2(⌊log₂ n⌋ + 1)`, tabel hasil, dan unduh CSV.
- Halaman analisis kompleksitas statis.

## Dataset

Sumber: Amazon Products Dataset 2023.

| Keterangan | Nilai |
|---|---:|
| Total baris CSV | 1.426.337 |
| Baris dengan `price > 0` | 1.393.565 |
| Sampel yang dipakai | 100.000 |
| Metode | Reservoir sampling, seed 42 |
| Rentang harga baris valid | $0,01 – $19.731,81 |
| Kategori | 248 |

Sampel diambil dengan `scripts/preprocess.py`, lalu disimpan di `public/data/products.json` beserta ringkasannya di `public/data/summary.json`.

```bash
python3 scripts/preprocess.py --csv ../amazon_products.csv --seed 42 --n 100000
```

Saat aplikasi dimuat, sampel diurutkan menaik berdasarkan `price`. **`n` adalah ukuran input** = banyak elemen prefix yang digunakan; **`K` adalah jumlah pengulangan timing** per algoritma. Data produk dan ringkasan dimuat sekali saat startup sehingga pindah halaman tidak memicu fetch ulang.

## Kompleksitas

Konvensi perbandingan: `value === target` dihitung 1, dan jika belum cocok `target < value` dihitung 1 lagi, sehingga satu level yang tidak berhenti = 2 perbandingan.

| Algoritma | Best case | Average case | Worst case | Ruang tambahan | Kelas waktu |
|---|---|---|---|---|---:|
| `binarySearchIterative` | 1 perbandingan | Θ(log n) | `2(⌊log₂ n⌋ + 1)` | O(1) | O(log n) |
| `binarySearchRecursive` | 1 perbandingan | Θ(log n) | `2(⌊log₂ n⌋ + 1)` | O(log n) call stack | O(log n) |

Kedua algoritma memiliki jumlah perbandingan yang identik untuk input yang sama. Perbedaan utamanya ada pada penggunaan memori (call stack rekursi) dan konstanta waktu pemanggilan fungsi. Untuk `n = 100.000`, kasus terburuk memerlukan 34 perbandingan dan kedalaman rekursi 17 level. Penurunan rumus lengkap ada di halaman Analisis (`#/analisis`).

## Menjalankan

Prasyarat: Node.js dan npm.

```bash
npm install
npm run dev       # server pengembangan Vite
npm test          # unit test Vitest
npm run typecheck # pemeriksaan tipe TypeScript
npm run build     # type check (tsc) + build produksi ke dist/
npm run preview   # pratinjau hasil build
```

## Struktur proyek

```text
index.html                 markup empat halaman (.page[data-route]) dalam satu dokumen
public/data/               products.json dan summary.json (data sampel)
scripts/preprocess.py      reservoir sampling dataset CSV ke JSON
src/
  main.ts                  bootstrap: router, halaman, satu kali muat data
  router.ts                parseRoute + initRouter (hash routing, aria-current, title)
  data.ts                  tipe data, loadProducts, loadSummary, buildPriceDataset
  search.ts                binarySearchIterative dan binarySearchRecursive
  trace.ts                 traceSearch untuk langkah pencarian
  benchmark.ts             benchmark dan skenario best/average/worst
  format.ts                formatter Intl untuk angka, harga, dan waktu
  pages/
    home.ts                ringkasan Beranda
    search.ts              form, hasil, tabel, trace halaman Cari
    benchmark.ts           kontrol, grafik Chart.js, tabel, CSV halaman Benchmark
  style.css                token Clearday dan seluruh gaya responsif
  *.test.ts                unit test Vitest
```

## Test

`npm test` menjalankan unit test di 6 file: dataset (`data.test.ts`), pencarian (`search.test.ts`), trace (`trace.test.ts`), benchmark (`benchmark.test.ts`), router (`router.test.ts`), dan format (`format.test.ts`). Untuk pengujian skrip Python tersedia `python -m unittest scripts/test_preprocess.py`.

## Tech Stack

- [Vite 8](https://vite.dev/) + TypeScript
- [Chart.js 4](https://www.chartjs.org/) (grafik running time dan perbandingan)
- [Vitest 5](https://vitest.dev/) (unit test)
- Python 3 (preprocessing dataset)

## Deploy

Produksi berjalan di [bisectlab.vercel.app](https://bisectlab.vercel.app). Hasil `npm run build` ada di `dist/`; karena navigasi memakai hash (`#/...`), tidak diperlukan aturan rewrite khusus di server statis.
