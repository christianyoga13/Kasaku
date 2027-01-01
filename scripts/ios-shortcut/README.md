# Apple Shortcut "Catat" — Input Cepat di iPhone

Shortcut ini memungkinkan pencatatan transaksi tunai, QRIS tanpa email, maupun **pemasukan** (yang tidak mengirim email bank) dalam **< 10 detik** dari **Action Button**, **Back Tap**, atau **Lock Screen**.

## Prasyarat
1. Deploy Edge Function `quick-add`:
   ```bash
   supabase functions deploy quick-add --no-verify-jwt
   ```
2. Buat token API baru di Kasaku (`/settings/tokens`) dengan scope **`quick_add`** dan salin token-nya.

## Langkah Membuat Shortcut "Catat" di iPhone

Buka aplikasi **Shortcuts** -> tekan **+** -> beri nama **`Catat`**, lalu susun 6 aksi berikut:

1. **Ask for Input**
   - Type: `Number`
   - Prompt: `Nominal (Rp)?`
2. **Choose from Menu**
   - Prompt: `Jenis transaksi`
   - Menu items: `Pengeluaran`, `Pemasukan`, `Transfer`
   - Di bawah setiap cabang, tambahkan **Text** (`expense`, `income`, atau `transfer`), lalu di luar menu simpan ke variabel `TxType`.
3. **Ask for Input**
   - Type: `Text`
   - Prompt: `Kategori (contoh: Makan, Transport, Gaji — kosongkan jika Transfer)`
4. **Ask for Input**
   - Type: `Text`
   - Prompt: `Merchant / keterangan singkat`
5. **Get Contents of URL**
   - URL: `https://<project-ref>.supabase.co/functions/v1/quick-add`
   - Method: `POST`
   - Headers:
     - `Authorization`: `Bearer <TOKEN_QUICK_ADD_KAMU>`
     - `Content-Type`: `application/json`
   - Request Body (`JSON`):
     - `type`: `TxType`
     - `amount`: hasil aksi #1
     - `category_name`: hasil aksi #3
     - `merchant`: hasil aksi #4
6. **Show Notification**
   - Title: `Kasaku`
   - Body: `Transaksi tercatat!`

## Pasang di Akses Cepat iPhone
- **Action Button (iPhone 15 Pro+):** Settings -> Action Button -> Shortcut -> pilih **`Catat`**.
- **Back Tap (semua iPhone):** Settings -> Accessibility -> Touch -> Back Tap -> Double/Triple Tap -> pilih **`Catat`**.
- **Lock Screen:** Tekan lama Lock Screen -> Customize -> tambah widget Shortcuts -> pilih **`Catat`**.
