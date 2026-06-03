# VR-VENDAS v7 - Provedor padrão por cliente e nota da venda

## Novidades

- Cliente agora possui **Provedor / bandeira padrão**.
- Ao selecionar um cliente em **Cadastrar venda**, o sistema já puxa automaticamente o provedor/bandeira cadastrado no cliente.
- A data dos formulários ficou no padrão brasileiro: `dd/mm/aaaa`.
- A aba **Vendas** ganhou o botão **Gerar nota**.
- A nota é copiada para a área de transferência no navegador e pode ser enviada no WhatsApp.

## SQL necessário

Rode novamente no Supabase SQL Editor:

```text
supabase/RUN_THIS_IN_SUPABASE.sql
```

Esse script adiciona com segurança a coluna abaixo, sem apagar dados:

```sql
alter table public.clients add column if not exists default_provider_id text default 'vrb';
```

## Exemplo de nota gerada

```text
*Venda – JUN/2026*
*Cliente:* Pedro Rocha Tavares de Souza
*Data:* 02/06/2026
VA: R$ 391,34
VR: R$ 523,07
Face (VA+VR): R$ 914,41
% cobrada: 14.00%
Taxa provedor (retenção): 3.6005%
--------------------------------
Pagar ao cliente: R$ 786,39
Lucro: R$ 95,09
Provedor: VR Benefícios
```
