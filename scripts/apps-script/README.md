# Google Apps Script — Email Collector & Keep-Alive

Script di [Code.gs](./Code.gs) berjalan di akun Google pribadi kamu untuk:
1. **Polling Gmail tiap 5 menit** (`pollBankEmails`) — hanya membaca email dari daftar `BANK_SENDERS`, melewati email OTP, mengirim ke `POST /functions/v1/ingest`, lalu memberi label `expense-processed`.
2. **Keep-Alive Harian** (`keepAliveSupabase`) — memanggil `GET /functions/v1/health` 1x sehari agar project Supabase gratis tidak di-pause setelah 7 hari tidak aktif.

## Cara Setup

1. Deploy Edge Functions ke Supabase:
   ```bash
   supabase functions deploy ingest --no-verify-jwt
   supabase functions deploy health --no-verify-jwt
   ```
   *(Validasi keamanan dilakukan langsung lewat token rahasia `api_tokens` dengan scope `ingest`).*
2. Buat token scope **`ingest`** di Kasaku (`/settings/tokens`) dan salin token-nya.
3. Buka [script.google.com](https://script.google.com) -> **New project** -> tempel isi [Code.gs](./Code.gs).
4. Sesuaikan daftar `BANK_SENDERS` dengan alamat pengirim email bank/e-wallet yang kamu pakai.
5. Buka **Project Settings -> Script Properties**, tambahkan:
   - `KASAKU_SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - `KASAKU_INGEST_TOKEN` = `<token ingest dari Kasaku>`
6. Jalankan fungsi `keepAliveSupabase` sekali secara manual untuk memberi izin akses Gmail & UrlFetch.
7. Buka menu **Triggers** (ikon jam) lalu buat 2 trigger:
   - `pollBankEmails` -> Time-driven -> Minutes timer -> **Every 5 minutes**
   - `keepAliveSupabase` -> Time-driven -> Day timer -> **Every day (7am – 8am)**
