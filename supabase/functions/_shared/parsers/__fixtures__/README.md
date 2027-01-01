# Email Bank Fixtures (Tahap 1 — Audit Email)

Folder ini menyimpan contoh email transaksi bank dan e-wallet yang sudah **dianonimkan** untuk dipakai sebagai *unit test fixtures* parser di Tahap 3.

## Aturan Privasi (Wajib)
Sebelum menyimpan sampel email ke folder ini, **hapus atau ganti** seluruh data pribadi:
- Nama lengkap -> `PENGGUNA CONTOH`
- Nomor rekening / kartu / HP -> `XXXX1234`
- Kode referensi / ID transaksi asli -> `REF-EXAMPLE-001`
- **Jangan pernah** memasukkan email OTP ke sini (cukup catat pola kata kunci OTP-nya).

## Checklist Audit Email (Tahap 1)

Catat bank & e-wallet yang dipakai di tabel berikut:

| Bank / E-Wallet | Alamat Pengirim Email | Mengirim Email Transaksi? | Jenis Transaksi di Email | Catatan / Pola OTP |
| --- | --- | --- | --- | --- |
| Contoh: BCA | `bca@bca.co.id` | Ya / Tidak | Debit, QRIS, Transfer | Skip jika mengandung `OTP` |
| ... | ... | ... | ... | ... |

## Format File Fixture

Simpan per bank dengan nama `<bank>-<kasus>.json`, misalnya `bca-qris-expense.json`:

```json
{
  "email_id": "fixture-bca-001",
  "sender": "bca@bca.co.id",
  "subject": "Notifikasi Transaksi QRIS",
  "body": "Transaksi QRIS sebesar Rp45.000 di KOPI KENANGAN berhasil pada 01/01/2027 14:20 WIB.",
  "received_at": "2027-01-01T07:20:00Z"
}
```
