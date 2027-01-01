# Google Apps Script (Email Collector & Keep-Alive)

Folder ini akan berisi script Google Apps Script (Sprint 3) untuk:
1. Polling Gmail tiap 5 menit (hanya dari whitelist pengirim bank, skip email OTP, kirim ke Edge Function `ingest`).
2. Trigger harian keep-alive ke Edge Function `health` agar project Supabase free tier tidak di-pause.
