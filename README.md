# KasirKu API
Express, PostgreSQL, Sequelize, JWT, Swagger, chatbot (OpenRouter).

## Menjalankan
1. `npm install`
2. Salin `.env.example` ke `.env`, lalu isi
3. `npm run db:sync` lalu `npm run dev`
4. Buka `http://localhost:3000/api-docs`

## Fitur
Auth (register, login, refresh, logout), role admin/kasir, CRUDS kategori, produk, pelanggan, user, transaksi, API key, chatbot.

## Deploy
Pakai connection string **Transaction pooler** Supabase sebagai `DATABASE_URL`, jalankan `npm run db:sync` sekali dari laptop, lalu impor repo ke Vercel dan isi environment variable.

## ERD
```mermaid
erDiagram
  users ||--o{ refresh_tokens : punya
  users ||--o{ transactions : melayani
  customers |o--o{ transactions : membeli
  categories |o--o{ products : memuat
  transactions ||--o{ transaction_items : berisi
  products |o--o{ transaction_items : dijual
```

## Progress
- Minggu 1:
