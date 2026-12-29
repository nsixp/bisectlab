# BisectLab

BisectLab adalah aplikasi web untuk membandingkan **Binary Search iteratif** dan **Binary Search rekursif** pada data harga produk dari **Amazon Products Dataset 2023**. Pengguna dapat memilih ukuran input `n`, memasukkan target harga, lalu melihat hasil pencarian, jumlah perbandingan, tabel running time, dan grafik running time kedua algoritma.

Demo: [bisectlab.vercel.app](https://bisectlab.vercel.app)

## Fitur

- Pencarian target harga pada `n` produk termurah.
- Hasil pencarian: status ditemukan/tidak, posisi, jumlah perbandingan, dan waktu rata-rata per pencarian.
- Tabel perbandingan running time iteratif vs rekursif: waktu rata-rata, total waktu untuk `K` pengulangan, dan jumlah perbandingan.
- Grafik running time terhadap ukuran input `n` untuk `n = 1, 10, 100, 1.000, 10.000, 100.000` serta nilai `n` yang dipilih pengguna.

## Dataset

Sumber: Amazon Products Dataset 2023.

| Keterangan | Nilai |
|---|---:|
| Total baris CSV | 1.426.337 |
| Baris dengan `price > 0` | 1.393.565 |
| Sampel yang dipakai | 100.000 |
| Metode | Reservoir sampling, seed 42 |
| Rentang harga sampel | $0,01 – $19.731,81 |
| Kategori | 248 |

Sampel diambil dengan `scripts/preprocess.py`, lalu disimpan di `public/data/products.json` beserta ringkasannya di `public/data/summary.json`.

```bash
python3 scripts/preprocess.py --csv ../amazon_products.csv --seed 42 --n 100000
```

Saat aplikasi dimuat, sampel diurutkan menaik berdasarkan `price`. **`n` adalah ukuran input** = banyak elemen prefix yang digunakan; **`K` adalah jumlah pengulangan timing** per algoritma.

## Kompleksitas

Konvensi perbandingan: `value === target` dihitung 1, dan jika belum cocok `target < value` dihitung 1 lagi, sehingga satu level yang tidak berhenti = 2 perbandingan.

| Algoritma | Best case | Average case | Worst case | Ruang tambahan | Kelas waktu |
|---|---|---|---|---|---:|
| `binarySearchIterative` | 1 perbandingan | Θ(log n) | `2(⌊log₂ n⌋ + 1)` | O(1) | O(log n) |
| `binarySearchRecursive` | 1 perbandingan | Θ(log n) | `2(⌊log₂ n⌋ + 1)` | O(log n) call stack | O(log n) |

Kedua algoritma memiliki jumlah perbandingan yang identik untuk input yang sama. Perbedaan utamanya ada pada penggunaan memori (call stack rekursi) dan konstanta waktu pemanggilan fungsi.

## Tech Stack

- [Vite 8](https://vite.dev/) + TypeScript
- [Chart.js 4](https://www.chartjs.org/) (grafik running time)
- [Vitest 5](https://vitest.dev/) (unit test)
- Python 3 (preprocessing dataset)