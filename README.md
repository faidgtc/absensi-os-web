# Absensi OS — Aplikasi Absensi Karyawan Outsourcing

Aplikasi web sederhana untuk mencatat kehadiran karyawan outsourcing (OS) berdasarkan lokasi penempatan (*site*).

## Fitur Utama

1. **Data Karyawan**
   - Memuat 6 data karyawan fiktif (`OS-001` sampai `OS-006`) yang tersebar pada 2 lokasi penempatan (*site*): **Graha Mandiri** dan **Kawasan MM2100**.
   - Dilengkapi pencarian berdasarkan nama/ID karyawan serta filter lokasi *site*.
2. **Absen Masuk dan Pulang**
   - Pemilihan karyawan melalui dropdown di halaman **Beranda** (atau klik tombol **Absen** pada halaman **Karyawan**).
   - Tanggal dan waktu tercatat secara otomatis (*real-time* WIB) ketika tombol **Absen Masuk** atau **Absen Pulang** ditekan.
3. **Validasi Absensi**
   - Mencegah karyawan melakukan **Absen Masuk** lebih dari satu kali di hari yang sama.
   - Mencegah karyawan melakukan **Absen Pulang** sebelum melakukan **Absen Masuk**.
   - Mencegah karyawan melakukan **Absen Pulang** lebih dari satu kali di hari yang sama.
4. **Riwayat dan Rekap Absensi**
   - Halaman **Riwayat** menampilkan nama, jabatan, *site*, tanggal, jam masuk, dan jam pulang, dilengkapi filter **Tanggal** dan **Lokasi Site**.
   - Halaman **Ringkasan** menampilkan rekap KPI harian (Total Karyawan, Hadir, Pulang, Belum Absen) dan persentase kehadiran per *site* secara langsung (*live update*).
5. **Tampilan Responsif**
   - Pada layar ponsel (*mobile*), navigasi menggunakan *bottom navigation bar*.
   - Pada layar komputer (*desktop*), tata letak otomatis menyesuaikan menjadi *sidebar* di sebelah kiri dan *grid* multi-kolom.

## Teknologi yang Digunakan

- **HTML5** — Struktur halaman aplikasi
- **CSS3** — Tata letak responsif (*Flexbox* & *CSS Grid*)
- **JavaScript (Vanilla JS)** — Logika absensi, validasi, filter data, jam *real-time*, serta penyimpanan lokal browser (`localStorage`)

## Struktur Folder

```text
absensi-os/
├── index.html      # Halaman utama (Beranda, Karyawan, Riwayat, Ringkasan)
├── css/
│   └── style.css   # Desain UI dan aturan responsif mobile/desktop
├── js/
│   ├── data.js     # Data master site, karyawan fiktif, dan data demo awal
│   └── app.js      # Logika jam server, validasi absen, filter, dan render UI
└── README.md       # Dokumentasi aplikasi
```

## Cara Menjalankan Aplikasi

1. Unduh atau *clone* folder `absensi-os`.
2. Klik dua kali file `index.html` untuk membukanya langsung di browser (Chrome, Edge, atau Firefox), **atau** jalankan server lokal dari dalam folder proyek:
   ```bash
   python -m http.server 8000
   ```
   lalu buka `http://localhost:8000` di browser.
3. Untuk mengembalikan data ke kondisi awal, klik tombol **Reset Data Demo** (di bagian bawah *sidebar* desktop atau di menu ikon lonceng kanan atas).
