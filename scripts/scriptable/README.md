# Scriptable iOS Widget — Kasaku

Widget Home Screen (**Small** & **Medium**) dan Lock Screen iOS menggunakan aplikasi gratis **Scriptable** dari App Store, tanpa Mac atau Xcode.

## Cara Setup di iPhone

1. Deploy Edge Function `summary`:
   ```bash
   supabase functions deploy summary --no-verify-jwt
   ```
2. Di Kasaku (`/settings/tokens`), buat token baru dengan scope **`summary`** lalu salin token-nya.
3. Install **Scriptable** dari App Store.
4. Buat script baru bernama **`Kasaku`**, lalu tempel seluruh isi [kasaku-widget.js](./kasaku-widget.js).
5. Tekan tombol **Play (▶)** sekali di dalam Scriptable:
   - Masukkan **Supabase Project URL** (`https://<project-ref>.supabase.co`).
   - Masukkan **Token summary** (`ksk_...`).
   - Kredensial disimpan aman di **iOS Keychain** (tidak tertulis di kode script).
6. Kembali ke Home Screen / Lock Screen iPhone -> tekan lama -> **+ (Tambah Widget)** -> pilih **Scriptable** (ukuran **Small** atau **Medium**) -> tekan lama widget -> **Edit Widget** -> pilih Script **`Kasaku`**.

> **Catatan:** Jadwal refresh widget diatur oleh iOS (biasanya tiap 15–60 menit), sehingga angka tidak selalu real-time per detik.
