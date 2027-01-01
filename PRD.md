# Product Requirements Document (PRD) — App Money Management (Web + iOS)

- **Nama Proyek:** `expense-track` (Personal Money Management Web + iOS)
- **Pemilik Produk:** Christian
- **Tanggal:** 1 Januari 2027
- **Versi Dokumen:** 1.0 (MVP)
- **Dokumen Terkait:** [ARCHITECTURE.md](./ARCHITECTURE.md) · [AGENT.md](./AGENT.md)

---

## 1. Ringkasan Eksekutif

**expense-track** adalah aplikasi manajemen keuangan pribadi berbasis **Web App (PWA)** yang terintegrasi dengan ekosistem **iOS** (Widget via Scriptable, Quick Input via Apple Shortcuts, dan notifikasi via Web Push) tanpa membutuhkan Mac, Xcode, atau akun Apple Developer.

Aplikasi ini menggunakan **Supabase** (paket gratis) sebagai backend utama dan **Google Apps Script** sebagai pengambil transaksi otomatis dari **email notifikasi bank/e-wallet** yang masuk ke Gmail. Dengan pendekatan ini, sebagian besar transaksi tercatat otomatis, sementara transaksi tunai atau QRIS tanpa email tetap bisa dicatat dalam hitungan detik langsung dari iPhone.

---

## 2. Latar Belakang & Masalah

1. **Pencatatan manual sering terlewat:** Mencatat setiap transaksi secara manual menimbulkan friksi tinggi sehingga kebiasaan mencatat mudah berhenti.
2. **Ketergantungan ekosistem Apple native:** Membuat aplikasi iOS native membutuhkan perangkat Mac, Xcode, dan biaya tahunan Apple Developer Account.
3. **Risiko keamanan agregator bank:** Menghubungkan akun bank langsung lewat credential/scraping berisiko tinggi dan melanggar praktik keamanan dasar.
4. **Kurangnya peringatan dini budget:** Pengguna sering baru sadar budget bulanan atau harian terlampaui setelah akhir bulan.

### Solusi
- Memanfaatkan email notifikasi transaksi bank di Gmail sebagai sumber data pasif (tanpa menyimpan PIN/password bank).
- Menyediakan PWA yang dapat dipasang ke Home Screen iPhone dengan dukungan Web Push.
- Memanfaatkan iOS Shortcuts untuk input cepat transaksi tunai/QRIS, dan Scriptable untuk widget Home Screen/Lock Screen.

---

## 3. Tujuan & Non-Tujuan

### 3.1 Tujuan (Goals)
- **Otomatisasi pencatatan:** Transaksi yang memiliki email notifikasi bank tercatat otomatis ke database dalam ~5 menit.
- **Friksi input minimal:** Transaksi tunai/non-email dapat dicatat lewat iOS Shortcut dalam < 10 detik.
- **Kontrol budget proaktif:** Memberi notifikasi tepat waktu saat budget kategori mencapai 80%, terlewati (>100%), batas harian terlewati, atau saat pemasukan masuk.
- **Visibilitas instan:** Ringkasan pengeluaran hari ini, sisa budget bulan ini, dan pemasukan tampil langsung di Widget iOS.
- **Biaya operasional Rp0:** Seluruh stack berjalan di tier gratis (Supabase Free, Google Apps Script, Scriptable, Vercel/hosting gratis).

### 3.2 Non-Tujuan (Non-Goals untuk Versi 1)
- Tidak membuat aplikasi iOS native (Swift/Xcode/App Store).
- Tidak melakukan login/scraping langsung ke internet banking atau menyimpan PIN/password bank.
- Tidak mendukung multi-mata uang (fokus penuh pada Rupiah / IDR).
- Tidak mendukung fitur kolaborasi/shared wallet, split bill, atau pelacakan portofolio investasi/saham/kripto.

---

## 4. Target Pengguna

- **Pengguna Utama (v1):** Penggunaan pribadi (single-user), menggunakan iPhone (iOS), Gmail sebagai inbox notifikasi bank/e-wallet Indonesia, dan browser modern di desktop/mobile.
- **Kesiapan Skala:** Meskipun dipakai pribadi, skema database tetap menyertakan `user_id` dan Row Level Security (RLS) agar terisolasi dengan baik sejak awal.

---

## 5. Cara Input & Alur Pengguna

### 5.1 Input Otomatis (Email Bank)
1. Bank/e-wallet mengirim email notifikasi transaksi ke Gmail pengguna.
2. Google Apps Script berjalan tiap 5 menit, memfilter email dari daftar pengirim bank yang belum diproses (melewati email OTP).
3. Apps Script mengirim metadata & isi email ke Supabase Edge Function `ingest`.
4. Edge Function melakukan parsing nominal, jenis transaksi (`expense`, `income`, `transfer`), merchant, dan waktu transaksi.
5. Jika berhasil, transaksi disimpan (dengan tebakan kategori otomatis dari nama merchant) dan ambang budget dievaluasi untuk mengirim Web Push.
6. Jika gagal di-parse, email disimpan ke antrean gagal parse agar dapat dikoreksi manual di web app.

### 5.2 Input Cepat (iOS Shortcut "Catat")
1. Pengguna memicu Shortcut **"Catat"** dari Action Button, Back Tap, atau Lock Screen iPhone.
2. Shortcut menanyakan nominal, tipe (pengeluaran/pemasukan/transfer), kategori, dan catatan singkat.
3. Shortcut mengirim data langsung ke backend via token rahasia.
4. Transaksi langsung tercatat dan memicu evaluasi budget/notifikasi.

### 5.3 Input & Koreksi via Web (PWA)
1. Pengguna membuka PWA dari Home Screen iPhone atau browser desktop.
2. Pengguna dapat menambah transaksi manual, mengedit transaksi yang salah kategori/nominal, menandai transaksi sebagai `transfer`, atau menyelesaikan antrean email yang gagal terbaca.

---

## 6. Spesifikasi Fitur Versi 1 (MVP)

### F1. Manajemen Transaksi
- Mendukung 3 jenis transaksi:
  - `expense` (Pengeluaran) — dihitung dalam pemakaian budget bulanan & batas harian.
  - `income` (Pemasukan) — menambah saldo bulan ini, memicu notifikasi pemasukan masuk.
  - `transfer` (Transfer / Top-up e-wallet antar rekening sendiri) — **tidak** dihitung sebagai pengeluaran maupun pemasukan agar tidak terjadi pencatatan ganda.
- Mendukung sumber transaksi (`source`): `email`, `shortcut`, `manual`.
- Nominal disimpan sebagai bilangan bulat Rupiah (integer, tanpa desimal).
- Mencegah duplikasi transaksi email dengan `email_id` unik.
- CRUD penuh (tambah, lihat, filter per tanggal/kategori/tipe, edit, hapus).

### F2. Kategori & Tebakan Otomatis Merchant
- Pengelolaan daftar kategori (nama, ikon/warna opsional, tipe default).
- Aturan pencocokan nama merchant (keyword/pola) untuk menebak kategori secara otomatis saat transaksi masuk dari email.
- Kategori fallback (mis. `Lainnya` / `Belum Dikategorikan`) jika tidak ada aturan yang cocok.
- Saat pengguna mengoreksi kategori suatu transaksi di web, tersedia opsi untuk menyimpan aturan merchant tersebut untuk transaksi berikutnya.

### F3. Budget Bulanan & Batas Harian
- Pengguna dapat menentukan **budget bulanan per kategori** (dalam Rupiah) untuk periode bulan tertentu (dengan fallback ke template/bulan sebelumnya atau default).
- Pengguna dapat menentukan **batas pengeluaran harian (daily limit)** global.
- Perhitungan real-time (zona waktu `Asia/Jakarta` / `WIB`):
  - Total pengeluaran kategori bulan ini vs target budget kategori (% pemakaian & sisa).
  - Total pengeluaran hari ini vs batas harian.
  - Total sisa budget bulan ini.

### F4. Dashboard Ringkasan
- Menampilkan ringkasan bulan berjalan secara cepat:
  - Saldo bulan ini (`total pemasukan - total pengeluaran`).
  - Total pengeluaran hari ini vs batas harian.
  - Ringkasan sisa budget keseluruhan & progres bar per kategori (highlight jika >= 80% atau terlewati).
  - Daftar transaksi terakhir (beserta badge sumber: otomatis/manual/shortcut).
  - Indikator jika ada transaksi/email yang butuh koreksi manual.

### F5. Halaman Koreksi (Review Queue)
- Menampilkan dua kelompok item yang perlu perhatian pengguna:
  1. **Transaksi otomatis butuh konfirmasi** (mis. kategori belum pasti, atau dicurigai transfer/top-up e-wallet).
  2. **Email gagal di-parse** (raw subject, pengirim, tanggal, cuplikan isi) agar pengguna bisa mengonversi menjadi transaksi manual atau mengabaikannya (*dismiss*).
- Memungkinkan perubahan cepat tipe (`expense` <-> `transfer`), kategori, nominal, dan merchant.

### F6. Notifikasi Web Push
- Menggunakan standar Web Push (VAPID) melalui Service Worker PWA.
- **Aturan & Contoh Pesan:**

| Kejadian | Kondisi Pemicu | Contoh Pesan |
| --- | --- | --- |
| Budget kategori 80% | Pengeluaran kategori bulan ini >= 80% dan < 100% | `Makan sudah 80%, sisa Rp200.000` |
| Budget terlewati | Pengeluaran kategori bulan ini > 100% | `Budget Transport lewat Rp50.000` |
| Batas harian terlewati | Total pengeluaran hari ini > batas harian | `Hari ini sudah lewat batas harian` |
| Pemasukan masuk | Transaksi baru bertipe `income` tercatat | `Pemasukan Rp500.000 tercatat` |

- **Anti-Spam (Deduplikasi):** Setiap ambang notifikasi (80% per kategori per bulan, >100% per kategori per bulan, batas harian per hari) hanya dikirim **maksimal 1 kali per periode**. Notifikasi pemasukan dikirim 1 kali per transaksi pemasukan.
- **Catatan iOS:** Di iPhone, Web Push hanya aktif jika PWA sudah ditambahkan ke Home Screen (*Add to Home Screen*) dan pengguna memberikan izin notifikasi di dalam aplikasi PWA tersebut.

### F7. Widget iOS (Scriptable)
- Script JavaScript di aplikasi **Scriptable** (gratis di iOS) yang memanggil `GET /summary`.
- Mendukung ukuran **Small** dan **Medium** (Home Screen & Lock Screen).
- Menampilkan:
  - Pengeluaran hari ini (serta status terhadap batas harian).
  - Sisa budget bulan ini.
  - Total pemasukan bulan ini.
  - Waktu pembaruan terakhir (*last updated*).
- Token API disimpan aman di **Scriptable Keychain**.
- Waktu refresh mengikuti jadwal iOS (tidak dijamin real-time detik per detik).

### F8. Autentikasi & Pengaturan
- Login pengguna menggunakan **Supabase Auth** (email/password atau magic link).
- Halaman pengaturan untuk:
  - Mengaktifkan/menonaktifkan Web Push pada perangkat saat ini (termasuk panduan singkat untuk pengguna iOS jika belum dibuka dari Home Screen).
  - Membuat/mencabut API token terpisah untuk Apps Script (`ingest`), Scriptable (`summary`), dan iOS Shortcut (`quick_add`).
  - Mengatur daftar kategori, aturan merchant, dan batas harian.

---

## 7. Fitur Tahap Lanjutan (Post-MVP)

Direncanakan pada Tahap 6 setelah fitur inti stabil:
- Rekap mingguan otomatis (ringkasan tren pengeluaran per minggu).
- Grafik visualisasi (tren pengeluaran harian/bulanan, proporsi per kategori).
- Export data transaksi ke format **CSV**.

---

## 8. Persyaratan Non-Fungsional (NFR)

1. **Keamanan & Privasi:**
   - Row Level Security (RLS) aktif di seluruh tabel database.
   - `service_role` key hanya digunakan di Supabase Edge Functions; tidak pernah disimpan di frontend, Apps Script, atau Scriptable.
   - Endpoint Edge Function (`ingest`, `summary`, `quick-add`) dilindungi token rahasia masing-masing dengan hak akses terbatas (scoped).
   - Apps Script hanya membaca email dari alamat pengirim bank terdaftar (bukan seluruh inbox) dan secara eksplisit melewati email OTP.
   - Aplikasi tidak pernah meminta atau menyimpan PIN, password, atau kredensial perbankan.
2. **Keandalan & Idempotensi:**
   - Email yang sama tidak boleh tercatat dua kali (`email_id` unik).
   - Project Supabase gratis dijaga tetap aktif (mencegah auto-pause setelah 7 hari inaktif) menggunakan trigger harian dari Apps Script.
3. **Zona Waktu & Format:**
   - Zona waktu perhitungan harian & bulanan default: `Asia/Jakarta` (`UTC+7`).
   - Format mata uang UI: `Rp` diikuti pemisah ribuan titik tanpa desimal (contoh: `Rp200.000`).
4. **Performa & UX Mobile:**
   - Tampilan responsif mobile-first (optimal di layar iPhone dalam mode PWA standalone).
   - Loading dashboard cepat dan tetap nyaman saat koneksi seluler lambat.

---

## 9. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Bank/e-wallet tidak mengirim email untuk transaksi tertentu (nominal kecil, QRIS, tunai) | Data pengeluaran tidak lengkap | Lakukan audit inbox di Tahap 1; sediakan iOS Shortcut "Catat" untuk input cepat < 10 detik. |
| Delay notifikasi beberapa menit | Peringatan budget tidak instan pada detik transaksi | Interval polling Apps Script tiap 5 menit sudah memadai untuk kontrol budget harian/bulanan; informasikan ekspektasi ini di UI. |
| Format email bank berubah | Parser gagal membaca nominal/merchant | Simpan seluruh email gagal parse ke tabel `failed_emails` dan tampilkan di Halaman Koreksi agar tidak ada transaksi hilang; buat parser modular per bank. |
| Top-up e-wallet / transfer antar rekening sendiri terbaca sebagai pengeluaran | Total pengeluaran dan budget menjadi membengkak | Sediakan tipe transaksi `transfer`, deteksi pola transfer/top-up di parser, dan sediakan aksi 1-klik di Halaman Koreksi. |
| Supabase Free Tier di-pause setelah 7 hari tidak aktif | Ingest & widget berhenti berfungsi | Tambahkan trigger harian di Apps Script yang memanggil endpoint keep-alive/database. |
| Web Push tidak muncul di iPhone | Pengguna tidak menerima peringatan budget | Deteksi mode standalone PWA di halaman pengaturan dan tampilkan panduan "Add to Home Screen" di Safari iOS. |

---

## 10. Roadmap & Tahapan Implementasi

| Tahap | Fokus | Deliverable & Kriteria Selesai (DoD) |
| --- | --- | --- |
| **Tahap 1: Cek Email** | Riset & koleksi sampel | Kumpulan contoh email transaksi (anonim) dari tiap bank & e-wallet yang dipakai; daftar bank yang mengirim email vs yang perlu dicatat manual; daftar alamat pengirim & pola OTP. |
| **Tahap 2: Inti (Core)** | Supabase + Input Manual + Dashboard | Skema database + RLS aktif, Supabase Auth, CRUD transaksi (`expense`/`income`/`transfer`), manajemen kategori, dan Dashboard dasar di Next.js PWA. |
| **Tahap 3: Otomatisasi** | Apps Script + Edge Function `ingest` + Parser | Google Apps Script (trigger 5 menit + keep-alive harian), Edge Function `ingest`, parser modular per bank dengan unit test, auto-categorization, dan Halaman Koreksi untuk email gagal parse. |
| **Tahap 4: Budget & Notifikasi** | Budget + Web Push | Pengaturan budget bulanan per kategori & batas harian, Service Worker PWA, langganan Web Push (VAPID), evaluasi ambang 80%/100%/harian/pemasukan dengan deduplikasi. |
| **Tahap 5: Widget & Quick Input** | Scriptable + iOS Shortcut | Edge Function `summary`, script Scriptable ukuran Small & Medium (Keychain token), dan alur iOS Shortcut "Catat". |
| **Tahap 6: Tambahan** | Analitik & Utilitas | Rekap mingguan, grafik pengeluaran/kategori, dan fitur export CSV. |
