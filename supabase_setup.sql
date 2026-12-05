-- ==========================================================
-- SKRIP DATABASE CATATUTANG UNTUK SUPABASE
-- Cara pakai: Salin semua isi file ini, tempel ke menu
-- "SQL Editor" di dashboard Supabase Anda, lalu klik "Run".
-- ==========================================================

-- 1. Tabel Pelanggan (customers)
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  created_at timestamptz not null default now()
);

-- 2. Tabel Transaksi Utang & Pembayaran (transactions)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  type text not null check (type in ('debt', 'payment')),
  amount bigint not null check (amount > 0),
  note text,
  created_at timestamptz not null default now()
);

-- 3. Indeks agar pencarian dan riwayat cepat
create index if not exists idx_customers_user_id on public.customers(user_id);
create index if not exists idx_transactions_user_id on public.transactions(user_id);
create index if not exists idx_transactions_customer_id on public.transactions(customer_id);

-- 4. Aktifkan Keamanan Data (Row Level Security / RLS)
alter table public.customers enable row level security;
alter table public.transactions enable row level security;

-- 5. Aturan Keamanan: Pemilik warung hanya bisa akses datanya sendiri
create policy "Pemilik lihat pelanggan sendiri"
  on public.customers for select
  using (auth.uid() = user_id);

create policy "Pemilik tambah pelanggan sendiri"
  on public.customers for insert
  with check (auth.uid() = user_id);

create policy "Pemilik ubah pelanggan sendiri"
  on public.customers for update
  using (auth.uid() = user_id);

create policy "Pemilik hapus pelanggan sendiri"
  on public.customers for delete
  using (auth.uid() = user_id);

create policy "Pemilik lihat transaksi sendiri"
  on public.transactions for select
  using (auth.uid() = user_id);

create policy "Pemilik tambah transaksi sendiri"
  on public.transactions for insert
  with check (auth.uid() = user_id);

create policy "Pemilik ubah transaksi sendiri"
  on public.transactions for update
  using (auth.uid() = user_id);

create policy "Pemilik hapus transaksi sendiri"
  on public.transactions for delete
  using (auth.uid() = user_id);
