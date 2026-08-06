# MealRequest Pro — Sistem Request Makan Siang Harian

Aplikasi web untuk pencatatan, pengelolaan, pengarsipan, dan pelaporan kuota makan siang tim lapangan/proyek. Dibangun dengan **HTML5, Tailwind CSS, JavaScript (ES6+)**, dan **Supabase** sebagai backend.

## Fitur

- **Form Input Cepat** — Responsif (mobile & desktop) dengan validasi ketat dan auto-calculate total porsi.
- **Dashboard Request Makan Siang** — Filter tanggal (default: hari ini), ringkasan KPI, dan tabel data realtime.
- **Edit & Hapus** — Edit via modal, hapus dengan dialog konfirmasi.
- **Export Excel** — File `.xlsx` terstruktur via SheetJS.
- **Export PDF** — Laporan siap cetak dengan header & ringkasan via jsPDF + AutoTable.
- **Mobile Friendly** — Bottom navigation di perangkat mobile.

## Struktur File

```
├── index.html      # Antarmuka aplikasi (SPA)
├── config.js       # Konfigurasi Supabase (URL & anon key)
├── app.js          # Logika aplikasi (CRUD, filter, export)
└── README.md       # Panduan ini
```

## Setup

### 1. Buat Project Supabase

1. Daftar/login di [Supabase](https://supabase.com) dan buat project baru.
2. Masuk ke menu **SQL Editor** lalu jalankan script di bawah ini:

```sql
-- Create Table Definition
CREATE TABLE lunch_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    request_date DATE DEFAULT CURRENT_DATE NOT NULL,
    team_name VARCHAR(100) NOT NULL,
    supervisor VARCHAR(100),
    foreman VARCHAR(100),
    member_count INT NOT NULL CHECK (member_count > 0),
    work_area VARCHAR(100) NOT NULL,
    total_lunch INT NOT NULL CHECK (total_lunch > 0)
);

-- Jika tabel sudah pernah dibuat (versi lama), jalankan perintah ini agar kolom optional:
-- ALTER TABLE lunch_requests ALTER COLUMN supervisor DROP NOT NULL;
-- ALTER TABLE lunch_requests ALTER COLUMN foreman DROP NOT NULL;

-- Index for Fast Daily Query Filtering
CREATE INDEX idx_lunch_requests_date ON lunch_requests(request_date);

-- Enable Row Level Security (RLS)
ALTER TABLE lunch_requests ENABLE ROW LEVEL SECURITY;

-- Allow Public Read/Write Policy (For Simple Setup)
CREATE POLICY "Allow public access to lunch_requests"
ON lunch_requests
FOR ALL
USING (true)
WITH CHECK (true);
```

### 2. Konfigurasi Kredensial

Buka `config.js` dan isi kredensial dari **Project Settings -> API**:

```js
const CONFIG = {
    SUPABASE_URL: "https://xxxxxxxx.supabase.co",
    SUPABASE_ANON_KEY: "eyJhbGciOi..."
};
```

### 3. Jalankan Secara Lokal

Karena aplikasi memakai CDN, cukup buka `index.html` di browser, atau jalankan server lokal:

```bash
npx serve .
```

## Deploy ke GitHub Pages

1. Buat repository baru di GitHub (contoh: `lunch-request-app`).
2. Push semua file (`index.html`, `config.js`, `app.js`) ke branch `main`.
3. Buka repo -> **Settings** -> **Pages** -> pilih branch `main` folder `/root` -> **Save**.
4. Aplikasi dapat diakses dalam 1–2 menit.

> **Catatan Keamanan:** Kredensial `ANON_KEY` aman untuk dipublikasikan karena RLS hanya mengizinkan akses publik sederhana. Untuk produksi yang lebih ketat, tambahkan autentikasi dan kebijakan RLS berbasis user.

## Teknologi

| Bagian | Teknologi |
| :--- | :--- |
| Frontend | HTML5, Tailwind CSS, JavaScript ES6+ |
| BaaS / DB | Supabase (PostgreSQL + RLS) |
| Icons | FontAwesome |
| Export Excel | SheetJS (`xlsx`) |
| Export PDF | jsPDF + jspdf-autotable |
| Notifikasi | SweetAlert2 |
