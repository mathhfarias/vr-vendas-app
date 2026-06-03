# VR Vendas - Correções e Deploy

## O que foi corrigido

- Removido conflito de Git que estava quebrando `src/constants/appConstants.js`.
- Refeita a tela principal `src/app.js` em uma versão consolidada e funcional.
- Clientes agora são salvos e carregados da tabela `clients` no Supabase.
- Vendas agora guardam `client_id` e também snapshot do nome do cliente.
- Criado controle de maquininhas pela tabela `machines`.
- Adicionado campo de maquininha ao cadastro da venda.
- Adicionados filtros de vendas por mês, status e maquininha.
- Adicionado resumo mensal por maquininha: Máquina do Math, Máquina da Mimi e demais.
- Adicionado export CSV no módulo de vendas.
- Melhorada configuração do Supabase para Expo/React Native com persistência de sessão via AsyncStorage.
- Adicionado `netlify.toml` e script `npm run build` para deploy no Netlify.

## Antes de subir para produção

No Supabase, abra:

```text
SQL Editor > New query
```

Cole e execute o arquivo:

```text
supabase/migrations/001_vr_vendas_schema.sql
```

Esse SQL cria/ajusta:

- `profiles`
- `clients`
- `machines`
- `sales`
- índices
- RLS por usuário autenticado
- triggers de `updated_at`

## Variáveis no Netlify

Em:

```text
Site configuration > Environment variables
```

Cadastre:

```text
EXPO_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=SUA_CHAVE_ANON_PUBLICA
```

## Configuração de build no Netlify

O arquivo `netlify.toml` já define:

```text
Build command: npm run build
Publish directory: dist
```

## Teste local

```bash
npm install
npm run web
```

Para simular o build do Netlify:

```bash
npm run build
```

## Fluxo recomendado no Git

```bash
git checkout -b fix/clientes-maquininhas-supabase
git add .
git commit -m "Corrige persistência de clientes e adiciona maquininhas"
git push -u origin fix/clientes-maquininhas-supabase
```

Depois abra um Pull Request para `main`.
