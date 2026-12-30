# BisectLab Multi-Halaman — Design Doc

Tanggal: 2026-12-30
Status: menunggu persetujuan

## Intent dan alasan

BisectLab saat ini hanya satu halaman (form cari + hasil + tabel + grafik) sehingga terasa kosong untuk portofolio dan belum menampilkan proses benchmark serta analisis secara utuh. Tujuan: menambah halaman Beranda, Cari, Benchmark, dan Analisis dengan konten yang diadaptasi dari referensi teman (`binary-search-ego-facebook.vercel.app`), tetapi memakai dataset, algoritma, konvensi perbandingan, dan bahasa desain Clearday milik BisectLab.

## Tujuan

- Navigasi multi-halaman `#/`, `#/cari`, `#/benchmark`, `#/analisis` tanpa server tambahan (tetap statis di Vercel).
- Halaman Beranda menjelaskan masalah, dataset, dan cara kerja binary search.
- Halaman Cari menampilkan pencarian + trace langkah demi langkah + tabel perbandingan satu target.
- Halaman Benchmark menjalankan pengukuran beberapa `n` dengan skenario Best/Average/Worst, grafik, tabel, dan unduh CSV.
- Halaman Analisis memuat turunan kompleksitas dari dokumen `analisis-kompleksitas.md` yang sudah ada (tanpa menulis ulang analisis dari nol).

## Non-goal

- Tidak menyalin gaya gelap situs referensi, tidak menambah theme toggle.
- Tidak menambah dependency (tetap Chart.js; rumus ditulis dengan HTML/CSS, tanpa KaTeX).
- Tidak menambah dataset kedua (hanya data harga produk).
- Tidak menyimpan hasil benchmark dari Node.js, tidak ada backend.
- Tidak membuat unduh PNG (cukup CSV) dan tidak membuat animasi pencarian.
- Tidak membuat halaman terpisah untuk dokumen 1d di luar konten Analisis.

## Anti-goal

- Angka perbandingan tidak boleh memakai konvensi referensi (1 perbandingan/level). BisectLab memakai konvensi sendiri: 1 level gagal = 2 perbandingan (cek `===` lalu `<`), worst case `2(⌊log₂ n⌋ + 1)`, sehingga n = 100.000 → 34.
- Tidak boleh ada fitur yang membuat data 21 MB terunduh ulang setiap pindah halaman.

## Constraints dan konvensi

- Vanilla TypeScript + Vite, hash routing, Chart.js 4, Vitest.
- `n` = ukuran input (prefix data terurut harga), `K` = jumlah lookup dalam satu pengukuran.
- Dataset: 100.000 sampel, 1.426.337 baris sumber, 1.393.565 harga valid, seed 42, 248 kategori, harga $0,01–$19.731,81.
- Dokumen sumber analisis: `/Users/naufalitmam/Telkom University/SEMESTER 3/analisis kompleksitas algoritma/tugas/analisis-kompleksitas.md` (di luar repo). Isinya diadaptasi ke halaman Analisis; file aslinya tidak dipindah/diubah.
- Gaya: token Clearday di `src/style.css` (latar terang, kartu flat, heading Figtree, body Inter, pill, aksen biru).

## Approaches

1. **Multi-halaman hash routing (dipilih):** satu `index.html` dengan section per halaman, router kecil di TS, modul perilaku per halaman. Paling dekat dengan referensi, deep-link bisa dibagikan, tetap statis.
2. Satu halaman panjang dengan anchor: lebih sedikit kode, tetapi tidak terasa sebagai halaman lain dan tidak sesuai permintaan.
3. Dua halaman (Cari + gabungan Benchmark/Analisis): terlalu padat di halaman kedua.

## Keputusan yang diambil

- Shell dan router:
  - `index.html` memuat header (brand + nav `Beranda`, `Cari`, `Benchmark`, `Analisis`) dan empat `<section class="page" data-route="...">`. Halaman aktif ditampilkan, lainnya `hidden`; link aktif memakai `aria-current="page"`; judul dokumen berubah per halaman; hash tidak dikenal diarahkan ke `#/`; scroll ke atas saat pindah halaman.
  - Status dataset di header tetap ada (`Memuat data…`, `Data siap`, `Gagal memuat data`).
  - Data produk dan summary dimuat sekali saat startup. Pindah halaman tidak memuat ulang data.
- Modul:
  - `src/router.ts` untuk routing.
  - `src/pages/home.ts`, `src/pages/search.ts`, `src/pages/benchmark.ts`, `src/pages/analysis.ts` (analisis bisa statis di HTML tanpa modul berat).
  - `src/trace.ts` untuk trace pencarian.
  - `src/benchmark.ts` ditambah fungsi skenario; API lama `benchmark()` dipertahankan agar test dan halaman Cari tetap jalan.
  - `src/data.ts` ditambah `loadSummary()`.
- Beranda:
  - Hero: label "Tugas Besar AKA · Topik 18", judul "Binary Search pada harga produk Amazon", deskripsi singkat, CTA ke Cari dan Benchmark.
  - Kartu perbandingan: pencarian linear maks 100.000 langkah vs binary search maks 34 perbandingan pada n = 100.000.
  - Statistik dataset dari `summary.json`: 100.000 produk sampel, 1.426.337 baris, 248 kategori, rentang harga.
  - 3 langkah cara kerja: urutkan harga, bandingkan dengan tengah, ulangi sampai rentang habis.
  - Dua kartu algoritma: iteratif (O(log n), ruang O(1)) dan rekursif (O(log n), ruang O(log n), rekurensi `T(n) = T(n/2) + 2`).
- Halaman Cari:
  - Form yang sudah ada (n, target, algoritma) + chip contoh cepat: harga termurah, median, termahal, dan "tidak ada" (harga termahal + 1).
  - Hasil pencarian (status, produk, index, perbandingan, waktu rata-rata) untuk algoritma terpilih.
  - Trace langkah pencarian: daftar langkah berisi langkah ke-, `low`, `high`, `mid`, harga di `mid`, perbandingan kumulatif, keputusan (cocok / cari kiri / cari kanan). Jika tidak ketemu, tampilkan catatan rentang habis. Trace dihitung untuk algoritma terpilih dan konsisten dengan `search.ts` (index dan total perbandingan sama).
  - Tabel perbandingan iteratif vs rekursif untuk target tunggal (fitur yang sudah ada dipertahankan).
  - Grafik lama pindah ke halaman Benchmark agar tidak duplikat.
- Halaman Benchmark:
  - Kontrol: skenario Best/Average/Worst; pilihan ukuran `n` (chip toggle: 1, 10, 100, 1.000, 10.000, 100.000; minimal satu); tombol "Jalankan benchmark"; status "Mengukur…" selama proses.
  - Definisi target:
    - Best: `prices[Math.floor((n - 1) / 2)]` (ditemukan pada 1 perbandingan).
    - Average: 16 target pada posisi tersebar merata di prefix `n`, nilai duplikat dihapus; waktu/perbandingan dirata-rata.
    - Worst: `prices[n - 1] + 1` (tidak ada di prefix, jalur terpanjang).
  - Pengukuran: `K = 20.000` lookup per putaran (target dikgilir untuk Average), 5 putaran, waktu rata-rata per lookup = median dari 5 putaran. Perbandingan dihitung dari rata-rata eksekusi target (tanpa timing).
  - Tampilan hasil: 3 kartu ringkasan (selisih rekursif vs iteratif rata-rata %, perbandingan maksimum pada n terbesar + rumus, jumlah baris), grafik running time (µs, sumbu x logaritmik, iteratif & rekursif), grafik jumlah perbandingan (terukur + garis acuan `2(⌊log₂ n⌋ + 1)`), tabel (n, iteratif, rekursif, selisih %, perbandingan, rumus maks), tombol unduh CSV.
  - Rumus dan label memakai konvensi 2 perbandingan/level.
- Halaman Analisis:
  - Konten statis diadaptasi dari dokumen 1d: konvensi perhitungan; analisis iteratif (jumlah iterasi, best/worst/average, O/Ω/Θ, ruang O(1)); analisis rekursif (rekurensi `T(n) = T(n/2) + 2`, substitusi, ruang O(log n)); pseudocode iteratif & rekursif; tabel verifikasi (n = 1..100.000, perbandingan 2..34) dan average case; perbandingan iteratif vs rekursif; kesimpulan.
  - Tanpa library matematika: rumus memakai blok monospace/HTML.
- Aksesibilitas & responsif:
  - Nav memakai `<nav aria-label="Navigasi utama">`, link aktif `aria-current`; tombol chip `aria-pressed`; tabel punya caption/scope; chart canvas punya `aria-label`; layout tetap responsif di 1440/820/390.
  - Hormati `prefers-reduced-motion`.
- Test:
  - Test trace: konsistensi index & comparisons dengan kedua algoritma search untuk array kosong, satu elemen, ketemu, tidak ketemu; label langkah benar.
  - Test skenario benchmark: target Best/Average/Worst, validasi `n`/`repetitions`, perbandingan Best=1 dan Worst=`2(⌊log₂ n⌋ + 1)`, Average merata.
  - Test lama tetap lulus (21 test).

## Yang tersisa untuk builder

- Detail markup/CSS komponen baru mengikuti token Clearday yang ada.
- Menulis teks halaman Beranda dan memindahkan isi dokumen analisis ke markup Analisis.
- Memastikan Chart.js tetap bekerja saat halaman Benchmark ditampilkan/disembunyikan dan saat dijalankan ulang.
- Verifikasi build, test, dan tampilan di browser (termasuk rute hash langsung dan unduh CSV).
