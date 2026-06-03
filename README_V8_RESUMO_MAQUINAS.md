# VR-VENDAS v8 — Resumo anual/todos + máquinas editáveis

## O que mudou

### Resumo
- Agora o Resumo pode ser visualizado por:
  - mês específico;
  - ano inteiro;
  - todos os anos.
- Foram adicionados indicadores de:
  - quantidade de vendas;
  - face total;
  - valor que a empresa vai receber após retenção do provedor;
  - valor a pagar aos clientes;
  - lucro total;
  - retenção do provedor.
- O bloco por maquininha agora mostra também o lucro por máquina.

### Máquinas
- A aba Máquinas agora permite editar:
  - nome da máquina;
  - responsável;
  - observações;
  - status ativa/inativa.
- A aba Máquinas também mostra o lucro de cada máquina, com filtro por:
  - todos os anos;
  - ano inteiro;
  - mês específico.
- Cada máquina mostra:
  - lucro total;
  - operações;
  - face vendido;
  - valor a receber;
  - retenção do provedor;
  - valor a transferir aos clientes;
  - transferência pendente;
  - lucro pendente.

## Supabase
Esta versão não exige nova tabela. Use o mesmo `RUN_THIS_IN_SUPABASE.sql` caso a base ainda não esteja criada.

## Teste local

```bash
npm install
npm run build
npm run dev
```

## Deploy Netlify

```text
Build command: npm run build
Publish directory: dist
```

Variáveis necessárias:

```text
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
```
