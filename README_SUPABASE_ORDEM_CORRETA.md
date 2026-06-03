# Ordem correta para rodar no Supabase

Se apareceu o erro:

```text
ERROR: 42P01: relation "public.clients" does not exist
```

você rodou o arquivo `002_fix_created_by_existing_tables.sql` antes da criação das tabelas.

## O que fazer agora

No Supabase SQL Editor, rode apenas este arquivo:

```text
supabase/RUN_THIS_IN_SUPABASE.sql
```

Ele é o script principal e cria:

- `profiles`
- `clients`
- `machines`
- `sales`
- colunas novas necessárias
- índices
- RLS
- policies
- triggers de `updated_at`

## Quando usar o 002?

O `002_fix_created_by_existing_tables.sql` é opcional e serve apenas para bases antigas onde as tabelas já existem. Nesta versão ele foi ajustado para não quebrar caso alguma tabela não exista.

## Depois do SQL

Rode localmente:

```bash
rm -rf node_modules
npm cache verify
npm install
npm run build
```

No Netlify:

```text
Build command: npm run build
Publish directory: dist
```

Variáveis obrigatórias:

```text
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
```
