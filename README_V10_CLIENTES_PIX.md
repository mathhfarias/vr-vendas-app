# VR-VENDAS v10 — Clientes, CPF/telefone e Pix

Esta versão adiciona melhorias de agilidade no cadastro e no pagamento dos clientes.

## O que mudou

- CPF com máscara no padrão `000.000.000-00`.
- Telefone com máscara no padrão `+55 (11) 99999-9999`.
- Cadastro e edição de cliente salvam CPF/telefone em formato padronizado para evitar duplicidades.
- Campo de chave Pix respeita o tipo selecionado:
  - CPF;
  - CNPJ;
  - Telefone;
  - E-mail;
  - Aleatória.
- Botão **Copiar Pix** na aba **Clientes**.
- Botão **Copiar Pix** também na aba **Vendas**.
- A nota da venda agora inclui a chave Pix e o telefone do cliente quando esses dados estão cadastrados.
- A busca de clientes agora encontra por nome, telefone formatado, CPF formatado, Pix, provedor e observações.

## Observações

Não é necessário rodar SQL novo para esta versão. Ela utiliza os mesmos campos existentes na tabela `clients`:

- `cpf`
- `phone`
- `pix_type`
- `pix_key`

## Recomendações

Para clientes antigos que já estavam cadastrados, basta abrir **Editar cliente** e salvar novamente para padronizar visualmente CPF, telefone e Pix.

## Deploy

Configuração Netlify mantida:

```text
Build command: npm run build
Publish directory: dist
```

Variáveis necessárias:

```text
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
```
