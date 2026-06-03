# Correção v4 - Supabase SQL

Esta versão remove o uso de `min(id)` em `auth.users`, porque no PostgreSQL/Supabase `id` é UUID e `min(uuid)` pode retornar erro.

Agora o script usa:

```sql
select count(*) into v_user_count from auth.users;
select id into v_user_id
from auth.users
order by created_at asc
limit 1;
```

Rode `supabase/RUN_THIS_IN_SUPABASE.sql` no SQL Editor do Supabase.
