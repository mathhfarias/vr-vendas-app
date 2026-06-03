-- VR Vendas - correção segura para bases antigas
-- ATENÇÃO:
-- Este arquivo é opcional. Ele só deve ser usado quando as tabelas clients/machines/sales JÁ existem.
-- Se sua base ainda não tem essas tabelas, rode primeiro o 001_vr_vendas_schema.sql.
-- Esta versão não quebra caso alguma tabela ainda não exista.

do $$
begin
  if to_regclass('public.clients') is not null then
    alter table public.clients add column if not exists created_by uuid references auth.users(id) on delete cascade;
    alter table public.clients add column if not exists owner_id uuid references auth.users(id) on delete cascade;
    alter table public.clients add column if not exists default_provider_id text default 'vrb';
    alter table public.clients add column if not exists updated_at timestamptz not null default now();
  end if;

  if to_regclass('public.machines') is not null then
    alter table public.machines add column if not exists created_by uuid references auth.users(id) on delete cascade;
    alter table public.machines add column if not exists owner_id uuid references auth.users(id) on delete cascade;
    alter table public.machines add column if not exists updated_at timestamptz not null default now();
  end if;

  if to_regclass('public.sales') is not null then
    alter table public.sales add column if not exists created_by uuid references auth.users(id) on delete cascade;
    alter table public.sales add column if not exists owner_id uuid references auth.users(id) on delete cascade;
    alter table public.sales add column if not exists updated_at timestamptz not null default now();
  end if;
end $$;

-- Se só existir um usuário no Auth, vincula registros antigos sem dono a esse usuário.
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
    if to_regclass('public.clients') is not null then
      update public.clients set created_by = v_user_id where created_by is null;
      update public.clients set owner_id = v_user_id where owner_id is null;
    end if;

    if to_regclass('public.machines') is not null then
      update public.machines set created_by = v_user_id where created_by is null;
      update public.machines set owner_id = v_user_id where owner_id is null;
    end if;

    if to_regclass('public.sales') is not null then
      update public.sales set created_by = v_user_id where created_by is null;
      update public.sales set owner_id = v_user_id where owner_id is null;
    end if;
  end if;
end $$;

-- Índices também só são criados se as tabelas existirem.
do $$
begin
  if to_regclass('public.clients') is not null then
    create index if not exists clients_created_by_idx on public.clients(created_by);
  end if;

  if to_regclass('public.machines') is not null then
    create index if not exists machines_created_by_idx on public.machines(created_by);
  end if;

  if to_regclass('public.sales') is not null then
    create index if not exists sales_created_by_date_idx on public.sales(created_by, date_at desc);
  end if;
end $$;
