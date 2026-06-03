# Calendário de Recebíveis — VR-VENDAS

Esta versão recupera e adapta a aba **Calendário de Recebíveis** para a versão atual do VR-VENDAS com Supabase e Netlify.

## O que foi adicionado

- Nova aba **Recebíveis** no menu principal.
- Cálculo automático da data de recebimento:
  - **Caju** e **Flash**: D+1, jogando para o próximo dia útil.
  - Demais provedores: D+15, jogando para o próximo dia útil.
- Considera finais de semana e feriados nacionais brasileiros principais.
- Cards de fechamento mensal:
  - Vendi (Face)
  - Vou receber
  - Transferido ao cliente
  - Lucro
- Filtro por mês, ano, maquininha e somente pendentes.
- Clique em um dia do calendário para ver os recebíveis daquele dia.
- Exportação CSV dos recebíveis filtrados.
- Botão para marcar venda como paga direto pelo calendário.

## Fórmulas usadas

- **Retenção do provedor** = Face × taxa de retenção do provedor.
- **Taxa de venda** = Face × percentual de venda.
- **Vou receber** = Face - retenção do provedor.
- **Transferido ao cliente** = Face - taxa de venda.
- **Lucro** = Vou receber - transferido ao cliente.

## Observação

Não foi necessária alteração de banco para esta aba. Ela usa os dados já salvos na tabela `sales`, principalmente:

- `date_at`
- `provider_id`
- `face_cents`
- `sale_pct`
- `retention_pct`
- `paid`
- `paid_at`
- `machine_id`
- `machine_name_snapshot`
