# AGENT.md — Panduan Kerja AI Agent untuk Kasaku (`expense-track`)

Dokumen ini berisi aturan domain, arsitektur, desain, keamanan, dan konvensi engineering yang **wajib diikuti** oleh setiap AI coding agent saat mengembangkan repositori **Kasaku** (`expense-track`).

> **Catatan Penting:** Repositori ini juga memiliki [AGENTS.md](./AGENTS.md) yang dikelola otomatis oleh Next.js CLI. **Jangan menghapus atau menimpa blok auto-generated di `AGENTS.md`.** Baca dokumen ini bersama [PRD.md](./PRD.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [DESIGN.md](./DESIGN.md), dan [SPRINT_PLAN.md](./SPRINT_PLAN.md) sebelum melakukan perubahan signifikan.

---

## 1. Konteks Proyek

- **Produk:** Personal Money Management Web App (PWA) + integrasi iOS (Scriptable widget, Apple Shortcut, Web Push) tanpa Mac/Xcode.
- **Stack Aktif di Repo:**
  - **Frontend:** Next.js `16.5.3` (App Router, `cacheComponents: true`, `partialPrefetching: true`), React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`).
  - **Backend:** Supabase (PostgreSQL, Auth, RLS, Deno Edge Functions).
  - **Integrasi Eksternal:** Google Apps Script (`scripts/apps-script/`) dan Scriptable (`scripts/scriptable/`).
- **Aturan Next.js 16:** Sebelum menulis kode yang menggunakan API Next.js (routing, caching, `use cache`, metadata, route handlers, dll.), selalu cek dokumentasi lokal di `node_modules/next/dist/docs/` sesuai instruksi di `AGENTS.md`.

---

## 2. Aturan Domain & Data (Wajib Dipatuhi)

1. **Nominal Uang = Integer Rupiah:**
   - Seluruh nominal (`amount`, `daily_limit`, `budget`) **wajib disimpan sebagai integer Rupiah** (`BIGINT` di PostgreSQL, `number` bulat di TypeScript).
   - **Dilarang** menggunakan float/desimal untuk penyimpanan atau perhitungan uang.
   - Format tampilan UI: `Rp150.000` (pemisah ribuan titik, tanpa `,00`).
2. **Zona Waktu Default (`Asia/Jakarta` / WIB):**
   - Penentuan "hari ini" (batas harian) dan "bulan ini" (budget bulanan) harus dihitung berdasarkan zona waktu `Asia/Jakarta` (`UTC+7`), sementara penyimpanan di database tetap `TIMESTAMPTZ` (UTC).
3. **Pembedaan `transfer` vs `expense`:**
   - Transaksi bertipe `'transfer'` (top-up e-wallet, pindah saldo antar rekening sendiri) **tidak boleh** dimasukkan ke total pengeluaran harian, total pengeluaran bulanan, maupun perhitungan pemakaian budget.
4. **Idempotensi Email:**
   - Setiap transaksi dari email wajib menyimpan `email_id` yang **UNIQUE**. Pengiriman ulang email yang sama dari Apps Script harus mengembalikan sukses idempoten (`duplicate`) tanpa membuat baris baru.
5. **Fail-Safe Parsing:**
   - Email bank yang gagal di-parse **tidak boleh dibuang**. Simpan ke tabel `failed_emails` agar pengguna dapat meninjaunya di Halaman Koreksi (`/review`).
6. **Deduplikasi Notifikasi Web Push:**
   - Setiap ambang budget (80% per kategori/bulan, >100% per kategori/bulan, batas harian/hari) hanya boleh dikirim **1 kali per periode**. Catat dan cek `event_key` unik di `notification_logs` sebelum mengirim push.

---

## 3. Aturan Keamanan (Non-Negotiable)

1. **Row Level Security (RLS) Wajib di Semua Tabel:**
   - Setiap file migrasi SQL yang membuat tabel baru di `supabase/migrations/` **harus** menyertakan `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` dan policy berbasis `auth.uid() = user_id`.
2. **Isolasi `service_role` Key:**
   - `SUPABASE_SERVICE_ROLE_KEY` dan `VAPID_PRIVATE_KEY` **hanya** boleh digunakan di Supabase Edge Functions (atau environment server-only yang terisolasi).
   - **Dilarang keras** menggunakan atau menaruh `service_role` key di variabel `NEXT_PUBLIC_*`, kode client React, Google Apps Script, atau Scriptable.
3. **Token API Ter-Scope & Ter-Hash:**
   - Endpoint Edge Function (`ingest`, `summary`, `quick-add`) wajib memverifikasi token rahasia berdasarkan `scope` masing-masing.
   - Database hanya menyimpan `SHA-256` hash token (`api_tokens.token_hash`), bukan plaintext.
4. **Privasi Email & Perbankan:**
   - Google Apps Script hanya boleh mengambil email dari daftar whitelist pengirim bank, **bukan** seluruh inbox, dan wajib melewati email OTP.
   - Jangan pernah menyimpan atau mencatat (log) PIN, password bank, kode OTP, atau nomor kartu penuh.

---

## 4. Konvensi Kode & UI

- **Bahasa:**
  - Kode, nama variabel, nama tabel, komentar teknis, dan commit message: **Bahasa Inggris**.
  - Teks UI, label, dan pesan notifikasi Web Push: **Bahasa Indonesia** yang ringkas dan jelas (sesuai contoh di `PRD.md`).
- **Struktur Folder:** Ikuti struktur di `ARCHITECTURE.md` bagian 8 (`app/`, `components/`, `lib/`, `supabase/migrations/`, `supabase/functions/`, `scripts/`).
- **UI/UX & Design System ([DESIGN.md](./DESIGN.md)):**
  - Ikuti sistem desain **Kasaku** (*Editorial Slate & Cobalt*, *Tonal Layers*, *Soft Tactile*, *Compact Ledger*).
  - Gunakan font `Plus Jakarta Sans` (judul & nominal saldo), `Be Vietnam Pro` (label & daftar transaksi), dan `Source Code Pro` (timestamp & metadata teknis).
  - Semua angka mata uang dan persentase **wajib** menggunakan `tabular-nums`.
  - Ikuti terminologi konsisten dari `DESIGN.md`: *"Catat"*, *"Perlu dicek"*, *"Batas harian"*, *"Transfer"*; gunakan *sentence case* untuk judul/tombol dan *title case* hanya untuk nama merchant & kategori.
  - Mobile-first (`390px`, margin `16px`, safe-area padding untuk iPhone PWA standalone) dengan dukungan light & dark mode; hindari bayangan berat dan dependensi berat yang tidak perlu.
- **Parser Bank:**
  - Setiap bank/e-wallet memiliki file parser terpisah di `supabase/functions/_shared/parsers/<bank>.ts` yang mengimplementasikan interface `BankEmailParser`.
  - Setiap parser **wajib disertai unit test** menggunakan contoh email yang sudah dianonimkan (hapus nama asli, nomor rekening penuh, atau data pribadi).

---

## 5. Git Branching Workflow

Gunakan alur branch berikut untuk semua pengembangan fitur/sprint:
1. Buat branch fitur per sprint/task dari `staging` (mis. `feat/sprint-1-core-auth-crud`, `feat/sprint-2-dashboard-transactions`).
2. Push perubahan ke branch fitur terkait (jangan push langsung ke `main`).
3. Merge branch fitur ke `staging` untuk verifikasi/testing.
4. Setelah terverifikasi di `staging`, merge `staging` ke `main`.

---

## 6. Perintah Verifikasi & Standar Kualitas

Sebelum menyelesaikan tugas implementasi, jalankan verifikasi yang relevan:
- **Linting:** `npm run lint`
- **Build check:** `npm run build`
- **Type check:** `npx tsc --noEmit`
- **Unit test parser (saat mengerjakan Tahap 3+):** jalankan test Deno di `supabase/functions/` (mis. `deno test supabase/functions/_shared/parsers/`).

---

## 7. Panduan Eksekusi Bertahap

Ikuti urutan tahapan di `PRD.md` dan jangan melompati fondasi:
1. **Tahap 1 (Cek Email):** Kumpulkan sampel email bank & dokumentasikan pola pengirim/OTP/format.
2. **Tahap 2 (Inti):** Migrasi DB + RLS -> Auth -> CRUD transaksi & kategori -> Dashboard dasar.
3. **Tahap 3 (Otomatisasi):** Apps Script + keep-alive harian -> Edge Function `ingest` -> Parser per bank + unit test -> Halaman Koreksi (`/review`).
4. **Tahap 4 (Budget & Notifikasi):** CRUD budget & daily limit -> PWA Manifest & `sw.js` -> Web Push VAPID + deduplikasi.
5. **Tahap 5 (Widget & Quick Input):** Edge Function `summary` & `quick-add` -> Scriptable (Small & Medium) -> Panduan iOS Shortcut "Catat".
6. **Tahap 6 (Tambahan):** Rekap mingguan, grafik, dan export CSV.

Jika ada perubahan skema database, endpoint API, atau aturan domain saat implementasi, **perbarui `PRD.md` dan `ARCHITECTURE.md`** di perubahan yang sama agar dokumentasi selalu sinkron dengan kode.
