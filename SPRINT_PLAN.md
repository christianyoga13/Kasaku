# Sprint & Development Plan — Kasaku (`expense-track`)

Dokumen ini memecah rencana pengembangan **Kasaku** ke dalam **7 sprint bertahap (Sprint 0 – Sprint 6)** agar pengerjaan terstruktur, dapat diverifikasi di setiap akhir sprint, dan selaras dengan [PRD.md](./PRD.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [DESIGN.md](./DESIGN.md), dan [AGENT.md](./AGENT.md).

---

## Ringkasan Timeline Sprint

| Sprint | Fokus Utama | Pemetaan Tahap PRD | Estimasi | Output Utama |
| --- | --- | --- | --- | --- |
| **Sprint 0** | Audit Email, Setup Repo & Design System | Tahap 1 | 2–3 hari | Sampel email bank, Supabase project, token CSS Kasaku, PWA shell |
| **Sprint 1** | Database Core, Auth & Input Manual | Tahap 2 (Bagian 1) | 4–5 hari | Migrasi DB + RLS, Login, CRUD transaksi & kategori |
| **Sprint 2** | Dashboard Kasaku & Daftar Transaksi | Tahap 2 (Bagian 2) | 4–5 hari | Dashboard ringkasan, filter transaksi, bottom nav & tombol "Catat" |
| **Sprint 3** | Otomatisasi Email Bank & Halaman "Perlu dicek" | Tahap 3 | 5–7 hari | Apps Script (5 menit + keep-alive), Edge Function `ingest`, parser per bank, `/review` |
| **Sprint 4** | Budget Bulanan, Batas Harian & Web Push iOS | Tahap 4 | 4–5 hari | Pengaturan budget & batas harian, `sw.js`, Web Push VAPID + deduplikasi |
| **Sprint 5** | Widget Scriptable & iOS Shortcut "Catat" | Tahap 5 | 3–4 hari | Edge Function `summary` & `quick-add`, API token UI, widget Small/Medium, Shortcut |
| **Sprint 6** | Analitik, Rekap Mingguan & Export CSV | Tahap 6 | 3–4 hari | Rekap mingguan, grafik tren/kategori, export CSV, QA PWA iOS |

---

## Sprint 0 — Persiapan Repo, Audit Email & Design System Foundation

**Tujuan:** Memastikan seluruh prasyarat (contoh email bank nyata, project Supabase, environment variables, dan fondasi visual Kasaku) siap sebelum menulis fitur inti.

### Checklist Task
- **Riset & Audit Email (Tahap 1):**
  - [ ] Kumpulkan contoh email transaksi dari tiap bank & e-wallet yang digunakan (pengeluaran, pemasukan, QRIS, transfer, top-up).
  - [ ] Catat daftar alamat pengirim resmi bank dan pola email OTP yang harus dilewati.
  - [ ] Catat bank/e-wallet yang **tidak** mengirim email (sebagai acuan alur input cepat "Catat").
  - [ ] Simpan sampel email yang sudah **dianonimkan** (hapus nama, nomor rekening, kode unik) sebagai fixture di `supabase/functions/_shared/parsers/__fixtures__/`.
- **Setup Repositori & Infrastruktur:**
  - [ ] Buat project Supabase (free tier) + siapkan `.env.local` dan `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
  - [ ] Inisialisasi struktur folder `supabase/migrations/`, `supabase/functions/`, `scripts/apps-script/`, `scripts/scriptable/`.
  - [ ] Siapkan deploy pipeline (mis. Vercel) agar PWA bisa diakses lewat HTTPS sejak awal (syarat wajib Service Worker & Web Push di iPhone).
- **Fondasi Design System (`DESIGN.md`):**
  - [ ] Konfigurasi Google Fonts di `app/layout.tsx`: `Plus Jakarta Sans`, `Be Vietnam Pro`, dan `Source Code Pro`.
  - [ ] Terapkan token warna light & dark (`Editorial Slate & Cobalt`), spacing, radius, dan motion dari `DESIGN.md` ke `app/globals.css` (Tailwind CSS v4 `@theme`).
  - [ ] Buat utility helper `lib/format.ts` untuk format Rupiah (`Rp250.000`, `-Rp48.500`, `+Rp500.000`), `tabular-nums`, dan waktu `Asia/Jakarta` (WIB).
  - [ ] Buat `app/manifest.ts` + ikon PWA (`public/icons/`) untuk instalasi *Add to Home Screen* di iOS.

### Definition of Done (DoD)
- Daftar pengirim bank & sampel email anonim terdokumentasi.
- Repo terhubung ke Supabase, `npm run lint` dan `npm run build` lulus.
- Token warna light/dark dan font Kasaku aktif di aplikasi.

---

## Sprint 1 — Database Core, Autentikasi & CRUD Transaksi Manual

**Tujuan:** Membangun fondasi data yang aman (RLS aktif) dan kemampuan dasar mencatat pemasukan, pengeluaran, serta transfer secara manual.

### Checklist Task
- **Database & Security:**
  - [ ] Migrasi `0001_core_tables.sql`: buat tabel `categories`, `merchant_rules`, `transactions` (`type`: `expense` | `income` | `transfer`, `amount BIGINT`, `email_id UNIQUE`).
  - [ ] Aktifkan RLS di semua tabel dengan policy `auth.uid() = user_id`.
  - [ ] Tambahkan indeks performa (`(user_id, occurred_at DESC)`, `(user_id, type, occurred_at)`, `(user_id, status)`).
  - [ ] Seed kategori default (mis. Makan, Transport, Belanja, Tagihan, Hiburan, Gaji, Lainnya).
- **Autentikasi & Supabase Client:**
  - [ ] Install `@supabase/supabase-js` dan `@supabase/ssr`.
  - [ ] Buat helper `lib/supabase/client.ts` dan `lib/supabase/server.ts` + proteksi route (middleware/proxy) untuk halaman terautentikasi.
  - [ ] Bangun halaman `/login` dengan gaya Kasaku.
- **CRUD Transaksi & Kategori:**
  - [ ] Bangun komponen **Sheet / Form "Catat"** (input nominal integer Rupiah, pilih tipe `Pengeluaran` / `Pemasukan` / `Transfer`, kategori, merchant, catatan, waktu).
  - [ ] Bangun halaman manajemen kategori di `/settings/categories` (tambah, edit, arsipkan kategori).
  - [ ] Bangun komponen UI dasar sesuai `DESIGN.md`: Button (primary pill, icon), Card (Tonal Layers), Chip, Badge, dan Compact Ledger List item.

### Definition of Done (DoD)
- Pengguna bisa login/logout via Supabase Auth.
- Pengguna bisa menambah, mengedit, dan menghapus transaksi `expense`, `income`, dan `transfer`.
- RLS terverifikasi (query tanpa session ditolak).
- `npm run lint`, `npx tsc --noEmit`, dan `npm run build` lulus.

---

## Sprint 2 — Dashboard Kasaku & Halaman Transaksi

**Tujuan:** Menghadirkan pengalaman harian utama di mobile PWA sehingga aplikasi sudah siap dipakai untuk pencatatan manual penuh.

### Checklist Task
- **Dashboard (`/dashboard`):**
  - [ ] Kartu utama **Saldo bulan ini** (`pemasukan - pengeluaran`, tidak menghitung `transfer`), menggunakan `Plus Jakarta Sans` + `tabular-nums`.
  - [ ] Ringkasan **Pengeluaran hari ini** (zona waktu WIB) & placeholder/indikator **Batas harian**.
  - [ ] Ringkasan **Sisa budget bulan ini** (siap terhubung penuh dengan data budget di Sprint 4).
  - [ ] Daftar **Transaksi terakhir** (5–6 item pertama langsung terlihat tanpa banyak scroll, format *Compact Ledger* `12px` vertical padding, badge sumber `Email` / `Catat` / `Manual`).
  - [ ] Banner/badge indikator jika ada transaksi berstatus **Perlu dicek**.
- **Halaman Transaksi (`/transactions`):**
  - [ ] Daftar transaksi dikelompokkan per tanggal (`Hari ini`, `Kemarin`, tanggal).
  - [ ] Filter cepat menggunakan pill Chip: bulan, tipe (`Semua`, `Pengeluaran`, `Pemasukan`, `Transfer`), kategori, dan pencarian merchant.
  - [ ] Aksi klik baris transaksi untuk edit cepat (ubah kategori, ubah tipe ke `Transfer`, atau hapus).
- **Navigasi Mobile-First:**
  - [ ] Bottom navigation bar (Dashboard, Transaksi, tombol aksi utama **Catat**, Budget, Pengaturan) dengan safe-area padding untuk iPhone PWA standalone.

### Definition of Done (DoD)
- Dashboard dan daftar transaksi responsif optimal di viewport iPhone (`390px`) dan desktop, baik light mode maupun dark mode.
- Transaksi `transfer` terverifikasi tidak menambah total pengeluaran.

---

## Sprint 3 — Otomatisasi Email Bank & Halaman Koreksi ("Perlu dicek")

**Tujuan:** Menghubungkan Gmail -> Google Apps Script -> Supabase Edge Function `ingest` sehingga transaksi bank tercatat otomatis dan email gagal parse masuk ke halaman koreksi.

### Checklist Task
- **Database:**
  - [ ] Migrasi `0002_ingest_and_tokens.sql`: tabel `failed_emails` dan `api_tokens` (dengan `token_hash` SHA-256 & `scope`) + RLS.
- **Supabase Edge Functions:**
  - [ ] Buat helper `_shared/auth.ts` untuk validasi Bearer token & scope.
  - [ ] Buat interface `BankEmailParser` & registry di `_shared/parsers/`.
  - [ ] Implementasikan parser untuk masing-masing bank/e-wallet dari hasil audit Sprint 0 + **unit test Deno** untuk setiap parser menggunakan fixture anonim.
  - [ ] Implementasikan auto-categorization berbasis `merchant_rules` + deteksi pola transfer/top-up e-wallet.
  - [ ] Implementasikan Edge Function `ingest` (idempoten via `email_id`, skip OTP, fallback simpan ke `failed_emails` dengan `body_snippet` <= 4.000 karakter).
  - [ ] Implementasikan Edge Function `health` untuk keep-alive database.
- **Google Apps Script (`scripts/apps-script/`):**
  - [ ] Script polling 5 menit: query Gmail hanya dari whitelist pengirim bank + `-label:expense-processed`, filter OTP, kirim batch ke `POST /functions/v1/ingest`, pasang label `expense-processed`.
  - [ ] Script trigger harian keep-alive yang memanggil `GET /functions/v1/health`.
  - [ ] Dokumentasi singkat cara setup `PropertiesService` dan time-driven triggers di Google Apps Script.
- **Halaman Koreksi (`/review` — "Perlu dicek"):**
  - [ ] Tab/bagian 1: Transaksi otomatis dengan `status = 'needs_review'` (konfirmasi kategori, ubah ke `Transfer` 1 klik, opsi "Simpan aturan merchant").
  - [ ] Tab/bagian 2: Antrean `failed_emails` (tampilkan pengirim, subject, tanggal, cuplikan isi -> konversi jadi transaksi manual atau abaikan).

### Definition of Done (DoD)
- Email transaksi nyata yang masuk ke Gmail tercatat otomatis dalam ~5 menit tanpa duplikasi saat trigger berjalan ulang.
- Email OTP terlewati dan tidak tercatat.
- Email gagal parse muncul di `/review` dan bisa dikonversi menjadi transaksi.
- Seluruh unit test parser lulus.

---

## Sprint 4 — Budget Bulanan, Batas Harian & Notifikasi Web Push iOS

**Tujuan:** Memberikan kontrol budget proaktif dan notifikasi Web Push yang andal di iPhone PWA tanpa spam.

### Checklist Task
- **Database:**
  - [ ] Migrasi `0003_budgets_and_push.sql`: tabel `budgets`, `notification_logs`, `push_subscriptions` + RLS & unique constraints.
- **UI Budget (`/budgets`):**
  - [ ] Pengaturan **Batas harian** global (Rupiah).
  - [ ] Pengaturan **Budget bulanan per kategori** untuk bulan berjalan (dengan opsi salin dari bulan lalu).
  - [ ] Tampilan progres bar per kategori dengan warna semantik `DESIGN.md`: normal (`primary`), >= 80% (`warning`), > 100% (`error`).
  - [ ] Hubungkan metrik sisa budget & status batas harian ke Dashboard (`/dashboard`).
- **PWA Service Worker & Web Push:**
  - [ ] Generate pasangan VAPID keys; simpan `NEXT_PUBLIC_VAPID_PUBLIC_KEY` di Next.js dan `VAPID_PRIVATE_KEY` di Supabase Edge Function secrets.
  - [ ] Buat `public/sw.js` untuk menangani event `push` dan `notificationclick`.
  - [ ] Bangun UI pengaturan notifikasi di `/settings`: deteksi mode standalone iOS (`display-mode: standalone`), tampilkan panduan *Add to Home Screen* jika dibuka di Safari biasa, tombol aktifkan/nonaktifkan notifikasi, dan tombol kirim notifikasi uji coba.
  - [ ] Implementasikan `_shared/budget-check.ts` dan `_shared/push.ts` di Edge Functions; panggil dari `ingest` (dan `quick-add` di Sprint 5).
  - [ ] Terapkan deduplikasi via `notification_logs.event_key` untuk 4 aturan:
    - Budget kategori 80% (`Makan sudah 80%, sisa Rp200.000`)
    - Budget terlewati (`Budget Transport lewat Rp50.000`)
    - Batas harian terlewati (`Hari ini sudah lewat batas harian`)
    - Pemasukan masuk (`Pemasukan Rp500.000 tercatat`)

### Definition of Done (DoD)
- Notifikasi Web Push diterima di iPhone (setelah *Add to Home Screen*) untuk keempat skenario.
- Transaksi tambahan pada periode yang sama tidak mengirim notifikasi ambang yang sama dua kali.
- Subscription yang invalid (`404`/`410`) otomatis dinonaktifkan.

---

## Sprint 5 — Widget iOS (Scriptable) & Quick Input (iOS Shortcut "Catat")

**Tujuan:** Melengkapi pengalaman native-like di iOS tanpa Xcode: melihat ringkasan di Home/Lock Screen dan mencatat transaksi tunai dalam < 10 detik.

### Checklist Task
- **Manajemen API Token (`/settings/tokens`):**
  - [ ] UI untuk membuat token baru per scope (`ingest`, `summary`, `quick_add`), menampilkan token **1 kali** saat dibuat, melihat `last_used_at`, dan tombol cabut (*revoke*).
- **Edge Functions:**
  - [ ] Implementasikan `GET /functions/v1/summary` (scope: `summary`): kembalikan `today_expense`, `daily_limit`, `monthly_income`, `monthly_expense`, `monthly_budget_remaining`, `needs_review_count`, `updated_at`.
  - [ ] Implementasikan `POST /functions/v1/quick-add` (scope: `quick_add`): simpan transaksi dengan `source = 'shortcut'` dan jalankan `budget-check.ts` untuk Web Push.
- **Widget Scriptable (`scripts/scriptable/kasaku-widget.js`):**
  - [ ] Layout **Small** (pengeluaran hari ini + sisa budget bulan ini).
  - [ ] Layout **Medium** (pengeluaran hari ini vs batas harian, sisa budget bulan ini, pemasukan bulan ini, waktu update terakhir).
  - [ ] Gunakan palet warna Kasaku (`DESIGN.md`) yang mendukung Light & Dark mode iOS.
  - [ ] Simpan URL & token di `Keychain` Scriptable (bukan hardcode di script).
- **iOS Shortcut "Catat":**
  - [ ] Dokumentasikan langkah pembuatan Apple Shortcut "Catat" (input nominal -> pilih tipe -> pilih kategori -> input catatan -> `POST /quick-add`) serta cara memasangnya di Action Button, Back Tap, atau Lock Screen.

### Definition of Done (DoD)
- Widget Scriptable ukuran Small dan Medium tampil rapi di Home Screen / Lock Screen iPhone dengan data live dari `GET /summary`.
- Transaksi tunai lewat iOS Shortcut "Catat" masuk ke database, tampil di Dashboard, dan memicu Web Push jika melewati batas.

---

## Sprint 6 — Analitik, Rekap Mingguan, Export CSV & Hardening

**Tujuan:** Menambahkan fitur insight lanjutan (Tahap 6 PRD) dan memastikan stabilitas jangka panjang di Supabase free tier.

### Checklist Task
- **Rekap Mingguan & Grafik:**
  - [ ] Komponen rekap mingguan (total pengeluaran per minggu dalam bulan berjalan + perbandingan rata-rata harian).
  - [ ] Grafik tren pengeluaran harian/bulanan dan distribusi per kategori (ringan, mobile-friendly, menggunakan warna semantik `DESIGN.md`).
- **Export CSV:**
  - [ ] Fitur export transaksi ke CSV berdasarkan filter rentang tanggal & tipe transaksi (UTF-8 dengan BOM agar rapi saat dibuka di Excel/Numbers).
- **Hardening & QA Akhir:**
  - [ ] Uji end-to-end di iPhone (PWA standalone, dark mode, Web Push, Scriptable widget, Shortcut "Catat").
  - [ ] Verifikasi trigger harian keep-alive Apps Script berjalan tanpa error.
  - [ ] Audit keamanan cepat: pastikan tidak ada `service_role` key bocor ke client bundle, semua tabel punya RLS, dan `npm run lint` + `npm run build` bersih.

### Definition of Done (DoD)
- Rekap mingguan, grafik, dan export CSV berfungsi akurat (tanpa memasukkan `transfer` sebagai pengeluaran).
- Aplikasi siap dipakai harian sebagai sistem manajemen keuangan pribadi utama.
