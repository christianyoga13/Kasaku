# System Architecture Document — App Money Management (Web + iOS)

- **Nama Proyek:** `expense-track`
- **Tanggal:** 1 Januari 2027
- **Versi:** 1.0
- **Dokumen Terkait:** [PRD.md](./PRD.md) · [AGENT.md](./AGENT.md)

---

## 1. Ikhtisar Arsitektur

Sistem dirancang dengan pendekatan **Serverless, PWA-first, dan Zero-Mac iOS Integration**:
- **Frontend / PWA:** Next.js 16 (App Router) berfungsi sebagai antarmuka utama (desktop & iPhone via *Add to Home Screen*) sekaligus pengelola Service Worker untuk Web Push.
- **Backend & Data:** Supabase (PostgreSQL + Auth + Row Level Security + Deno Edge Functions) sebagai satu-satunya sumber kebenaran (*single source of truth*).
- **Email Collector:** Google Apps Script berjalan di akun Google pribadi pengguna untuk mengambil email transaksi bank secara berkala (tiap 5 menit) dan menjaga Supabase tetap aktif (trigger harian).
- **Integrasi iOS Tanpa Xcode:** Scriptable untuk widget Home/Lock Screen dan Apple Shortcuts untuk input cepat transaksi tunai/QRIS.

### 1.1 Diagram Arsitektur High-Level

```mermaid
flowchart LR
    Bank["Bank / E-Wallet"] -->|Email Transaksi| Gmail["Gmail Inbox"]
    Gmail -->|Polling 5 Menit (Whitelist Sender, Skip OTP)| GAS["Google Apps Script"]
    GAS -->|POST /ingest (Bearer Token)| EF_Ingest["Supabase Edge Function: ingest"]
    GAS -->|Trigger Harian Keep-Alive| EF_Health["Supabase Edge Function: health"]

    Shortcut["iOS Shortcut 'Catat'"] -->|POST /quick-add (Bearer Token)| EF_Quick["Supabase Edge Function: quick-add"]

    EF_Ingest -->|Service Role| DB[("Supabase PostgreSQL + RLS")]
    EF_Quick -->|Service Role| DB
    EF_Health -->|Ping DB| DB

    EF_Ingest -->|Cek Ambang Budget| PushSvc["Web Push Service (APNs / FCM)"]
    EF_Quick -->|Cek Ambang Budget| PushSvc
    PushSvc -->|Push Notification| PWA["Next.js PWA (iPhone Home Screen & Desktop)"]

    PWA -->|Anon Key + Auth JWT (RLS)| DB
    Scriptable["iOS Widget (Scriptable)"] -->|GET /summary (Bearer Token)| EF_Summary["Supabase Edge Function: summary"]
    EF_Summary -->|Service Role| DB
```

### 1.2 Sequence Diagram: Alur Ingest Email & Notifikasi Budget

```mermaid
sequenceDiagram
    participant GAS as Google Apps Script
    participant Ingest as Edge Function: ingest
    participant DB as Supabase Postgres
    participant Push as Web Push (VAPID)
    participant iPhone as iPhone PWA (SW)

    GAS->>Ingest: POST /ingest { email_id, from, subject, body, received_at }
    Ingest->>DB: Validasi hash token (scope: ingest)
    Ingest->>DB: Cek apakah email_id sudah ada di transactions / failed_emails
    alt Sudah pernah diproses
        Ingest-->>GAS: 200 OK { status: "duplicate" }
    else Email baru
        Ingest->>Ingest: Filter OTP & pilih BankEmailParser yang cocok
        alt Parse berhasil
            Ingest->>DB: Cari aturan merchant_rules untuk tebak category_id
            Ingest->>DB: INSERT INTO transactions (ON CONFLICT email_id DO NOTHING)
            Ingest->>DB: Hitung total kategori bulan ini & total harian (WIB)
            Ingest->>DB: Cek notification_logs (deduplikasi periode)
            opt Ambang tercapai (80%, >100%, daily limit, atau income)
                Ingest->>DB: Ambil push_subscriptions aktif
                Ingest->>Push: Kirim payload notifikasi terenkripsi (VAPID)
                Push->>iPhone: Tampilkan notifikasi via Service Worker
                Ingest->>DB: INSERT INTO notification_logs
            end
            Ingest-->>GAS: 201 Created { status: "recorded", transaction_id }
        else Parse gagal
            Ingest->>DB: INSERT INTO failed_emails (status: "pending")
            Ingest-->>GAS: 202 Accepted { status: "needs_review" }
        end
    end
```

---

## 2. Tech Stack

| Lapisan | Teknologi | Catatan Implementasi |
| --- | --- | --- |
| **Web / PWA** | Next.js `16.5.3`, React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3` | Menggunakan App Router, `cacheComponents: true`, `partialPrefetching: true`, Web App Manifest, dan Service Worker (`public/sw.js`). |
| **Database & Auth** | Supabase (PostgreSQL + Supabase Auth) | Free tier (500 MB DB). RLS aktif di semua tabel. |
| **Server Logic** | Supabase Edge Functions (Deno / TypeScript) | Menangani `ingest`, `summary`, `quick-add`, dan `health`. Memegang `SUPABASE_SERVICE_ROLE_KEY` & VAPID private key. |
| **Email Collector** | Google Apps Script | Time-driven trigger tiap 5 menit (ingest) + 1x sehari (keep-alive). |
| **iOS Widget** | Scriptable (JavaScript) | Ukuran Small & Medium; token disimpan di `Keychain`. |
| **iOS Quick Input** | Apple Shortcuts | Memanggil `POST /quick-add` via `Get Contents of URL`. |
| **Notifikasi** | Web Push API (VAPID) | Berjalan di iOS Safari PWA (wajib *Add to Home Screen* di iOS 16.4+). |

---

## 3. Desain Database (PostgreSQL / Supabase)

Semua nominal uang disimpan sebagai **`BIGINT` (integer Rupiah)** tanpa desimal untuk menghindari kesalahan pembulatan floating-point. Semua timestamp disimpan dalam **`TIMESTAMPTZ` (UTC)**, dan konversi batas hari/bulan dilakukan di zona waktu **`Asia/Jakarta` (WIB)**.

### 3.1 Entity Relationship Diagram

```mermaid
erDiagram
    categories ||--o{ transactions : "categorizes"
    categories ||--o{ merchant_rules : "maps_to"
    categories ||--o{ budgets : "has_monthly_budget"
    failed_emails ||--o| transactions : "resolved_to"

    categories {
        uuid id PK
        uuid user_id FK
        text name
        text type
        text icon
        text color
        boolean is_archived
        timestamptz created_at
    }

    merchant_rules {
        uuid id PK
        uuid user_id FK
        text pattern
        text match_type
        uuid category_id FK
        text force_tx_type
        int priority
        timestamptz created_at
    }

    transactions {
        uuid id PK
        uuid user_id FK
        text type
        bigint amount
        uuid category_id FK
        text merchant
        text note
        text source
        text status
        timestamptz occurred_at
        text email_id UK
        uuid failed_email_id FK
        text bank_name
        timestamptz created_at
        timestamptz updated_at
    }

    failed_emails {
        uuid id PK
        uuid user_id FK
        text email_id UK
        text sender
        text subject
        text body_snippet
        text error_reason
        text status
        timestamptz received_at
        timestamptz created_at
    }

    budgets {
        uuid id PK
        uuid user_id FK
        uuid category_id FK
        text period_month
        bigint amount
        text budget_type
        timestamptz created_at
        timestamptz updated_at
    }

    notification_logs {
        uuid id PK
        uuid user_id FK
        text event_key UK
        text event_type
        text message
        timestamptz sent_at
    }

    api_tokens {
        uuid id PK
        uuid user_id FK
        text name
        text token_hash UK
        text scope
        timestamptz last_used_at
        timestamptz revoked_at
        timestamptz created_at
    }

    push_subscriptions {
        uuid id PK
        uuid user_id FK
        text endpoint UK
        text p256dh
        text auth
        text user_agent
        boolean is_active
        timestamptz created_at
    }
```

### 3.2 Detail Tabel & Aturan Penting

1. **`categories`**
   - `type`: `'expense' | 'income'` (default tipe kategori).
   - Unique constraint: `(user_id, lower(name))`.
2. **`merchant_rules`**
   - Digunakan untuk menebak `category_id` (dan opsional `force_tx_type`, misalnya otomatis menandai merchant top-up GoPay/OVO sebagai `'transfer'`).
   - `match_type`: `'contains' | 'regex'`. Dievaluasi berdasarkan urutan `priority ASC`.
3. **`transactions`**
   - `type`: `'expense' | 'income' | 'transfer'` (`CHECK` constraint).
   - `amount`: `BIGINT CHECK (amount > 0)` (integer Rupiah).
   - `source`: `'email' | 'manual' | 'shortcut'`.
   - `status`: `'confirmed' | 'needs_review'`.
   - `email_id`: `TEXT UNIQUE` (nullable untuk transaksi manual/shortcut, wajib unik untuk transaksi email agar idempoten).
   - Indeks utama: `(user_id, occurred_at DESC)`, `(user_id, type, occurred_at)`, `(user_id, status)`.
4. **`failed_emails`**
   - Menyimpan email yang gagal di-parse agar dapat ditinjau di Halaman Koreksi.
   - `email_id`: `TEXT UNIQUE`.
   - `status`: `'pending' | 'resolved' | 'ignored'`.
   - `body_snippet`: dibatasi (mis. maks 4.000 karakter) agar tidak memboroskan kuota 500 MB Supabase.
5. **`budgets`**
   - `budget_type`: `'category_monthly' | 'daily_limit'`.
   - Untuk `'category_monthly'`: `category_id IS NOT NULL` dan `period_month` berformat `'YYYY-MM'` (mis. `'2027-01'`).
   - Untuk `'daily_limit'`: `category_id IS NULL` dan `period_month` bisa `'YYYY-MM'` atau `'default'`.
   - Unique partial indexes untuk mencegah duplikasi budget pada periode & kategori yang sama.
6. **`notification_logs`**
   - Menjamin setiap ambang hanya dikirim **sekali per periode**.
   - Format `event_key` (unik per `user_id`):
     - Budget 80%: `budget_80:<YYYY-MM>:<category_id>`
     - Budget terlewati: `budget_100:<YYYY-MM>:<category_id>`
     - Batas harian: `daily_limit:<YYYY-MM-DD>`
     - Pemasukan masuk: `income:<transaction_id>`
7. **`api_tokens`**
   - Menyimpan hash `SHA-256` dari token rahasia (`token_hash`), **bukan** plaintext.
   - `scope`: `'ingest' | 'summary' | 'quick_add'`.
   - Token hanya ditampilkan 1 kali saat dibuat di UI.
8. **`push_subscriptions`**
   - Menyimpan data langganan Web Push per perangkat/browser (`endpoint`, `p256dh`, `auth`).
   - Jika Web Push mengembalikan status `404` atau `410 Gone`, subscription ditandai `is_active = false`.

---

## 4. Desain API & Edge Functions

### 4.1 Akses Data dari Web App (Next.js)
- Input manual, edit transaksi, halaman koreksi, manajemen kategori/budget, dan dashboard mengakses PostgreSQL **langsung melalui Supabase Client** (menggunakan `NEXT_PUBLIC_SUPABASE_ANON_KEY` + session JWT Supabase Auth) yang dilindungi penuh oleh **RLS**.
- Operasi sensitif yang memerlukan hashing token atau pengiriman test push dapat melalui Next.js Route Handlers (server-side) atau Edge Functions.

### 4.2 Supabase Edge Functions

Semua Edge Function berikut memverifikasi header `Authorization: Bearer <token>` dengan mencocokkan `SHA-256(token)` terhadap tabel `api_tokens` dengan `scope` yang sesuai dan `revoked_at IS NULL`.

#### A. `POST /functions/v1/ingest` (Scope: `ingest`)
Dipanggil oleh Google Apps Script setiap kali ditemukan email transaksi baru.
- **Request Body:**
  ```json
  {
    "email_id": "18f3a9c2b1e0...",
    "sender": "noreply@bca.co.id",
    "subject": "Notifikasi Transaksi QRIS",
    "body": "Transaksi berhasil sebesar Rp45.000 di KOPI KENANGAN...",
    "received_at": "2027-01-01T05:30:00Z"
  }
  ```
- **Proses:**
  1. Validasi payload & autentikasi token (`scope = 'ingest'`).
  2. Cek idempotensi `email_id` di `transactions` dan `failed_emails`.
  3. Filter keamanan ulang: abaikan jika terdeteksi email OTP.
  4. Jalankan registry `BankEmailParser`.
  5. Jika berhasil: jalankan `merchant_rules` -> simpan ke `transactions` -> jalankan `BudgetNotificationService`.
  6. Jika gagal: simpan ke `failed_emails` (`status = 'pending'`).
- **Response:** `201 Created` (`recorded`), `200 OK` (`duplicate` / `ignored_otp`), atau `202 Accepted` (`needs_review`).

#### B. `GET /functions/v1/summary` (Scope: `summary`)
Dipanggil oleh Widget Scriptable di iOS.
- **Query Params (opsional):** `?tz=Asia/Jakarta` (default `Asia/Jakarta`).
- **Response (`200 OK`):**
  ```json
  {
    "period_month": "2027-01",
    "today_date": "2027-01-01",
    "today_expense": 85000,
    "daily_limit": 150000,
    "monthly_income": 12000000,
    "monthly_expense": 2450000,
    "monthly_budget_total": 5000000,
    "monthly_budget_remaining": 2550000,
    "needs_review_count": 1,
    "updated_at": "2027-01-01T13:20:00Z"
  }
  ```

#### C. `POST /functions/v1/quick-add` (Scope: `quick_add`)
Dipanggil oleh Apple Shortcut **"Catat"** untuk transaksi tunai/QRIS tanpa email.
- **Request Body:**
  ```json
  {
    "type": "expense",
    "amount": 25000,
    "category_name": "Makan",
    "merchant": "Warteg Bahari",
    "note": "Makan siang tunai",
    "occurred_at": "2027-01-01T05:15:00Z"
  }
  ```
- **Proses:** Resolusi `category_name` (case-insensitive, fallback ke `Lainnya`), simpan transaksi dengan `source = 'shortcut'`, jalankan `BudgetNotificationService`.

#### D. `GET /functions/v1/health` (Scope: `ingest` atau publik ringan)
Dipanggil 1x sehari oleh trigger harian Google Apps Script untuk melakukan query ringan (`SELECT 1`) ke database agar project Supabase free tier tidak di-pause karena inaktif 7 hari.

---

## 5. Arsitektur Email Parser (Modular)

Parser ditempatkan di `supabase/functions/_shared/parsers/` dengan pola Strategy/Registry agar mudah ditambah dan dirawat saat format email bank berubah.

```ts
export interface RawEmailPayload {
  email_id: string;
  sender: string;
  subject: string;
  body: string;
  received_at: string;
}

export interface ParsedTransaction {
  type: "expense" | "income" | "transfer";
  amount: number; // integer Rupiah
  merchant: string;
  bank_name: string;
  occurred_at: string; // ISO-8601
  confidence: "high" | "low";
}

export interface BankEmailParser {
  readonly id: string;
  readonly bankName: string;
  canParse(email: RawEmailPayload): boolean;
  parse(email: RawEmailPayload): ParsedTransaction | null;
}
```

### Aturan Parser & Filtering
1. **Filter di Apps Script (Layer 1):**
   - Query Gmail hanya menggunakan whitelist alamat pengirim bank (contoh: `from:(bca@bca.co.id OR noreply@mandiri.co.id ...) -label:expense-processed`).
   - Lewati email yang subject/body-nya mengandung kata kunci OTP (`OTP`, `kode verifikasi`, `one-time password`, `jangan berikan kode`).
   - Setelah sukses dikirim ke `ingest`, beri label Gmail `expense-processed` agar tidak dikirim ulang.
2. **Normalisasi Nominal:** Parsing format Indonesia (`Rp 150.000,00`, `IDR 150,000`, `Rp150.000`) menjadi integer `150000`.
3. **Deteksi Transfer / Top-Up:** Jika subject/body cocok dengan pola top-up e-wallet atau transfer ke rekening sendiri, tandai `type = 'transfer'` (atau `status = 'needs_review'` jika `confidence = 'low'`).
4. **Fail-Safe:** Jika parser melempar error atau mengembalikan `null`, simpan ke `failed_emails` — jangan pernah membuang data transaksi secara diam-diam.

---

## 6. Arsitektur PWA & Web Push (Khusus iOS)

1. **Web App Manifest (`app/manifest.ts`):**
   - `display: "standalone"`, `start_url: "/"`, ikon 192x192 & 512x512, `apple-touch-icon`.
2. **Service Worker (`public/sw.js`):**
   - Mendengarkan event `push` -> menampilkan notifikasi dengan `self.registration.showNotification(title, options)`.
   - Mendengarkan event `notificationclick` -> membuka/memfokuskan PWA pada URL relevan (mis. `/dashboard` atau `/transactions`).
3. **Alur Registrasi di iOS:**
   - Di browser Safari iOS biasa (non-standalone), Web Push API tidak tersedia. UI harus mendeteksi `window.matchMedia('(display-mode: standalone)').matches` dan menampilkan instruksi *Share -> Add to Home Screen* sebelum tombol "Aktifkan Notifikasi" ditekan.
4. **Kunci VAPID:**
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` di frontend untuk `pushManager.subscribe()`.
   - `VAPID_PRIVATE_KEY` & `VAPID_SUBJECT` hanya disimpan di Supabase Edge Function secrets.

---

## 7. Arsitektur Keamanan

| Aspek | Implementasi |
| --- | --- |
| **Database Access Control** | **Row Level Security (RLS)** aktif di 100% tabel dengan policy `auth.uid() = user_id`. |
| **Secret Isolation** | `SUPABASE_SERVICE_ROLE_KEY` dan `VAPID_PRIVATE_KEY` hanya ada di environment Supabase Edge Functions. Tidak pernah masuk bundle Next.js, Apps Script, atau Scriptable. |
| **API Token Security** | Token di-generate minimal 32 byte acak, disimpan sebagai `SHA-256` hash di `api_tokens`, dipisah berdasarkan `scope` (`ingest`, `summary`, `quick_add`), dan dapat di-revoke kapan saja. |
| **Client Secret Storage** | Apps Script menyimpan token di `PropertiesService.getScriptProperties()`. Scriptable menyimpan token di `Keychain.set(...)`. |
| **Data Minimization** | Apps Script hanya mengambil email dari whitelist pengirim bank & melewati OTP. Tidak pernah menyimpan PIN, password, nomor kartu penuh, atau CVV. |

---

## 8. Struktur Direktori Proyek

```text
expense-track/
├── app/                          # Next.js 16 App Router (Web / PWA)
│   ├── manifest.ts               # Web App Manifest (PWA)
│   ├── layout.tsx                # Root layout + metadata iOS PWA
│   ├── page.tsx                  # Redirect / Dashboard entry
│   ├── (auth)/login/             # Halaman login Supabase Auth
│   ├── dashboard/                # Dashboard saldo, budget, transaksi terakhir
│   ├── transactions/             # Daftar, filter, form input & edit manual
│   ├── review/                   # Halaman koreksi & email gagal parse
│   ├── budgets/                  # Pengaturan budget bulanan & batas harian
│   └── settings/                 # Web Push, API tokens, kategori, merchant rules
├── components/                   # Komponen UI reusable (React 19 + Tailwind v4)
├── lib/
│   ├── supabase/                 # Client & server Supabase helpers
│   ├── format.ts                 # Format Rupiah & tanggal WIB (Asia/Jakarta)
│   └── push.ts                   # Helper registrasi Service Worker & Web Push
├── public/
│   ├── sw.js                     # Service Worker untuk Web Push
│   └── icons/                    # Ikon PWA & apple-touch-icon
├── supabase/
│   ├── migrations/               # SQL migrations (schema + RLS policies)
│   └── functions/
│       ├── _shared/
│       │   ├── auth.ts           # Validasi API token & scope
│       │   ├── budget-check.ts   # Evaluasi ambang & pengiriman Web Push
│       │   ├── push.ts           # Web Push VAPID sender
│       │   └── parsers/          # Modular bank email parsers + unit tests
│       ├── ingest/index.ts       # Edge Function: terima email dari Apps Script
│       ├── summary/index.ts      # Edge Function: ringkasan untuk Scriptable
│       ├── quick-add/index.ts    # Edge Function: input cepat iOS Shortcut
│       └── health/index.ts       # Edge Function: keep-alive harian
├── scripts/
│   ├── apps-script/              # Kode Google Apps Script (ingest + keep-alive)
│   └── scriptable/               # Kode widget iOS Scriptable (small & medium)
├── PRD.md
├── ARCHITECTURE.md
├── AGENT.md
└── AGENTS.md                     # Auto-managed oleh Next.js CLI (jangan dihapus)
```

---

## 9. Operasional & Batasan Free Tier

1. **Supabase Free Tier (500 MB DB, pause 7 hari inaktif):**
   - Trigger harian Apps Script memanggil `GET /functions/v1/health` untuk menjaga project tetap aktif.
   - `failed_emails.body_snippet` dipotong maksimal 4.000 karakter dan data yang sudah `resolved`/`ignored` lebih dari 90 hari dapat dibersihkan secara berkala.
2. **Google Apps Script Quotas:**
   - Polling tiap 5 menit (~288 eksekusi/hari) jauh di bawah batas kuota harian Google Apps Script (total runtime 90 menit/hari untuk akun consumer).
   - Batasi batch maksimal 20 email per eksekusi untuk menghindari timeout.
3. **Observabilitas:**
   - Log eksekusi Edge Function dipantau lewat Supabase Dashboard Logs.
   - Kegagalan parsing langsung terlihat oleh pengguna lewat badge di menu **Koreksi** (`needs_review_count`).
