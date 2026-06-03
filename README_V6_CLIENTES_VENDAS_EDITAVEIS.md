# VR-VENDAS v6 — Clientes e vendas editáveis

Esta versão corrige o erro de salvamento em `sales.owner_id` e adiciona edição de clientes e vendas.

## Correções incluídas

- Inserts no Supabase agora enviam `created_by` e `owner_id` para compatibilidade com bases antigas.
- O mapeamento dos dados aceita tanto `created_by` quanto `owner_id`.
- O SQL principal cria/sincroniza as duas colunas e recria as policies RLS aceitando qualquer uma delas.
- Aba Clientes agora permite editar nome, telefone, CPF/documento, PIX e observações.
- Aba Vendas agora permite editar cliente, maquininha, provedor, VA, VR, valor face, percentual, data, hora e status de pagamento.
- A aba Calendário de Recebíveis continua funcionando com os dados editados.

## SQL obrigatório

Antes de testar a nova versão em produção, rode no Supabase SQL Editor:

```text
supabase/RUN_THIS_IN_SUPABASE.sql
```

Isso é importante porque a sua base acusou:

```text
null value in column "owner_id" of relation "sales" violates not-null constraint
```

## Deploy

No Netlify, mantenha:

```text
Build command: npm run build
Publish directory: dist
```

Variáveis obrigatórias:

```text
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
```

## Teste local

```bash
npm install
npm run build
npm run dev
```
