# Supabase Database Migrations

Folder ini berisi file migrasi SQL berurutan (mis. `0001_core_tables.sql`, `0002_ingest_and_tokens.sql`, `0003_budgets_and_push.sql`).

**Aturan Wajib:**
- Setiap tabel baru wajib mengaktifkan Row Level Security (`ENABLE ROW LEVEL SECURITY`) beserta policy `auth.uid() = user_id`.
- Semua nominal uang wajib bertipe `BIGINT` (integer Rupiah).
