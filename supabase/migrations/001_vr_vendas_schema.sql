-- VR Vendas - script principal para rodar no Supabase SQL Editor
-- Use este arquivo quando estiver configurando o projeto agora.
-- Ele cria as tabelas, colunas, índices, RLS, policies e triggers.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  cpf text,
  pix_type text default 'cpf',
  pix_key text,
  default_provider_id text default 'vrb',
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.machines (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null,
  owner_name text,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete cascade,
  date_at timestamptz not null default now(),
  client_id uuid references public.clients(id) on delete set null,
  client_name text,
  client_name_snapshot text,
  machine_id uuid references public.machines(id) on delete set null,
  machine_name_snapshot text,
  machine_owner_snapshot text,
  provider_id text not null default 'vrb',
  va_cents integer not null default 0 check (va_cents >= 0),
  vr_cents integer not null default 0 check (vr_cents >= 0),
  face_cents integer not null default 0 check (face_cents >= 0),
  sale_pct numeric(10,6) not null default 0.15,
  retention_pct numeric(10,6) not null default 0.036005,
  paid boolean not null default false,
  paid_at timestamptz,
  paid_amount_cents integer,
  paid_method text,
  paid_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Garante compatibilidade com bases antigas, caso alguma tabela já existisse incompleta.
alter table public.clients add column if not exists created_by uuid references auth.users(id) on delete cascade;
alter table public.clients add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.clients add column if not exists name text;
alter table public.clients add column if not exists phone text;
alter table public.clients add column if not exists cpf text;
alter table public.clients add column if not exists pix_type text default 'cpf';
alter table public.clients add column if not exists pix_key text;
alter table public.clients add column if not exists default_provider_id text default 'vrb';
alter table public.clients add column if not exists notes text;
alter table public.clients add column if not exists active boolean not null default true;
alter table public.clients add column if not exists created_at timestamptz not null default now();
alter table public.clients add column if not exists updated_at timestamptz not null default now();

alter table public.machines add column if not exists created_by uuid references auth.users(id) on delete cascade;
alter table public.machines add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.machines add column if not exists name text;
alter table public.machines add column if not exists owner_name text;
alter table public.machines add column if not exists notes text;
alter table public.machines add column if not exists active boolean not null default true;
alter table public.machines add column if not exists created_at timestamptz not null default now();
alter table public.machines add column if not exists updated_at timestamptz not null default now();

alter table public.sales add column if not exists created_by uuid references auth.users(id) on delete cascade;
alter table public.sales add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.sales add column if not exists date_at timestamptz not null default now();
alter table public.sales add column if not exists client_id uuid references public.clients(id) on delete set null;
alter table public.sales add column if not exists client_name text;
alter table public.sales add column if not exists client_name_snapshot text;
alter table public.sales add column if not exists machine_id uuid references public.machines(id) on delete set null;
alter table public.sales add column if not exists machine_name_snapshot text;
alter table public.sales add column if not exists machine_owner_snapshot text;
alter table public.sales add column if not exists provider_id text not null default 'vrb';
alter table public.sales add column if not exists va_cents integer not null default 0 check (va_cents >= 0);
alter table public.sales add column if not exists vr_cents integer not null default 0 check (vr_cents >= 0);
alter table public.sales add column if not exists face_cents integer not null default 0 check (face_cents >= 0);
alter table public.sales add column if not exists sale_pct numeric(10,6) not null default 0.15;
alter table public.sales add column if not exists retention_pct numeric(10,6) not null default 0.036005;
alter table public.sales add column if not exists paid boolean not null default false;
alter table public.sales add column if not exists paid_at timestamptz;
alter table public.sales add column if not exists paid_amount_cents integer;
alter table public.sales add column if not exists paid_method text;
alter table public.sales add column if not exists paid_notes text;
alter table public.sales add column if not exists created_at timestamptz not null default now();
alter table public.sales add column if not exists updated_at timestamptz not null default now();

-- Se a base já tinha dados antigos sem created_by e só existe um usuário no Auth,
-- associa esses registros a esse usuário para continuarem visíveis pela RLS.
do $$
declare
  v_user_count integer;
  v_user_id uuid;
begin
  select count(*) into v_user_count from auth.users;
  select id into v_user_id
  from auth.users
  order by created_at asc
  limit 1;

  if v_user_count = 1 and v_user_id is not null then
    update public.clients set created_by = v_user_id where created_by is null;
    update public.clients set owner_id = v_user_id where owner_id is null;
    update public.machines set created_by = v_user_id where created_by is null;
    update public.machines set owner_id = v_user_id where owner_id is null;
    update public.sales set created_by = v_user_id where created_by is null;
    update public.sales set owner_id = v_user_id where owner_id is null;
  end if;
end $$;

-- Sincroniza created_by e owner_id em bases que já tinham uma das duas colunas.
update public.clients set created_by = owner_id where created_by is null and owner_id is not null;
update public.clients set owner_id = created_by where owner_id is null and created_by is not null;
update public.machines set created_by = owner_id where created_by is null and owner_id is not null;
update public.machines set owner_id = created_by where owner_id is null and created_by is not null;
update public.sales set created_by = owner_id where created_by is null and owner_id is not null;
update public.sales set owner_id = created_by where owner_id is null and created_by is not null;

create index if not exists clients_created_by_idx on public.clients(created_by);
create index if not exists clients_owner_id_idx on public.clients(owner_id);
create index if not exists clients_created_by_name_idx on public.clients(created_by, lower(name));
create index if not exists clients_default_provider_idx on public.clients(default_provider_id);
create index if not exists machines_created_by_idx on public.machines(created_by);
create index if not exists machines_owner_id_idx on public.machines(owner_id);
create index if not exists sales_created_by_date_idx on public.sales(created_by, date_at desc);
create index if not exists sales_owner_id_date_idx on public.sales(owner_id, date_at desc);
create index if not exists sales_machine_id_idx on public.sales(machine_id);
create index if not exists sales_client_id_idx on public.sales(client_id);

create unique index if not exists clients_created_by_cpf_unique
on public.clients (created_by, cpf)
where cpf is not null and cpf <> '';

create unique index if not exists clients_created_by_phone_unique
on public.clients (created_by, phone)
where phone is not null and phone <> '';

alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.machines enable row level security;
alter table public.sales enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles for insert with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "clients_select_own" on public.clients;
drop policy if exists "clients_insert_own" on public.clients;
drop policy if exists "clients_update_own" on public.clients;
drop policy if exists "clients_delete_own" on public.clients;
create policy "clients_select_own" on public.clients for select using (created_by = auth.uid() or owner_id = auth.uid());
create policy "clients_insert_own" on public.clients for insert with check (created_by = auth.uid() or owner_id = auth.uid());
create policy "clients_update_own" on public.clients for update using (created_by = auth.uid() or owner_id = auth.uid()) with check (created_by = auth.uid() or owner_id = auth.uid());
create policy "clients_delete_own" on public.clients for delete using (created_by = auth.uid() or owner_id = auth.uid());

drop policy if exists "machines_select_own" on public.machines;
drop policy if exists "machines_insert_own" on public.machines;
drop policy if exists "machines_update_own" on public.machines;
drop policy if exists "machines_delete_own" on public.machines;
create policy "machines_select_own" on public.machines for select using (created_by = auth.uid() or owner_id = auth.uid());
create policy "machines_insert_own" on public.machines for insert with check (created_by = auth.uid() or owner_id = auth.uid());
create policy "machines_update_own" on public.machines for update using (created_by = auth.uid() or owner_id = auth.uid()) with check (created_by = auth.uid() or owner_id = auth.uid());
create policy "machines_delete_own" on public.machines for delete using (created_by = auth.uid() or owner_id = auth.uid());

drop policy if exists "sales_select_own" on public.sales;
drop policy if exists "sales_insert_own" on public.sales;
drop policy if exists "sales_update_own" on public.sales;
drop policy if exists "sales_delete_own" on public.sales;
create policy "sales_select_own" on public.sales for select using (created_by = auth.uid() or owner_id = auth.uid());
create policy "sales_insert_own" on public.sales for insert with check (created_by = auth.uid() or owner_id = auth.uid());
create policy "sales_update_own" on public.sales for update using (created_by = auth.uid() or owner_id = auth.uid()) with check (created_by = auth.uid() or owner_id = auth.uid());
create policy "sales_delete_own" on public.sales for delete using (created_by = auth.uid() or owner_id = auth.uid());

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists clients_set_updated_at on public.clients;
create trigger clients_set_updated_at before update on public.clients
for each row execute function public.set_updated_at();

drop trigger if exists machines_set_updated_at on public.machines;
create trigger machines_set_updated_at before update on public.machines
for each row execute function public.set_updated_at();

drop trigger if exists sales_set_updated_at on public.sales;
create trigger sales_set_updated_at before update on public.sales
for each row execute function public.set_updated_at();
